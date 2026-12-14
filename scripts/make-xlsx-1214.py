"""Build the Excel download for /tools/thermocouple-table/.
Usage: python3 scripts/make-xlsx-1214.py  (writes public/downloads/thermocouple-table.xlsx)
The 1 °C tables are read from the engine (src/sim/thermocouple-table.js, NIST ITS-90 reference functions) through node,
so the workbook matches the site. The Converter sheet does cold junction compensation with live formulas: linear
interpolation over the 1 °C table for E(Tcj), then a MATCH and interpolation for the hot junction temperature."""
import json, subprocess
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.comments import Comment

FOOT = 'ZentaCircuits.com · Free to print and share'
F = 'Arial'
H = Font(name=F, bold=True, color='FFFFFF'); HF = PatternFill('solid', fgColor='BE123C')
TT = Font(name=F, bold=True, size=14, color='9F1239'); B = Font(name=F); BB = Font(name=F, bold=True)
INP = Font(name=F, color='0000FF', bold=True); INF = PatternFill('solid', fgColor='FFFF00')
OUT = PatternFill('solid', fgColor='E8F5E9'); G = Font(name=F, color='64748B', size=9)
thin = Side(style='thin', color='CBD5E1'); BOX = Border(top=thin, bottom=thin, left=thin, right=thin)

def node(js):
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js], text=True))

def setup(ws, area, landscape=False):
    ws.oddFooter.center.text = FOOT; ws.oddFooter.center.font = 'Arial'; ws.oddFooter.center.size = 8
    ws.print_area = area
    ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.page_setup.orientation = 'landscape' if landscape else 'portrait'
    ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True

d = node("import * as m from './src/sim/thermocouple-table.js'; console.log(JSON.stringify({order: m.ORDER, types: Object.fromEntries(m.ORDER.map(k => [k, {name: m.TYPES[k].name, wires: m.TYPES[k].wires, tmin: m.TYPES[k].tmin, tmax: m.TYPES[k].tmax, inv: m.invMin(k), rows: m.table(k).map(r => [r.t, r.e])}])), src: m.SOURCES}))")
order, T = d['order'], d['types']

wb = Workbook()
ws = wb.active; ws.title = 'How to use'
lines = [
    'How to use:',
    '1. Open the Converter sheet. Pick the thermocouple type in yellow cell B4 (K, J, T, E, N, R, S or B).',
    '2. Meter to temperature: type the millivolts your meter shows in yellow cell B5 and the temperature of the terminals (the cold junction) in yellow cell B6.',
    '3. The green cells show E(Tcj), the corrected EMF E(T) = Emeter + E(Tcj) and the hot junction temperature. The sheet also shows what you would read without the correction.',
    '4. Temperature to meter: type a hot junction temperature in yellow cell B20. The green cell shows the mV a meter with its terminals at B6 should read.',
    'How it works:',
    'The Type sheets list the EMF in mV for every degree with the reference junction at 0 °C, computed from the NIST ITS-90 reference functions.',
    'E(Tcj) is interpolated between the two neighbouring degrees. The hot junction temperature is found with MATCH on the table and linear interpolation between degrees, which stays within about 0.01 °C of the exact NIST function.',
    'Type B is listed from 0 °C but converted to temperature only from 250 °C, because its output is tiny and not single valued near room temperature.',
    'The cold junction can be from -50 to 100 °C (0 to 100 °C for type B, -50 to 100 °C for R and S).',
    'Sources:',
    'NIST ITS-90 Thermocouple Database, coefficients: ' + d['src']['coeff']['url'],
    'NIST ITS-90 thermocouple tables: ' + d['src']['tables']['url'],
    'Online version with a chart, the working and share links: https://zentacircuits.com/tools/thermocouple-table/',
]
ws['A1'] = 'Thermocouple table, types K, J, T, E, N, R, S and B (NIST ITS-90)'; ws['A1'].font = TT
for i, l in enumerate(lines, start=3):
    ws.cell(i, 1, l).font = BB if l.endswith(':') else B
    ws.cell(i, 1).alignment = Alignment(wrap_text=True, vertical='top')
