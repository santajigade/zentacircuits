"""Build the Excel downloads for /tools/standard-resistor-values/ and /tools/rtd-pt100-table/.
Usage: python3 scripts/make-xlsx-1213.py  (writes public/downloads/standard-resistor-values.xlsx and rtd-pt100-table.xlsx)
Lists and coefficients are read from the engines through node, so the workbooks match the site exactly."""
import json, subprocess
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.comments import Comment

FOOT = 'ZentaCircuits.com · Free to print and share'
F = 'Arial'
H = Font(name=F, bold=True, color='FFFFFF'); HF = PatternFill('solid', fgColor='BE123C')
T = Font(name=F, bold=True, size=14, color='9F1239'); B = Font(name=F); BB = Font(name=F, bold=True)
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

def howto(ws, title, lines, widths=110):
    ws['A1'] = title; ws['A1'].font = T
    for i, l in enumerate(lines, start=3):
        ws.cell(i, 1, l).font = BB if l.endswith(':') else B
        ws.cell(i, 1).alignment = Alignment(wrap_text=True, vertical='top')
    ws.column_dimensions['A'].width = widths
    setup(ws, f'A1:A{len(lines) + 3}')

# ---------- Standard resistor values ----------
d = node("import * as m from './src/sim/standard-resistor-values.js'; console.log(JSON.stringify({names: m.NAMES, s: m.SERIES, m: Object.fromEntries(m.NAMES.map(s => [s, m.mant(s)]))}))")
wb = Workbook()
howto(wb.active, 'Standard resistor values, E6 to E192 (IEC 60063)', [
    'How to use:',
    '1. Open the Finder sheet. Type the resistance you worked out, in ohms, in the yellow cell B4 (for example 26363.6 or 4700).',
    '2. Pick the series in the yellow cell B5 from the drop down list: E6, E12, E24, E48, E96 or E192.',
    '3. The green cells show the value at or below, the value at or above, the nearest value and its error in percent. Nearest means the smallest percentage error; a tie goes to the lower value.',
    '4. The table under it shows the same value in all six series at once.',
    '5. The Series sheet lists every series as numbers from 1 to 10. Multiply by 1, 10, 100, 1 k, 10 k, 100 k or 1 M for the parts you can buy.',
    'Notes:',
    'Only the yellow cells are inputs. Every other number is a live formula, so the sheet updates as you type.',
    'Values are the official IEC 60063 lists, not the rounded formula: E24 keeps 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7 and 8.2, and E192 uses 9.20.',
    'Online version with colour bands and two resistor matches: https://zentacircuits.com/tools/standard-resistor-values/',
])
wb.active.title = 'How to use'

ws = wb.create_sheet('Series')
names = d['names']
for j, s in enumerate(names, start=1):
    c = ws.cell(1, j, s); c.font = H; c.fill = HF; c.alignment = Alignment(horizontal='center')
    for i, v in enumerate(d['m'][s], start=2):
        c = ws.cell(i, j, v); c.font = B; c.number_format = '0.0' if d['s'][s]['digits'] == 2 else '0.00'; c.alignment = Alignment(horizontal='center')
    ws.column_dimensions[c.column_letter].width = 10
r = 195
ws.cell(r, 1, 'Tolerance %').font = BB
for j, s in enumerate(names, start=1):
    ws.cell(r + 1, j, d['s'][s]['tol']).font = B
ws.cell(r - 1, 1, 'Row 196 holds the tolerance of each series in percent (E192 parts also come in 0.25 % and 0.1 %).').font = G
ws.freeze_panes = 'A2'
setup(ws, 'A1:F196')

ws = wb.create_sheet('Finder', 1)
ws['A1'] = 'Nearest standard resistor value'; ws['A1'].font = T
ws['A2'] = 'Yellow cells are inputs. Green cells are results.'; ws['A2'].font = G
for k, (a, b) in enumerate([('Value you worked out (Ω)', 26363.6), ('Series', 'E12')], start=4):
    ws.cell(k, 1, a).font = BB; c = ws.cell(k, 2, b); c.font = INP; c.fill = INF; c.border = BOX
