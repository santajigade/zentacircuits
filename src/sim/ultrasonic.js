// Ultrasonic distance sensor engine for the "How it works" ultrasonic sensor animation.
// Module: HC-SR04 (Elecfreaks datasheet): 5 V, 15 mA, 40 kHz, 2 cm to 4 m, 15 degree measuring angle,
// 10 µs trigger, eight cycle burst, Echo high time = round trip time, distance in cm = µs / 58,
// measurement cycle over 60 ms. Speed of sound in air from TI SLAA907: v ≈ 331 + 0.6 × T (m/s, T in °C),
// 343 m/s at 20 °C. Distance in cm, temperature in °C, times in seconds unless named otherwise.

export const DATA = { f: 40000, cycles: 8, trig: 10e-6, dMin: 2, dMax: 400, angle: 15, cycle: 0.06, div: 58, v340: 340, v0: 331, kT: 0.6, vcc: 5, i: 0.015 };

export const D_MIN = 1, D_MAX = 450, T_MIN = -10, T_MAX = 45;

// Speed of sound in dry air (m/s) at temperature t (°C), the TI SLAA907 straight line
export const sound = (t) => DATA.v0 + DATA.kT * t;

// Speed the datasheet's µs / 58 rule assumes: 1 cm of distance per 58 µs of echo, out and back (m/s)
export const V58 = (2 * 0.01) / (DATA.div * 1e-6);

// Temperature at which the µs / 58 rule reads exactly right (°C)
export const T58 = (V58 - DATA.v0) / DATA.kT;

// Burst length (s) and wavelength (m)
export const burst = () => DATA.cycles / DATA.f;
export const wavelength = (t) => sound(t) / DATA.f;

// Relative echo height for a large flat target at distance d (cm): falls as 1/d (simple spreading model),
// scaled so it equals the detection threshold (1) at the datasheet's 4 m maximum range.
export const echoLevel = (d) => DATA.dMax / Math.max(d, 1e-6);

// One measurement: target at d cm, air at t °C.
// status 'ok' inside 2 cm to 4 m, 'close' below the 2 cm minimum range, 'far' when the echo is under the threshold.
export function measure(d, t) {
  d = Math.min(Math.max(d, 0), 1e4);
  const v = sound(t);
  const tof = (2 * d) / 100 / v; // round trip time (s)
  const level = echoLevel(d);
  const status = d < DATA.dMin ? 'close' : level < 1 - 1e-12 ? 'far' : 'ok';
  const us = tof * 1e6;
  const r58 = us / DATA.div; // module rule, cm
  const r340 = (tof * DATA.v340 * 100) / 2; // range = high time × 340 m/s / 2, cm
  const rComp = (tof * v * 100) / 2; // with the speed corrected for temperature, cm
  return {
    d, t, v, tof, us, level, status,
    echo: status === 'ok' ? tof : 0, // Echo pin high time (s)
    r58, r340, rComp,
    err58: r58 - d, errPct58: d > 0 ? ((r58 - d) / d) * 100 : 0,
    lambda: wavelength(t), burst: burst(),
    rate: 1 / DATA.cycle, // measurements per second at the suggested 60 ms cycle
    beam: (2 * d * Math.tan(((DATA.angle / 2) * Math.PI) / 180)), // width of the 15 degree cone at d, cm
  };
}

// Stepped full scale for the timing chart (s): the smallest 1, 2, 5 step that fits the echo with some room
const STEPS = [0.5e-3, 1e-3, 2e-3, 5e-3, 10e-3, 20e-3, 30e-3];
export function chartSpan(tof) {
  return STEPS.find((s) => s >= tof * 1.15) ?? STEPS[STEPS.length - 1];
}

export const DEFAULTS = { d: 100, t: 20 };
