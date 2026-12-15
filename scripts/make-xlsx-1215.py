"""Build the Excel download for /tools/bill-of-materials-template/.
Usage: python3 scripts/make-xlsx-1215.py [path/to/recalc.py]
Writes public/downloads/bill-of-materials-template.xlsx with three sheets: How to use, Example board (the 555 LED
flasher from src/sim/bill-of-materials-template.js, read through node so the workbook matches the site) and Blank BOM.
Live formulas: designator count, order qty = ROUNDUP(qty per board x build qty x (1 + spare %)), extended cost, a
check column, and totals with the cost per board. If a recalc script is given (the xlsx skill's recalc.py, which runs
LibreOffice), the file is recalculated, any formula error fails the run, and 30 cells are checked against the engine."""
import json, subprocess, sys
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.comments import Comment

OUT = 'public/downloads/bill-of-materials-template.xlsx'
FOOT = 'ZentaCircuits.com · Free to print and share'
F = 'Arial'
H = Font(name=F, bold=True, color='FFFFFF'); HF = PatternFill('solid', fgColor='BE123C')
TT = Font(name=F, bold=True, size=14, color='9F1239'); B = Font(name=F); BB = Font(name=F, bold=True)
INP = Font(name=F, color='0000FF'); INF = PatternFill('solid', fgColor='FFFF00')
OUTF = PatternFill('solid', fgColor='E8F5E9'); G = Font(name=F, color='64748B', size=9)
thin = Side(style='thin', color='CBD5E1'); BOX = Border(top=thin, bottom=thin, left=thin, right=thin)
NUM = '#,##0.00'; COST = '#,##0.000'

def node(js):
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js], text=True))

d = node("import * as m from './src/sim/bill-of-materials-template.js'; const e = m.EXAMPLES.flasher; const c = m.computeBOM(e.rows, e.build);"
         " console.log(JSON.stringify({rows: e.rows, build: e.build, c: {rows: c.rows.map(o => ({count: o.count, order: o.order, ext: o.ext})), lines: c.lines, placements: c.placements, parts: c.parts, total: c.total, perBoard: c.perBoard, bare: c.bare}, src: m.EXAMPLE_SOURCES}))")

def setup(ws, area, landscape=True):
    ws.oddFooter.center.text = FOOT; ws.oddFooter.center.font = 'Arial'; ws.oddFooter.center.size = 8
    ws.print_area = area
    ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.page_setup.orientation = 'landscape' if landscape else 'portrait'
    ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True

HEAD = ['Item', 'Ref designators', 'Ref count', 'Qty per board', 'Value', 'Description', 'Manufacturer', 'MPN', 'Package',
        'Unit cost', 'Spare %', 'Order qty', 'Extended cost', 'Check']
WID = [6, 24, 9, 9, 11, 36, 18, 28, 11, 11, 9, 11, 13, 24]
HR = 11            # header row; data starts on the next row