ws['B4'].number_format = '#,##0.###'
dv = DataValidation(type='list', formula1='"' + ','.join(names) + '"', allow_blank=False); ws.add_data_validation(dv); dv.add('B5')
ws['B4'].comment = Comment('Type the resistance in ohms, for example 4700 for 4.7 kΩ.', 'ZentaCircuits')
# Helper cells
rows = [
    ('Decade (power of ten)', '=FLOOR(LOG10(B4),1)', '0'),
    ('Mantissa (1 to 10)', '=ROUND(B4/10^B7,9)', '0.000000'),
    ('Series column', '=MATCH(B5,Series!$A$1:$F$1,0)', '0'),
    ('Values in series', '=COUNT(OFFSET(Series!$A$2,0,B9-1,192,1))', '0'),
    ('Position at or below', '=MATCH(B8,OFFSET(Series!$A$2,0,B9-1,B10,1),1)', '0'),
    ('At or below (Ω)', '=INDEX(OFFSET(Series!$A$2,0,B9-1,B10,1),B11)*10^B7', '#,##0.###'),
    ('At or above (Ω)', '=IF(ROUND(B12,6)=ROUND(B4,6),B12,IF(B11=B10,10,INDEX(OFFSET(Series!$A$2,0,B9-1,B10,1),B11+1))*10^B7)', '#,##0.###'),
    ('Nearest standard value (Ω)', '=IF(ABS(B12-B4)/B4<=ABS(B13-B4)/B4,B12,B13)', '#,##0.###'),
    ('Error of nearest', '=(B14-B4)/B4', '+0.00%;-0.00%;0.00%'),
    ('Error at or below', '=(B12-B4)/B4', '+0.00%;-0.00%;0.00%'),
    ('Error at or above', '=(B13-B4)/B4', '+0.00%;-0.00%;0.00%'),
    ('Series tolerance', '=INDEX(Series!$A$196:$F$196,B9)/100', '0.0%'),
]
for k, (a, f, nf) in enumerate(rows, start=7):
    ws.cell(k, 1, a).font = B; c = ws.cell(k, 2, f); c.number_format = nf; c.font = B; c.border = BOX
    if k in (12, 13, 14, 15): c.fill = OUT; c.font = BB
ws['A20'] = 'The same value in every series'; ws['A20'].font = T
hdr = ['Series', 'At or below (Ω)', 'At or above (Ω)', 'Nearest (Ω)', 'Error', 'Tolerance']
for j, h in enumerate(hdr, start=1):
    c = ws.cell(21, j, h); c.font = H; c.fill = HF
for i, s in enumerate(names, start=22):
    col = names.index(s) + 1
    rng = f'OFFSET(Series!$A$2,0,{col - 1},{d["s"][s]["n"]},1)'
    ws.cell(i, 1, s).font = BB
    ws.cell(i, 2, f'=INDEX({rng},MATCH($B$8,{rng},1))*10^$B$7')
    ws.cell(i, 3, f'=IF(ROUND(B{i},6)=ROUND($B$4,6),B{i},IF(MATCH($B$8,{rng},1)={d["s"][s]["n"]},10,INDEX({rng},MATCH($B$8,{rng},1)+1))*10^$B$7)')
    ws.cell(i, 4, f'=IF(ABS(B{i}-$B$4)<=ABS(C{i}-$B$4),B{i},C{i})')
    ws.cell(i, 5, f'=(D{i}-$B$4)/$B$4')
    ws.cell(i, 6, f'=Series!{ws.cell(1, col).column_letter}$196/100')
    for j, nf in enumerate(['@', '#,##0.###', '#,##0.###', '#,##0.###', '+0.00%;-0.00%;0.00%', '0.0%'], start=1):
        c = ws.cell(i, j); c.number_format = nf; c.border = BOX
        if j > 1: c.font = B
        if j == 4: c.fill = OUT
