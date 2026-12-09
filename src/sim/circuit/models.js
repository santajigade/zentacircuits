// Semiconductor models for the circuit simulator. Equations follow ngspice (src/spicelib/devices: dio, bjt, mos1)
// at the default 27 °C, so results can be checked against ngspice directly.

export const BOLTZ = 1.38064852e-23, CHARGE = 1.6021766208e-19, TEMP = 300.15;
export const VT = (BOLTZ * TEMP) / CHARGE; // thermal voltage at 27 °C
export const GMIN = 1e-12;
const E = Math.E;

// ---------- Newton step limiting (ngspice devsup.c) ----------
export function pnjlim(vnew, vold, vt, vcrit) {
  if (vnew > vcrit && Math.abs(vnew - vold) > vt + vt) {
    if (vold > 0) {
      const arg = (vnew - vold) / vt;
      vnew = arg > 0 ? vold + vt * (2 + Math.log(arg - 2)) : vold - vt * (2 + Math.log(2 - arg));
    } else vnew = vt * Math.log(vnew / vt);
    return [vnew, true];
  }
  if (vnew < 0) {
    const arg = vold > 0 ? -1 * vold - 1 : 2 * vold - 1;
    if (vnew < arg) return [arg, true];
  }
  return [vnew, false];
}

export function fetlim(vnew, vold, vto) {
  const vtsthi = Math.abs(2 * (vold - vto)) + 2, vtstlo = Math.abs(vold - vto) + 1, vtox = vto + 3.5, delv = vnew - vold;
  if (vold >= vto) {
    if (vold >= vtox) {
      if (delv <= 0) { if (vnew >= vtox) { if (-delv > vtstlo) vnew = vold - vtstlo; } else vnew = Math.max(vnew, vto + 2); }
      else if (delv >= vtsthi) vnew = vold + vtsthi;
    } else vnew = delv <= 0 ? Math.max(vnew, vto - 0.5) : Math.min(vnew, vto + 4);
  } else if (delv <= 0) { if (-delv > vtsthi) vnew = vold - vtsthi; }
  else { const vtemp = vto + 0.5; if (vnew <= vtemp) { if (delv > vtstlo) vnew = vold + vtstlo; } else vnew = vtemp; }
  return vnew;
}

export function limvds(vnew, vold) {
  if (vold >= 3.5) { if (vnew > vold) vnew = Math.min(vnew, 3 * vold + 2); else if (vnew < 3.5) vnew = Math.max(vnew, 2); }
  else vnew = vnew > vold ? Math.min(vnew, 4) : Math.max(vnew, -0.5);
  return vnew;
}

// ---------- diode (ngspice dio, level 1, no capacitance) ----------
export function diodeSetup(m) {
  const n = m.N ?? 1, is = m.IS ?? 1e-14, vte = n * VT, nbv = m.NBV ?? n, vtebrk = nbv * VT;
  const d = { is, vte, vtebrk, rs: m.RS ?? 0, bv: m.BV, vcrit: vte * Math.log(vte / (Math.SQRT2 * is)) };
  if (m.BV !== undefined) {
    const cbv0 = m.IBV ?? 1e-3, BV = m.BV;
    let xbv;
    if (cbv0 < (is * BV) / VT) xbv = BV;
    else {
      const tol = 1e-9 * cbv0;
      xbv = BV - vtebrk * Math.log(1 + cbv0 / is);
      for (let it = 0; it < 25; it++) {
        xbv = BV - vtebrk * Math.log(cbv0 / is + 1 - xbv / VT);
        const xcbv = is * (Math.exp((BV - xbv) / vtebrk) - 1 + xbv / VT);
        if (Math.abs(xcbv - cbv0) <= tol) break;
      }
    }
    d.tbv = xbv;
  }
  return d;
}

