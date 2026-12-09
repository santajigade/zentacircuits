# Circuit simulator (/tools/circuit-simulator/)

Built in stages with Santaji (not by the daily task). Not linked anywhere on the site until every stage is finished and tested.

| Stage | Scope | Status |
|---|---|---|
| 1 | Engine: modified nodal analysis, DC operating point, transient (trapezoidal, backward Euler restart after every discontinuity, adaptive step by step doubling, steps land on waveform corners), AC small signal. Parts: R, V and I sources (DC, sine, pulse), battery with internal resistance, potentiometer, C, L, coupled inductors (transformer), switch, ammeter, lamp, fuse. Plain language errors for floating parts, source loops, shorted sources, DC singular circuits. | Done 9 Dec 2026 |
| 2 | Nonlinear parts: diode, LED (5 colours), Zener, Schottky, NPN and PNP (Gummel Poon DC), N and P MOSFET (level 1 with body diode), op amp (ideal, or 741, TL081, LM358 macro models with gain bandwidth, slew rate and rails). Equations copied from the ngspice source (dio, bjt, mos1, devsup limiting). Newton Raphson in SPICE order (limit, then accept only if nothing was limited), gmin stepping and source stepping for hard DC points, DC sweeps. | Done 9 Dec 2026 |
| 3 | Editor: drag and drop, wires, rotate, undo, phone layout. | Done 9 Dec: 28 parts, 6 examples, T junction netlist, undo, autosave, phone drawer. 47 editor checks. |
| 4 | Animated current, probes, scope, share and embed links. | Done 9 Dec: transient run with live 2-channel scope, probes, moving current dots (Kirchhoff checked), frequency response, share links, embed page, PNG export. |
| 5 | Guide page, browser tests, launch. | Done 9 Dec: guide (640 words, 5 one-click examples), desktop and phone browser tests. Goes live 19 Dec 06:00 IST, the first simulators day. |

## Verification
- `scripts/circuit-cases.mjs` holds the reference circuits (hand made plus 16 random networks with a fixed seed).
- `npm run circuit:ref` runs them all through ngspice (needs `apt-get install ngspice`) and writes `scripts/circuit-ref.json` (grid aligned with `linearize`, 400 points per case).
- `scripts/test-sims.mjs` runs the same circuits in our engine and fails the build if any signal is more than 0.5% of its peak away from ngspice. Instants of waveform corners (and t = 0 in runs that start from initial conditions) are skipped for comparison because a current has two valid values there.
- Every run also checks Kirchhoff's current law at every node from each part's own current, and that total power sums to zero (Tellegen), at every step of a long run.
- Day 1 result: 49 cases, largest error 0.0099%.

## Stage 2 notes (9 Dec 2026)
- Part library in `src/sim/circuit/models.js` (`LIBRARY`): 1N4148, 1N4007, 1N5819, Zeners 3.3, 5.1 and 12 V, LEDs, 2N2222A, 2N3904, BC547B, 2N3906, BC557B, 2N7000, IRF540N, BS250, IRF9540, op amps.
- Convergence is judged on part currents and branch currents (SPICE device tests), never on raw node voltages, and the current tolerance has a floor at 1000 machine epsilons of the largest linear current. This is what lets floating sections (a bridge on an ungrounded transformer) solve: ngspice itself aborts on that circuit at tight tolerances.
- Truncation error uses capacitor voltages and inductor currents only (step doubling).
- A node gets the 1 pS GMIN shunt only when it has no DC path to ground; BJTs carry ngspice's substrate GMIN. With this, off state leakage matches ngspice exactly.
- ngspice references for transient cases are computed with internal steps 10 times finer than the saved grid; a coarse grid made ngspice's own interpolation the largest error (0.68% on an LED driver, our value was right).
- Result: 94 ngspice cases (DC, sweeps, transient, AC, 26 random networks) with a worst error of 0.026%, plus 22 independent checks (LED forward voltages, Zener voltage, 741 slew rate and bandwidth, KCL and power balance on every step).