ws.column_dimensions['A'].width = 30
for col in 'BCDEF': ws.column_dimensions[col].width = 17
ws['A29'] = 'Source: IEC 60063 E series lists, as given at https://en.wikipedia.org/wiki/E_series_of_preferred_numbers'; ws['A29'].font = G
ws.freeze_panes = 'A4'
setup(ws, 'A1:F29')
wb.active = 1
wb.save('public/downloads/standard-resistor-values.xlsx')

# ---------- RTD Pt100 table ----------
k = node("import * as m from './src/sim/rtd-pt100-table.js'; console.log(JSON.stringify({A: m.A, B: m.B, C: m.C}))")
wb = Workbook()
howto(wb.active, 'RTD Pt100 and Pt1000 table, IEC 60751 (alpha 0.00385)', [
    'How to use:',
    '1. Lookup sheet, temperature to ohms: type a temperature from -200 to 850 °C in the yellow cell B9. The green cells give the Pt100 and Pt1000 resistance and the slope.',
    '2. Lookup sheet, ohms to temperature: type the reading in ohms in yellow cell B15 and the sensor R0 (100 for Pt100, 1000 for Pt1000) in yellow cell B16. The green cell gives the temperature.',
    '3. The Table sheet lists every degree from -200 to 850 °C with live formulas, using the coefficients on the Lookup sheet.',
    'Equation (Callendar-Van Dusen):',
    '0 to 850 °C: R(t) = R0 (1 + A t + B t²).   -200 to 0 °C: R(t) = R0 (1 + A t + B t² + C (t - 100) t³).',
    'A = 3.9083E-3, B = -5.775E-7, C = -4.183E-12 (IEC 60751). Ohms to temperature uses the exact quadratic above R0 and five Newton steps below it.',
    'Tolerance: class A ±(0.15 + 0.002 |t|) °C, class B ±(0.30 + 0.005 |t|) °C.',
    'Online version with a curve and share links: https://zentacircuits.com/tools/rtd-pt100-table/',
])
wb.active.title = 'How to use'
ws = wb.create_sheet('Lookup', 1)
ws['A1'] = 'RTD lookup, Pt100 and Pt1000'; ws['A1'].font = T
ws['A2'] = 'Yellow cells are inputs. Green cells are results.'; ws['A2'].font = G
for r_, (a, v, nf) in enumerate([('A (/°C)', k['A'], '0.0000E+00'), ('B (/°C²)', k['B'], '0.000E+00'), ('C (/°C⁴)', k['C'], '0.000E+00')], start=4):
    ws.cell(r_, 1, a).font = BB; c = ws.cell(r_, 2, v); c.number_format = nf; c.font = B; c.border = BOX
ws['C4'] = 'IEC 60751 coefficients. Leave these as they are.'; ws['C4'].font = G
ws['A8'] = 'Temperature to ohms'; ws['A8'].font = T
ws['A9'] = 'Temperature (°C)'; ws['A9'].font = BB; ws['B9'] = 100; ws['B9'].font = INP; ws['B9'].fill = INF; ws['B9'].border = BOX
cvd = 'IF({t}<0,1+$B$4*{t}+$B$5*{t}^2+$B$6*({t}-100)*{t}^3,1+$B$4*{t}+$B$5*{t}^2)'
sl = 'IF({t}<0,$B$4+2*$B$5*{t}+$B$6*(4*{t}^3-300*{t}^2),$B$4+2*$B$5*{t})'
for r_, (a, f, nf) in enumerate([
        ('Pt100 resistance (Ω)', '=IF(OR(B9<-200,B9>850),"out of range",100*' + cvd.format(t='B9') + ')', '0.000'),
        ('Pt1000 resistance (Ω)', '=IF(ISNUMBER(B10),10*B10,B10)', '0.00'),
        ('Pt100 slope (Ω/°C)', '=100*' + sl.format(t='B9'), '0.00000'),
        ('Class B tolerance (± °C)', '=0.3+0.005*ABS(B9)', '0.000')], start=10):
    ws.cell(r_, 1, a).font = B; c = ws.cell(r_, 2, f); c.number_format = nf; c.fill = OUT; c.font = BB; c.border = BOX
