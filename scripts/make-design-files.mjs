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

// ---------- /designs/12v-to-5v-converter/: BOM and a switching SPICE netlist checked against src/sim/buck-12v-5v.js ----------
{
  const BK = await import('../src/sim/buck-12v-5v.js');
  const slug2 = '12v-to-5v-converter';
  const rows2 = [['ref', 'qty', 'value', 'part', 'manufacturer', 'package', 'alternate', 'notes'], ...BK.bom().map((b) => [b.ref, b.qty, b.value, b.part, b.mfr, b.pkg, b.alt, b.notes])];
  rows2.push(['LOAD', 1, '5 V, 2 A load', 'Your circuit', '', '', '', 'VOUT to GND']);
  writeFileSync(dir + `${slug2}-bom.csv`, '\uFEFF' + rows2.map((r) => r.map(csv).join(',')).join('\r\n') + '\r\n');
  // Operating point: 12 V in, 2 A out, typical parts (the engine's lab default).
  const p = BK.params({ vin: 12, io: 2, ind: 0, n: BK.N_COUT, ta: 25, corner: 'typ' }), c = BK.closed(p), s = BK.simulate(p, 2000);
  const T = 1 / p.fs, D = c.D, tr = 1e-9, pw = D * T - tr, g = (v) => Number(v.toPrecision(6)), R = p.vo / p.io;
  const net2 = `* 12 V to 5 V, 2 A buck converter (TPS563200 power stage), switching model
* ZentaCircuits design walkthrough: https://zentacircuits.com/designs/${slug2}/
* Opens in LTspice (File > Open, then Run) and runs in ngspice (ngspice -b ${slug2}.cir).
*
* IDEALISED MODEL, NOT A MANUFACTURER MODEL:
*   The TPS563200 is replaced by two ideal voltage controlled switches with its 25 degC on resistances
*   (high side ${p.rhs * 1e3} mOhm, low side ${p.rls * 1e3} mOhm), driven by a FIXED duty cycle of ${g(D)} at ${p.fs / 1e3} kHz.
*   The D-CAP2 control loop, soft start, current limit and switching losses are NOT modelled. The duty cycle is the
*   value that makes the average output equal the set point ${g(p.vo)} V = 0.765 V x (1 + 54.9k / 10k) at 12 V, 2 A.
*   L1 is 4.7 uH with the XAL4030-472ME typical DCR (${p.dcr * 1e3} mOhm). The output is 3 x 22 uF nominal with an
*   ASSUMED ${BK.ASSUME.esrPerCap * 1e3} mOhm ESR per capacitor (the Murata sheet we used gives no ESR); no DC bias loss.
*   The load is a ${g(R)} ohm resistor (2 A at the set point).
*   Initial conditions start at the steady state the ZentaCircuits engine computes, so the run settles at once.
VIN vin 0 DC 12
VHI hg 0 PULSE(0 1 0 ${tr} ${tr} ${g(pw)} ${g(T)})
VLO lg 0 PULSE(1 0 0 ${tr} ${tr} ${g(pw)} ${g(T)})
SHI vin sw hg 0 SWHI
SLO sw 0 lg 0 SWLO
.model SWHI SW(Ron=${p.rhs} Roff=1e6 Vt=0.5 Vh=0)
.model SWLO SW(Ron=${p.rls} Roff=1e6 Vt=0.5 Vh=0)
L1 sw ldcr ${p.L} IC=${g(s.x0[0])}
RDCR ldcr out ${p.dcr}
CO cap 0 ${p.C} IC=${g(s.x0[1])}
RESR out cap ${g(p.esr)}
RL out 0 ${g(R)}
.tran 2n 400u 0 2n UIC
.meas tran vavg AVG V(out) FROM=${g(400e-6 - 20 * T)} TO=400u
.meas tran ilmax MAX I(L1) FROM=${g(400e-6 - 4 * T)} TO=400u
.meas tran ilmin MIN I(L1) FROM=${g(400e-6 - 4 * T)} TO=400u
.meas tran vmax MAX V(out) FROM=${g(400e-6 - 4 * T)} TO=400u
.meas tran vmin MIN V(out) FROM=${g(400e-6 - 4 * T)} TO=400u
.end
`;
  writeFileSync(dir + `${slug2}.cir`, net2);
  console.log(`Design files: ${slug2}-bom.csv and ${slug2}.cir written (duty ${g(D)}, set point ${g(p.vo)} V)`);
  if (which) {
    const o = execFileSync('ngspice', ['-b', dir + `${slug2}.cir`], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
    const m = (k) => Number((o.match(new RegExp(`^${k}\\s*=\\s*([-+0-9.eE]+)`, 'm')) || [])[1]);
    const vavg = m('vavg'), dil = m('ilmax') - m('ilmin'), rip = m('vmax') - m('vmin');
    const ok = [vavg, dil, rip].every(Number.isFinite) && Math.abs(vavg - s.voAvg) / s.voAvg < 2e-3 && Math.abs(dil - s.dIL) / s.dIL < 0.02 && Math.abs(rip - s.ripple) / s.ripple < 0.05;
    console.log(`ngspice: Vout ${vavg.toFixed(4)} V (engine ${s.voAvg.toFixed(4)} V), ripple current ${dil.toFixed(4)} A (engine ${s.dIL.toFixed(4)} A), output ripple ${(rip * 1e3).toFixed(3)} mV (engine ${(s.ripple * 1e3).toFixed(3)} mV): ${ok ? 'PASS' : 'FAIL'}`);
    if (!ok) process.exit(1);
  }
}