ws.column_dimensions['A'].width = 110
setup(ws, f'A1:A{len(lines) + 3}')

# One sheet per type: °C and mV, rows 2 onwards.
ref = {}
for k in order:
    t = T[k]; s = wb.create_sheet(f'Type {k}')
    for j, h in enumerate(['Temperature (°C)', 'EMF (mV)'], start=1):
        c = s.cell(1, j, h); c.font = H; c.fill = HF; c.alignment = Alignment(horizontal='center', wrap_text=True)
    for i, (tc, e) in enumerate(t['rows'], start=2):
        s.cell(i, 1, tc).font = BB
        c = s.cell(i, 2, e); c.number_format = '0.000'; c.font = B
    n = len(t['rows']) + 1
    first_inv = 2 + (t['inv'] - t['tmin'])
    ref[k] = {'all': f"'Type {k}'!$B$2:$B${n}", 'inv': f"'Type {k}'!$B${first_inv}:$B${n}", 'tmin': t['tmin'], 'tmax': t['rows'][-1][0], 'inv0': t['inv']}
    s['D1'] = t['name']; s['D1'].font = TT
    s['D2'] = t['wires']; s['D2'].font = B
    s['D3'] = 'Reference junction at 0 °C. NIST ITS-90 reference functions.'; s['D3'].font = G
    s.column_dimensions['A'].width = 16; s.column_dimensions['B'].width = 12; s.column_dimensions['D'].width = 50
    s.freeze_panes = 'A2'; s.print_title_rows = '1:1'
    setup(s, f'A1:B{n}')

# Converter
cv = wb.create_sheet('Converter', 1)
cv['A1'] = 'Thermocouple converter with cold junction compensation'; cv['A1'].font = TT
cv['A2'] = 'Yellow cells are inputs. Green cells are results.'; cv['A2'].font = G
for r, (a, v) in enumerate([('Thermocouple type', 'K'), ('Meter reading (mV)', 10), ('Cold junction, terminals (°C)', 25)], start=4):
    cv.cell(r, 1, a).font = BB; c = cv.cell(r, 2, v); c.font = INP; c.fill = INF; c.border = BOX
dv = DataValidation(type='list', formula1='"' + ','.join(order) + '"', allow_blank=False); cv.add_data_validation(dv); dv.add('B4')
cv['B4'].comment = Comment('Pick K, J, T, E, N, R, S or B.', 'ZentaCircuits')
cv['B5'].number_format = '0.000'; cv['B6'].number_format = '0.0'
ch = lambda key: 'CHOOSE($B$9,' + ','.join(ref[k][key] for k in order) + ')'
num = lambda key: 'CHOOSE($B$9,' + ','.join(str(ref[k][key]) for k in order) + ')'
rows = [
    # row 8 heading, 9 onwards helpers
    (9, 'Type number (1 to 8)', '=MATCH($B$4,{' + ','.join(f'"{k}"' for k in order) + '},0)', '0', False),
    (10, 'Table starts at (°C)', '=' + num('tmin'), '0', False),
    (11, 'Table ends at (°C)', '=' + num('tmax'), '0', False),
    (12, 'Cold junction row', '=FLOOR($B$6-$B$10,1)+1', '0', False),
    (13, 'E(Tcj) (mV)', '=IF(OR($B$6<MAX($B$10,-50),$B$6>100),"out of range",INDEX(' + ch('all') + ',$B$12)+($B$6-($B$10+$B$12-1))*(INDEX(' + ch('all') + ',$B$12+1)-INDEX(' + ch('all') + ',$B$12)))', '0.000', True),
    (14, 'E(T) = meter + E(Tcj) (mV)', '=IF(ISNUMBER($B$13),$B$5+$B$13,"out of range")', '0.000', True),
    (15, 'Converts from (°C)', '=' + num('inv0'), '0', False),
    (16, 'Table row below E(T)', '=IF(ISNUMBER($B$14),IF(OR($B$14<INDEX(' + ch('inv') + ',1),$B$14>INDEX(' + ch('inv') + ',$B$11-$B$15+1)),"out of range",MIN(MATCH($B$14,' + ch('inv') + ',1),$B$11-$B$15)),"out of range")', '0', False),
    (17, 'Hot junction temperature (°C)', '=IF(ISNUMBER($B$16),$B$15+$B$16-1+($B$14-INDEX(' + ch('inv') + ',$B$16))/(INDEX(' + ch('inv') + ',$B$16+1)-INDEX(' + ch('inv') + ',$B$16)),"out of range")', '0.00', True),
    (18, 'Without the correction (°C)', '=IFERROR($B$15+MATCH($B$5,' + ch('inv') + ',1)-1+($B$5-INDEX(' + ch('inv') + ',MATCH($B$5,' + ch('inv') + ',1)))/(INDEX(' + ch('inv') + ',MATCH($B$5,' + ch('inv') + ',1)+1)-INDEX(' + ch('inv') + ',MATCH($B$5,' + ch('inv') + ',1))),"out of range")', '0.00', False),
]
cv['A8'] = 'Meter mV to temperature'; cv['A8'].font = TT
for r, a, f, nf, out in rows:
    cv.cell(r, 1, a).font = BB if out else B
    c = cv.cell(r, 2, f); c.number_format = nf; c.border = BOX; c.font = BB if out else B
    if out: c.fill = OUT