ws['A14'] = 'Ohms to temperature'; ws['A14'].font = T
for r_, (a, v) in enumerate([('Reading (Ω)', 110), ('Sensor R0 (Ω)', 100)], start=15):
    ws.cell(r_, 1, a).font = BB; c = ws.cell(r_, 2, v); c.font = INP; c.fill = INF; c.border = BOX
dv = DataValidation(type='list', formula1='"100,1000"', allow_blank=False); ws.add_data_validation(dv); dv.add('B16')
ws['A17'] = 'Ratio R / R0'; ws['B17'] = '=B15/B16'
ws['A18'] = 'Quadratic answer (°C)'; ws['B18'] = '=(-$B$4+SQRT($B$4^2-4*$B$5*(1-B17)))/(2*$B$5)'
for i in range(5):
    r_ = 19 + i
    ws.cell(r_, 1, f'Newton step {i + 1} (°C)')
    p = f'B{r_ - 1}'
    ws.cell(r_, 2, f'=IF(B17>=1,{p},{p}-({cvd.format(t=p)}-B17)/({sl.format(t=p)}))')
ws['A24'] = 'Temperature (°C)'; ws['A24'].font = BB
ws['B24'] = '=IF(OR(B17<0.18515,B17>3.90486),"out of range",B23)'  # R(-200)/R0 = 0.185201, R(850)/R0 = 3.904811, with room for table rounding
ws['B24'].fill = OUT; ws['B24'].font = BB; ws['B24'].border = BOX; ws['B24'].number_format = '0.000'
for r_ in range(17, 24):
    ws.cell(r_, 1).font = B; ws.cell(r_, 2).font = B; ws.cell(r_, 2).number_format = '0.000000'
ws['A26'] = 'Sources: IEC 60751 coefficients as given at https://www.heraeus.com/en/hne/technical_sensor_academy/reference_tables/tolerances.html'; ws['A26'].font = G
ws.column_dimensions['A'].width = 28; ws.column_dimensions['B'].width = 18; ws.column_dimensions['C'].width = 44
setup(ws, 'A1:C26')

ws = wb.create_sheet('Table')
for j, h in enumerate(['Temperature (°C)', 'Pt100 (Ω)', 'Pt1000 (Ω)', 'Pt100 slope (Ω/°C)', 'Class A (± °C)', 'Class B (± °C)'], start=1):
    c = ws.cell(1, j, h); c.font = H; c.fill = HF; c.alignment = Alignment(horizontal='center', wrap_text=True)
L = {'$B$4': 'Lookup!$B$4', '$B$5': 'Lookup!$B$5', '$B$6': 'Lookup!$B$6'}
def lk(s):
    for a, b in L.items(): s = s.replace(a, b)
    return s
for i, t in enumerate(range(-200, 851), start=2):
    ws.cell(i, 1, t).font = BB
    ws.cell(i, 2, '=100*' + lk(cvd.format(t=f'A{i}'))).number_format = '0.00'
    ws.cell(i, 3, f'=10*B{i}').number_format = '0.0'
    ws.cell(i, 4, '=100*' + lk(sl.format(t=f'A{i}'))).number_format = '0.0000'
    ws.cell(i, 5, f'=0.15+0.002*ABS(A{i})').number_format = '0.000'
    ws.cell(i, 6, f'=0.3+0.005*ABS(A{i})').number_format = '0.000'
    for j in range(2, 7): ws.cell(i, j).font = B
for col, w in zip('ABCDEF', [16, 12, 12, 18, 14, 14]): ws.column_dimensions[col].width = w
ws.freeze_panes = 'A2'
ws.print_title_rows = '1:1'
setup(ws, 'A1:F1052')
wb.active = 1
wb.save('public/downloads/rtd-pt100-table.xlsx')
print('written')