/** Diode current and conductance at junction voltage vd (includes GMIN as ngspice does). */
export function diodeIV(d, vd) {
  let i, g;
  if (vd >= -3 * d.vte) { const ev = Math.exp(vd / d.vte); i = d.is * (ev - 1); g = (d.is * ev) / d.vte; }
  else if (d.tbv === undefined || vd >= -d.tbv) { let arg = (3 * d.vte) / (vd * E); arg = arg * arg * arg; i = -d.is * (1 + arg); g = (d.is * 3 * arg) / vd; }
  else { const ev = Math.exp(-(d.tbv + vd) / d.vtebrk); i = -d.is * ev; g = (d.is * ev) / d.vtebrk; }
  return [i + GMIN * vd, g + GMIN];
}

export function diodeLimit(d, vd, old) {
  if (d.tbv !== undefined && vd < Math.min(0, -d.tbv + 10 * d.vtebrk)) {
    let vt = -(vd + d.tbv);
    const r = pnjlim(vt, -(old + d.tbv), d.vtebrk, d.vcrit);
    return [-(r[0] + d.tbv), r[1]];
  }
  return pnjlim(vd, old, d.vte, d.vcrit);
}

// ---------- BJT (ngspice bjt, Gummel Poon DC, no charge storage) ----------
export function bjtSetup(m) {
  const inv = (v) => (v && v !== Infinity ? 1 / v : 0);
  const b = {
    type: m.type === 'pnp' ? -1 : 1,
    is: m.IS ?? 1e-16, bf: m.BF ?? 100, br: m.BR ?? 1, nf: m.NF ?? 1, nr: m.NR ?? 1,
    ise: m.ISE ?? 0, ne: m.NE ?? 1.5, isc: m.ISC ?? 0, nc: m.NC ?? 2,
    ivaf: inv(m.VAF), ivar: inv(m.VAR), iikf: inv(m.IKF), iikr: inv(m.IKR),
    rb: m.RB ?? 0, rc: m.RC ?? 0, re: m.RE ?? 0,
  };
  b.vcrit = VT * Math.log(VT / (Math.SQRT2 * b.is));
  return b;
}

/** Normalised currents (NPN sense) and derivatives at vbe, vbc. Returns {cc, cb, dcc_dvbe, dcc_dvbc, dcb_dvbe, dcb_dvbc}. */
export function bjtIV(b, vbe, vbc) {
  const junction = (v, is, vt) => {
    if (v >= -3 * vt) { const ev = Math.exp(v / vt); return [is * (ev - 1), (is * ev) / vt]; }
    let arg = (3 * vt) / (v * E); arg = arg * arg * arg; return [-is * (1 + arg), (is * 3 * arg) / v];
  };
  const [cbe, gbe] = junction(vbe, b.is, VT * b.nf);
  let [cben, gben] = b.ise ? junction(vbe, b.ise, VT * b.ne) : [0, 0];
  cben += GMIN * vbe; gben += GMIN;
  const [cbc, gbc] = junction(vbc, b.is, VT * b.nr);
  let [cbcn, gbcn] = b.isc ? junction(vbc, b.isc, VT * b.nc) : [0, 0];
  cbcn += GMIN * vbc; gbcn += GMIN;
  const q1 = 1 / (1 - b.ivaf * vbc - b.ivar * vbe);
  let qb, dqbdve, dqbdvc;
  if (!b.iikf && !b.iikr) { qb = q1; dqbdve = q1 * qb * b.ivar; dqbdvc = q1 * qb * b.ivaf; }
  else {
    const q2 = b.iikf * cbe + b.iikr * cbc, arg = Math.max(0, 1 + 4 * q2), sq = arg !== 0 ? Math.sqrt(arg) : 1;
    qb = (q1 * (1 + sq)) / 2;
    dqbdve = q1 * (qb * b.ivar + (b.iikf * gbe) / sq);
    dqbdvc = q1 * (qb * b.ivaf + (b.iikr * gbc) / sq);
  }
  const cc = (cbe - cbc) / qb - cbc / b.br - cbcn;
  const cb = cbe / b.bf + cben + cbc / b.br + cbcn;
  return {
    cc, cb,
    dcc_dvbe: gbe / qb - ((cbe - cbc) * dqbdve) / (qb * qb),
    dcc_dvbc: -gbc / qb - ((cbe - cbc) * dqbdvc) / (qb * qb) - gbc / b.br - gbcn,
    dcb_dvbe: gbe / b.bf + gben,
    dcb_dvbc: gbc / b.br + gbcn,
  };
}