cv['C13'] = 'Look up the terminal temperature in the table, between the two nearest degrees.'
cv['C14'] = 'Add millivolts, never degrees.'
cv['C17'] = 'The answer: find E(T) in the table.'
cv['C18'] = 'What a plain mV reading would give. Compare with B17.'
cv['A19'] = 'Temperature to meter mV'; cv['A19'].font = TT
cv['A20'] = 'Hot junction temperature (°C)'; cv['A20'].font = BB
c = cv['B20']; c.value = 400; c.font = INP; c.fill = INF; c.border = BOX
cv['A21'] = 'E(T) (mV)'; cv['A21'].font = B
cv['B21'] = '=IF(OR($B$20<$B$10,$B$20>$B$11),"out of range",INDEX(' + ch('all') + ',FLOOR($B$20-$B$10,1)+1)+($B$20-$B$10-FLOOR($B$20-$B$10,1))*IF($B$20=$B$11,0,INDEX(' + ch('all') + ',MIN(FLOOR($B$20-$B$10,1)+2,$B$11-$B$10+1))-INDEX(' + ch('all') + ',FLOOR($B$20-$B$10,1)+1)))'
cv['A22'] = 'Meter should read (mV)'; cv['A22'].font = BB
cv['B22'] = '=IF(AND(ISNUMBER($B$21),ISNUMBER($B$13)),$B$21-$B$13,"out of range")'
for a in ('B21', 'B22'):
    cv[a].number_format = '0.000'; cv[a].border = BOX; cv[a].font = B
cv['B22'].fill = OUT; cv['B22'].font = BB
cv['C22'] = 'Meter = E(T) − E(Tcj), with the cold junction from B6.'
for r in (13, 14, 17, 18, 22): cv.cell(r, 3).font = G
cv['A24'] = 'Example: type K, 10.000 mV, terminals at 25 °C. E(25 °C) = 1.000 mV, so E(T) = 11.000 mV and the hot junction is about 270.7 °C.'; cv['A24'].font = G
cv['A25'] = 'Source: NIST ITS-90 Thermocouple Database, ' + d['src']['coeff']['url']; cv['A25'].font = G
cv.column_dimensions['A'].width = 32; cv.column_dimensions['B'].width = 16; cv.column_dimensions['C'].width = 62
cv.freeze_panes = 'A4'
setup(cv, 'A1:C25', landscape=True)
wb.active = 1
wb.save('public/downloads/thermocouple-table.xlsx')
print('written')
