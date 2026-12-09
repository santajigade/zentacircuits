// Runs every case in scripts/circuit-cases.mjs through ngspice and writes scripts/circuit-ref.json.
// Needs ngspice on the PATH (apt-get install ngspice). The build only reads the JSON, so CI does not need ngspice.
import { execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CASES, toSpice, spiceProbe } from './circuit-cases.mjs';

const dir = mkdtempSync(join(tmpdir(), 'ckt-'));
const out = { generator: '', cases: {} };
out.generator = execFileSync('ngspice', ['-v']).toString().split('\n').find((l) => /ngspice/i.test(l))?.replace(/\*/g, '').trim() || 'ngspice';

for (const c of CASES) {
  const lines = toSpice(c), data = join(dir, 'out.txt');
  lines.push('.options reltol=1e-7 abstol=1e-15 vntol=1e-12 chgtol=1e-18 trtol=1 method=trap', '.control', 'set wr_singlescale', 'set wr_vecnames', 'option numdgt=15');
  const pr = c.probes.map((p) => spiceProbe(c, p));
  if (c.a.type === 'op') {
    lines.push('op', `wrdata ${data} ${pr.join(' ')}`);
  } else if (c.a.type === 'tran') {
    lines.push(`tran ${c.a.h} ${c.a.tstop} 0 ${c.a.h}${c.a.uic ? ' uic' : ''}`, 'linearize', `wrdata ${data} ${pr.join(' ')}`);
  } else {
    lines.push(`ac dec ${c.a.ppd} ${c.a.fstart} ${c.a.fstop}`, `wrdata ${data} ${pr.map((p) => `real(${p}) imag(${p})`).join(' ')}`);
  }
  lines.push('quit', '.endc', '.end');
  const cir = join(dir, 'c.cir');
  writeFileSync(cir, lines.join('\n') + '\n');
  try { execFileSync('ngspice', ['-b', cir], { stdio: 'pipe' }); }
  catch (e) { console.error(`ngspice failed on "${c.name}"\n${lines.join('\n')}\n${e.stdout}${e.stderr}`); process.exit(1); }
  const rows = readFileSync(data, 'utf8').trim().split('\n').slice(1).map((l) => l.trim().split(/\s+/).map(Number));
  const res = { x: rows.map((r) => r[0]), data: {} };
  if (c.a.type === 'ac') c.probes.forEach((p, j) => (res.data[p] = { re: rows.map((r) => r[1 + 2 * j]), im: rows.map((r) => r[2 + 2 * j]) }));
  else c.probes.forEach((p, j) => (res.data[p] = rows.map((r) => r[1 + j])));
  if (c.a.type === 'op') res.x = [0];
  // Keep at most 400 evenly spread points per case so the file stays small, rounded to 9 significant digits.
  const keep = rows.length <= 400 ? rows.map((_, i) => i) : Array.from({ length: 400 }, (_, i) => Math.round((i * (rows.length - 1)) / 399));
  const r9 = (v) => Number(v.toPrecision(9));
  res.x = keep.map((i) => r9(res.x[i] ?? 0));
  for (const k of Object.keys(res.data)) res.data[k] = c.a.type === 'ac' ? { re: keep.map((i) => r9(res.data[k].re[i])), im: keep.map((i) => r9(res.data[k].im[i])) } : keep.map((i) => r9(res.data[k][i]));
  out.cases[c.name] = res;
  console.log(`ok  ${c.name}  (${rows.length} points)`);
}
writeFileSync('scripts/circuit-ref.json', JSON.stringify(out));
console.log(`Wrote scripts/circuit-ref.json from ${out.generator}`);