// ---------- MOSFET (ngspice mos1, Shichman Hodges, bulk tied to source, no capacitance) ----------
export function mosSetup(m) {
  const type = m.type === 'pmos' ? -1 : 1;
  const W = m.W ?? 100e-6, L = m.L ?? 100e-6;
  const is = m.IS ?? 1e-14;
  return { type, vto: type * (m.VTO ?? 0), beta: (m.KP ?? 2e-5) * (W / L), lambda: m.LAMBDA ?? 0, is, vcritB: VT * Math.log(VT / (Math.SQRT2 * is)) };
}

/** Normalised (NMOS sense) drain current and derivatives for vgs, vds with bulk on source. */
export function mosIV(f, vgs, vds) {
  const mode = vds >= 0 ? 1 : -1;
  const vg = mode === 1 ? vgs : vgs - vds, vd = vds * mode;
  const vgst = vg - f.vto;
  let cd = 0, gm = 0, gds = 0;
  if (vgst > 0) {
    const betap = f.beta * (1 + f.lambda * vd);
    if (vgst <= vd) { cd = betap * vgst * vgst * 0.5; gm = betap * vgst; gds = f.lambda * f.beta * vgst * vgst * 0.5; }
    else { cd = betap * vd * (vgst - 0.5 * vd); gm = betap * vd; gds = betap * (vgst - vd) + f.lambda * f.beta * vd * (vgst - 0.5 * vd); }
  }
  // bulk drain diode (vbd = -vds with bulk on source)
  const vbd = -vds;
  let cbd, gbd;
  if (vbd <= -3 * VT) { gbd = GMIN; cbd = gbd * vbd - f.is; }
  else { const ev = Math.exp(Math.min(709, vbd / VT)); gbd = (f.is * ev) / VT + GMIN; cbd = f.is * (ev - 1) + GMIN * vbd; }
  // drain current id = mode * cd - cbd, derivatives with respect to vgs and vds
  let did_dvgs, did_dvds;
  if (mode === 1) { did_dvgs = gm; did_dvds = gds; }
  else { did_dvgs = -gm; did_dvds = gm + gds; }
  did_dvds += gbd; // d(-cbd)/dvds = gbd since vbd = -vds
  return { id: mode * cd - cbd, did_dvgs, did_dvds };
}

// ---------- op amp macro model ----------
// Real: gm stage with current limit (sets slew rate) into R and C (sets open loop gain and gain bandwidth),
// a clamp that keeps the internal node near the rails, and an output buffer that clips smoothly at the rails.
export const SOFT_K = 20; // 1/V, sharpness of the rail clipping
export const softplus = (x) => (x > 0 ? x + Math.log1p(Math.exp(-SOFT_K * x)) / SOFT_K : Math.log1p(Math.exp(SOFT_K * x)) / SOFT_K);
export const sigmoid = (x) => (x > 0 ? 1 / (1 + Math.exp(-SOFT_K * x)) : Math.exp(SOFT_K * x) / (1 + Math.exp(SOFT_K * x)));
export function opampSetup(m) {
  const a0 = m.A0 ?? 2e5, gbw = m.GBW ?? 1e6, sr = m.SR ?? 0.5e6, vs = m.VS ?? 15, drop = m.DROP ?? 1.5, gm = 1e-3;
  const r = a0 / gm, c = 1 / (2 * Math.PI * (gbw / a0) * r), imax = sr * c;
  return { ideal: !!m.ideal, gain: m.gain ?? 1e6, a0, gbw, sr, gm, r, c, imax, vhi: vs - drop, vlo: -(m.VSN ?? vs) + (m.DROPL ?? drop), ro: m.RO ?? 75 };
}

