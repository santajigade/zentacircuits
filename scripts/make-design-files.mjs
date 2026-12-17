// Files for the design walkthroughs (docs/DESIGNS-GUIDE.md): bill of materials (CSV) and SPICE netlist (.cir) for
// /designs/reverse-polarity-protection/. Run: node scripts/make-design-files.mjs
// If ngspice is installed, the netlist is simulated and checked against the engine (src/sim/reverse-polarity.js).
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as RP from '../src/sim/reverse-polarity.js';

const dir = 'public/downloads/designs/'; mkdirSync(dir, { recursive: true });
const slug = 'reverse-polarity-protection';
const csv = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
const rows = [['ref', 'qty', 'value', 'part', 'manufacturer', 'package', 'alternate', 'notes'], ...RP.bom().map((b) => [b.ref, b.qty, b.value, b.part, b.mfr, b.pkg, b.alt, b.notes])];
rows.push(['LOAD', 1, '3 A load', 'Your circuit', '', '', '', 'Drain of Q1 to load +']);
writeFileSync(dir + `${slug}-bom.csv`, '\uFEFF' + rows.map((r) => r.map(csv).join(',')).join('\r\n') + '\r\n');

// VDMOS fit: RDS(on) = Rd + Rs + 1 / (Kp (|VGS| − |Vto|)), matched to the typical 7.5 mΩ at −10 V and 13 mΩ at −4.5 V.
const vto = RP.Q1.vthTyp, x = (RP.Q1.rTyp45 - RP.Q1.rTyp10) / (1 / (4.5 - vto) - 1 / (10 - vto)), kp = 1 / x, rx = RP.Q1.rTyp10 - x / (10 - vto);
const f = (v) => Number(v.toPrecision(4));
const net = `* Reverse polarity protection: P-channel MOSFET with a 12 V Zener gate clamp
* ZentaCircuits design walkthrough: https://zentacircuits.com/designs/${slug}/
* Opens in LTspice (File > Open, then Run) and runs in ngspice (ngspice -b ${slug}.cir).
*
* APPROXIMATE MODELS, NOT MANUFACTURER MODELS:
*   QP is a VDMOS P-channel fitted to the typical RDS(on) in the Vishay SQD90P04-9m4L datasheet
*   (7.5 mOhm at VGS = -10 V, 13 mOhm at VGS = -4.5 V, Vth -2 V, Cgs from Qg 103 nC at 10 V).
*   DZ is a 12 V Zener (BV = 12 V at 5 mA), standing in for the Nexperia BZX84-C12.
*   For final checks use the manufacturers' own models.
*
* Q1 drain to the battery, source to the load: its body diode points from battery to load, like a series diode.
* D1 from gate (anode) to source (cathode) clamps VGS; R1 pulls the gate to ground.
* The battery is connected reversed (-16 V) for 1 ms, then the right way round (12 V).
* Load: 4 ohm, so about 3 A at 12 V.
V1 bat 0 PWL(0 -16 1m -16 1.001m 12 5m 12)
M1 bat g load load QP
D1 g load DZ
R1 g 0 ${RP.R1_CHOSEN}
RL load 0 4
.model QP VDMOS(pchan Vto=-${vto} Kp=${f(kp)} Rd=${f(rx / 2)} Rs=${f(rx / 2)} Cgs=${f(RP.C_GATE)} Cgdmax=2n Cgdmin=0.2n)
.model DZ D(BV=12 IBV=5m Rs=1)
.tran 1u 5m
.meas tran irev FIND I(V1) AT=0.5m
.meas tran vrev FIND V(load) AT=0.5m
.meas tran ibat FIND I(V1) AT=4.9m
.meas tran vbat FIND V(bat) AT=4.9m
.meas tran vload FIND V(load) AT=4.9m
.meas tran vgate FIND V(g) AT=4.9m
.end
`;
writeFileSync(dir + `${slug}.cir`, net);
console.log(`Design files: ${slug}-bom.csv and ${slug}.cir written (VDMOS Kp ${f(kp)}, Rd + Rs ${f(rx)} ohm)`);

// Check the netlist with ngspice when it is available.
const which = (() => { try { return execFileSync('which', ['ngspice']).toString().trim(); } catch { return ''; } })();
if (which && existsSync(dir + `${slug}.cir`)) {
  const o = execFileSync('ngspice', ['-b', dir + `${slug}.cir`], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
  const m = (k) => Number((o.match(new RegExp(`^${k}\\s*=\\s*([-+0-9.eE]+)`, 'm')) || [])[1]);
  const irev = m('irev'), vrev = m('vrev'), il = -m('ibat'), vd = m('vbat') - m('vload'), vgs = m('vgate') - m('vload');
  // The VDMOS fit at the simulated gate drive, and the engine, which gives no credit for drive above 10 V (so it is a
  // little higher, on the safe side). The fit equals the engine's typical values at exactly -10 V and -4.5 V.
  const fit = il * (rx + 1 / (kp * (-vgs - vto))), eng = il * RP.rds25(12, false);
  const ok = Math.abs(irev) < 1e-3 && Math.abs(vrev) < 0.01 && Math.abs(vd - fit) / fit < 0.01 && vd <= eng && (eng - vd) / eng < 0.1 && vgs < -11 && vgs > -12.5;
  console.log(`ngspice: reversed battery current ${irev.toExponential(2)} A, load ${vrev.toFixed(4)} V; forward ${il.toFixed(4)} A, drop ${(vd * 1e3).toFixed(3)} mV (model fit ${(fit * 1e3).toFixed(3)} mV, engine ${(eng * 1e3).toFixed(3)} mV), VGS ${vgs.toFixed(3)} V: ${ok ? 'PASS' : 'FAIL'}`);
  if (!ok) process.exit(1);
} else console.log('ngspice not installed: netlist written, not simulated.');
