# Circuit simulator (/tools/circuit-simulator/)

Built in stages with Santaji (not by the daily task). Not linked anywhere on the site until every stage is finished and tested.

| Stage | Scope | Status |
|---|---|---|
| 1 | Engine: modified nodal analysis, DC operating point, transient (trapezoidal, backward Euler restart after every discontinuity, adaptive step by step doubling, steps land on waveform corners), AC small signal. Parts: R, V and I sources (DC, sine, pulse), battery with internal resistance, potentiometer, C, L, coupled inductors (transformer), switch, ammeter, lamp, fuse. Plain language errors for floating parts, source loops, shorted sources, DC singular circuits. | Done 9 Dec 2026 |
| 2 | Nonlinear parts with Newton Raphson and limiting: diode, LED, Zener, Schottky, NPN, PNP, N and P MOSFET, op amp (ideal and with rails and slew). | |
| 3 | Editor: drag and drop, wires, rotate, undo, phone layout. | |
| 4 | Animated current, probes, scope, share and embed links. | |
| 5 | Guide page, browser tests, launch. | |

## Verification
- `scripts/circuit-cases.mjs` holds the reference circuits (hand made plus 16 random networks with a fixed seed).
- `npm run circuit:ref` runs them all through ngspice (needs `apt-get install ngspice`) and writes `scripts/circuit-ref.json` (grid aligned with `linearize`, 400 points per case).
- `scripts/test-sims.mjs` runs the same circuits in our engine and fails the build if any signal is more than 0.5% of its peak away from ngspice. Instants of waveform corners (and t = 0 in runs that start from initial conditions) are skipped for comparison because a current has two valid values there.
- Every run also checks Kirchhoff's current law at every node from each part's own current, and that total power sums to zero (Tellegen), at every step of a long run.
- Day 1 result: 49 cases, largest error 0.0099%.