// ---------- part library (values from published SPICE models; LEDs fitted to typical forward voltage at 20 mA) ----------
const led = (vf, rs = 2) => ({ N: 2, RS: rs, BV: 5, IBV: 1e-5, IS: 0.02 / Math.exp((vf - 0.02 * rs) / (2 * VT)) });
export const LIBRARY = {
  diode: {
    '1N4148': { IS: 2.52e-9, RS: 0.568, N: 1.752, BV: 100, IBV: 1e-4 },
    '1N4007': { IS: 7.02767e-9, RS: 0.0341512, N: 1.80803, BV: 1000, IBV: 5e-6 },
    Generic: { IS: 1e-14, N: 1, RS: 0 },
  },
  schottky: { '1N5819': { IS: 3.17e-5, RS: 0.051, N: 1.373, BV: 40, IBV: 1e-3 } },
  zener: {
    '1N4733A 5.1 V': { IS: 1e-14, N: 1, RS: 2, BV: 5.1, IBV: 1e-3 },
    '1N4742A 12 V': { IS: 1e-14, N: 1, RS: 5, BV: 12, IBV: 1e-3 },
    '1N4728A 3.3 V': { IS: 1e-14, N: 1, RS: 4, BV: 3.3, IBV: 1e-3 },
  },
  led: { Red: led(2.0), Yellow: led(2.1), Green: led(2.2), Blue: led(3.1, 5), White: led(3.2, 5) },
  npn: {
    '2N2222A': { IS: 14.34e-15, BF: 255.9, NE: 1.307, ISE: 14.34e-15, IKF: 0.2847, BR: 6.092, NC: 2, VAF: 74.03, RC: 1 },
    '2N3904': { IS: 6.734e-15, BF: 416.4, NE: 1.259, ISE: 6.734e-15, IKF: 66.78e-3, BR: 0.7371, NC: 2, VAF: 74.03, RB: 10, RC: 1 },
    BC547B: { IS: 2.39e-14, NF: 1.008, ISE: 3.545e-15, NE: 1.541, BF: 294.3, IKF: 0.1357, VAF: 63.2, NR: 1.004, ISC: 6.272e-14, NC: 1.243, BR: 7.946, IKR: 0.1144, VAR: 25.9, RB: 1, RE: 0.4683, RC: 0.85 },
    Generic: { IS: 1e-14, BF: 100, VAF: 100 },
  },
  pnp: {
    '2N3906': { IS: 1.41e-15, BF: 180.7, NE: 1.5, IKF: 80e-3, BR: 4.977, NC: 2, VAF: 18.7, RB: 10, RC: 2.5 },
    BC557B: { IS: 1.02e-14, BF: 290, NF: 1, VAF: 45, IKF: 0.1, ISE: 1e-15, NE: 1.5, BR: 8, RB: 10, RC: 1 },
    Generic: { IS: 1e-14, BF: 100, VAF: 100 },
  },
  nmos: { '2N7000': { VTO: 2.1, KP: 0.12, LAMBDA: 0.01 }, IRF540N: { VTO: 3.5, KP: 2, LAMBDA: 0.01 }, Generic: { VTO: 2, KP: 0.5, LAMBDA: 0.01 } },
  pmos: { BS250: { VTO: -2.0, KP: 0.1, LAMBDA: 0.01 }, IRF9540: { VTO: -3.5, KP: 1, LAMBDA: 0.01 }, Generic: { VTO: -2, KP: 0.25, LAMBDA: 0.01 } },
  opamp: {
    Ideal: { ideal: true },
    '741': { A0: 2e5, GBW: 1e6, SR: 0.5e6, VS: 15, DROP: 1.5, RO: 75 },
    TL081: { A0: 2e5, GBW: 3e6, SR: 13e6, VS: 15, DROP: 1.5, RO: 75 },
    LM358: { A0: 1e5, GBW: 1e6, SR: 0.3e6, VS: 5, VSN: 0, DROP: 1.5, DROPL: 0.02, RO: 75 },
  },
};