def bom_sheet(wb, title, rows, extra, board, build, note):
    ws = wb.create_sheet(title)
    for i, w in enumerate(WID): ws.column_dimensions[chr(65 + i)].width = w
    ws['A1'] = 'Bill of materials (BOM)'; ws['A1'].font = TT
    ws['A2'] = note; ws['A2'].font = G
    for r, (lab, val) in enumerate([('Board', board), ('Revision', 'A' if board else None), ('Build quantity (boards)', build)], start=4):
        ws.cell(r, 2, lab).font = BB
        c = ws.cell(r, 3, val); c.font = INP; c.fill = INF; c.border = BOX
    ws['C6'].number_format = '#,##0'
    ws['C6'].comment = Comment('How many boards you will build. Every order quantity uses it.', 'ZentaCircuits')
    dv = DataValidation(type='whole', operator='between', formula1='1', formula2='10000000', allow_blank=True,
                        error='Type a whole number of boards, 1 or more.', showErrorMessage=True)
    ws.add_data_validation(dv); dv.add('C6')
    n = len(rows) + extra
    a, e = HR + 1, HR + n
    rng = lambda col: f'{col}{a}:{col}{e}'
    summary = [
        ('BOM lines', f'=COUNTIF({rng("D")},">0")', '0'),
        ('Placements per board', f'=SUM({rng("D")})', '0'),
        ('Parts to order', f'=SUM({rng("L")})', '#,##0'),
        ('Order total', f'=SUM({rng("M")})', NUM),
        ('Cost per board', '=IF(N($C$6)>0,I6/$C$6,0)', COST),
        ('Bare parts cost per board', f'=SUMPRODUCT({rng("D")},{rng("J")})', COST),
        ('Lines to fix', f'=SUMPRODUCT(({rng("N")}<>"")*({rng("N")}<>"OK"))', '0'),
    ]
    for k, (lab, f, nf) in enumerate(summary):
        r = 3 + k
        ws.cell(r, 8, lab).font = BB
        c = ws.cell(r, 9, f); c.number_format = nf; c.fill = OUTF; c.border = BOX; c.font = BB
    for j, h in enumerate(HEAD, start=1):
        c = ws.cell(HR, j, h); c.font = H; c.fill = HF; c.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
    ws.row_dimensions[HR].height = 30
    sp = DataValidation(type='decimal', operator='between', formula1='0', formula2='1', allow_blank=True,
                        error='Spare is a percentage from 0 % to 100 %.', showErrorMessage=True)
    qv = DataValidation(type='whole', operator='greaterThanOrEqual', formula1='0', allow_blank=True,
                        error='Quantity per board is a whole number.', showErrorMessage=True)
    ws.add_data_validation(sp); ws.add_data_validation(qv)
    for i in range(n):
        r = a + i
        x = rows[i] if i < len(rows) else None
        ws.cell(r, 1, i + 1).font = B
        vals = {2: 'refs', 4: 'qty', 5: 'value', 6: 'desc', 7: 'mfr', 8: 'mpn', 9: 'pkg', 10: 'unit', 11: 'spare'}
        for col, key in vals.items():
            v = x[key] if x else None
            if key == 'spare' and v is not None: v = v / 100
            if key == 'spare' and v is None: v = 0
            c = ws.cell(r, col, v); c.font = INP; c.fill = INF; c.border = BOX
        ws.cell(r, 10).number_format = COST; ws.cell(r, 11).number_format = '0%'
        sp.add(f'K{r}'); qv.add(f'D{r}')
        ws.cell(r, 3, f'=IF(TRIM(B{r})="","",LEN(TRIM(B{r}))-LEN(SUBSTITUTE(B{r},",",""))+1)')
        ws.cell(r, 12, f'=IF(OR(D{r}="",N($C$6)<1),"",ROUNDUP(ROUND(D{r}*$C$6*(1+K{r}),6),0))').number_format = '#,##0'
        ws.cell(r, 13, f'=IF(OR(L{r}="",J{r}=""),"",L{r}*J{r})').number_format = NUM
        ws.cell(r, 14, f'=IF(AND(TRIM(B{r})="",D{r}=""),"",IF(D{r}<>C{r},"Qty does not match refs",IF(TRIM(H{r})="","Add MPN",IF(J{r}="","Add unit cost","OK"))))')
        for col in (3, 12, 13, 14):
            ws.cell(r, col).border = BOX; ws.cell(r, col).font = B
        for col in (6,):
            ws.cell(r, col).alignment = Alignment(wrap_text=False)
    t = e + 1
    ws.cell(t, 11, 'Total').font = BB
    for col, f, nf in ((12, f'=SUM({rng("L")})', '#,##0'), (13, f'=SUM({rng("M")})', NUM)):
        c = ws.cell(t, col, f); c.number_format = nf; c.font = BB; c.fill = OUTF; c.border = BOX
    ws.cell(t + 2, 1, 'Yellow cells are inputs; white and green cells are formulas. Order qty = ROUNDUP(Qty per board × Build quantity × (1 + Spare %)). '
                      'Extended cost = Order qty × Unit cost. Ref count counts the commas, so write every designator out (R3, R4), not as a range.').font = G
    ws.freeze_panes = f'C{a}'
    ws.print_title_rows = f'{HR}:{HR}'
    setup(ws, f'A1:N{t + 2}')
    return ws, a, e

wb = Workbook()
hw = wb.active; hw.title = 'How to use'
lines = [
    'How to use:',
    '1. Make a copy of the Blank BOM sheet for each board (right click the tab, Move or Copy, tick Create a copy).',
    '2. Type the board name, revision and build quantity in the yellow cells C4 to C6.',
    '3. One line per distinct part. List every reference designator on that line, separated by commas: R3, R4.',
    '4. Fill in quantity per board, value, description, manufacturer, MPN (manufacturer part number) and package or footprint.',
    '5. Type the unit cost you expect to pay at your order quantity, in any one currency, and a spare % for parts that can be lost in assembly.',
    '6. Read the Check column. "OK" means the quantity matches the designators and the MPN and cost are filled. Fix every other line.',
    '7. The green box at the top gives the order total and the cost per board.',
    'Columns:',
    'Ref count: the number of comma separated designators. It must equal Qty per board.',
    'Order qty: Qty per board × Build quantity × (1 + Spare %), rounded up to whole parts.',
    'Extended cost: Order qty × Unit cost. Cost per board: Order total ÷ Build quantity, so it includes the spares.',
    'Bare parts cost per board: the sum of Qty per board × Unit cost, the bare cost of one board.',
    'Lines to fix: how many lines have a Check other than OK.',
    'The Example board sheet:',
    'A small 555 LED flasher with a 5 V regulator, 10 lines and 13 parts per board, built 100 times.',
    'Every MPN was checked on the maker\'s datasheet or product page or a distributor listing on 15 Dec 2026.',
    'The unit costs are example values for illustration only. They are not real prices: get quotes for your own order.',
    'The spare % values (0 % for ICs and the header, 5 % for LEDs, 10 % for 0805 passives) are examples too; ask your assembler what they need.',
    'Limits of the spreadsheet:',
    'Excel counts commas, so ranges such as R1-R4 are not expanded and duplicate designators across lines are not found.',
    'The online tool expands ranges, finds duplicates and exports CSV: https://zentacircuits.com/tools/bill-of-materials-template/',
    'Part number sources:',
] + [f'{s["mpn"]}: {s["note"]}, {s["url"]}' for s in d['src']]
hw['A1'] = 'Bill of materials template for electronics (PCB assembly)'; hw['A1'].font = TT
for i, l in enumerate(lines, start=3):
    hw.cell(i, 1, l).font = BB if l.endswith(':') else B
    hw.cell(i, 1).alignment = Alignment(wrap_text=True, vertical='top')
hw.column_dimensions['A'].width = 125
setup(hw, f'A1:A{len(lines) + 3}', landscape=True)

ex, ea, ee = bom_sheet(wb, 'Example board', d['rows'], 5, '555 LED flasher', d['build'],
                       'Example costs are illustration values, not real prices. Change the build quantity in C6 and watch every order quantity and the totals follow.')
bl, ba, be = bom_sheet(wb, 'Blank BOM', [], 60, None, 1, 'Fill the yellow cells. Copy this sheet for each board or revision.')
wb.active = 1
wb.save(OUT)
print('written', OUT)

if len(sys.argv) > 1:
    res = json.loads(subprocess.check_output([sys.executable, sys.argv[1], OUT, '90'], text=True))
    print('recalc:', {k: res.get(k) for k in ('status', 'total_formulas', 'total_errors')})
    if res.get('status') != 'success' or res.get('total_errors'):
        sys.exit(f'Formula errors: {res}')
    v = load_workbook(OUT, data_only=True)['Example board']
    c = d['c']; checks = []
    for i, o in enumerate(c['rows']):
        r = ea + i
        checks += [(f'C{r}', o['count']), (f'L{r}', o['order']), (f'M{r}', o['ext'])]
        checks.append((f'N{r}', 'OK'))
    checks += [('I3', c['lines']), ('I4', c['placements']), ('I5', c['parts']), ('I6', c['total']), ('I7', c['perBoard']), ('I8', c['bare']), ('I9', 0),
               (f'L{ee + 1}', c['parts']), (f'M{ee + 1}', c['total']), (f'L{ee}', None), (f'N{ee}', None)]
    bad = 0
    for cell, want in checks:
        got = v[cell].value
        ok = (got in (None, '') and want is None) or (isinstance(want, str) and got == want) or (isinstance(want, (int, float)) and isinstance(got, (int, float)) and abs(got - want) < 1e-9)
        if not ok: bad += 1; print('MISMATCH', cell, got, want)
    b = load_workbook(OUT, data_only=True)['Blank BOM']
    for cell, want in (('I6', 0), ('I7', 0), ('I9', 0), (f'L{ba}', None), (f'N{ba}', None)):
        got = b[cell].value
        if not ((got in (None, '') and want is None) or got == want): bad += 1; print('MISMATCH blank', cell, got, want)
    print(f'spot check: {len(checks) + 5} cells, {bad} mismatches')
    if bad: sys.exit(1)
