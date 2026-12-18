# Energetic royalty free electronic track made for the video: 128 BPM, A minor, about 51 s.
# Kick, clap, hats, sidechained saw bass, plucked arpeggio, supersaw chords, riser and impacts. Pure numpy.
import numpy as np, sys
from scipy.signal import butter, lfilter
from scipy.io import wavfile

SR = 44100
DUR = float(sys.argv[1]) if len(sys.argv) > 1 else 51.0
BPM = 128; B = 60 / BPM
N = int(DUR * SR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(7)

def add(sig, t0, pan=0.0, gain=1.0):
    i = int(t0 * SR)
    if i >= N: return
    s = sig[: N - i] * gain
    L[i:i + len(s)] += s * (1 - max(0, pan)); R[i:i + len(s)] += s * (1 + min(0, pan))

def lp(x, fc, o=2): b, a = butter(o, min(fc / (SR / 2), 0.99)); return lfilter(b, a, x)
def hp(x, fc, o=2): b, a = butter(o, fc / (SR / 2), 'high'); return lfilter(b, a, x)
def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / d)
def note(m): return 440 * 2 ** ((m - 69) / 12)
def saw(f, n, det=0.0):
    t = np.arange(n) / SR; return 2 * ((t * f * (1 + det)) % 1) - 1

def kick():
    n = int(0.35 * SR); t = np.arange(n) / SR
    f = 50 + 120 * np.exp(-t / 0.035); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t / 0.18) * 1.1 + 0.3 * rng.standard_normal(n) * np.exp(-t / 0.004)
def clap():
    n = int(0.25 * SR); x = hp(rng.standard_normal(n), 900)
    e = np.zeros(n)
    for k in range(3): i = int(k * 0.011 * SR); e[i:] += np.exp(-np.arange(n - i) / SR / (0.012 if k < 2 else 0.09))
    return lp(x, 6000) * e * 0.5
def hat(open_=False):
    n = int((0.18 if open_ else 0.05) * SR); x = hp(rng.standard_normal(n), 7000, 4)
    return x * env(n, 0.001, 0.06 if open_ else 0.012) * 0.35

bar = 4 * B
start = 0.4  # music hits with the first demo after the thumbnail
# Am F C G (2 bars each would be slow; 1 bar each)
prog = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [48, 52, 55]), (55, [55, 59, 62])]
nbars = int((DUR - start) / bar) + 1

# riser into the drop during the thumbnail and first beat
n = int(0.9 * SR); t = np.arange(n) / SR
add(hp(rng.standard_normal(n), 2000) * (t / 0.9) ** 2 * 0.25, 0.0)

side = np.ones(N)  # sidechain gain from the kick
for b in range(nbars):
    t0 = start + b * bar
    if t0 > DUR - 0.2: break
    sec = b // 4
    root, chord = prog[b % 4]
    intro = b < 2; outro = t0 > DUR - 5.2
    for q in range(4):
        tq = t0 + q * B
        if not intro or q >= 0:
            add(kick(), tq, 0, 0.95)
            i = int(tq * SR); k = min(N - i, int(0.22 * SR))
            if k > 0: side[i:i + k] = np.minimum(side[i:i + k], 0.35 + 0.65 * (np.arange(k) / k) ** 0.6)
        if q in (1, 3) and not intro: add(clap(), tq, 0.05, 0.9)
        for e8 in range(2):
            add(hat(open_=(e8 == 1 and not intro)), tq + e8 * B / 2, 0.3, 0.8 if e8 else 0.5)
        if not intro and sec % 2 == 1:
            add(hat(), tq + B / 4, -0.3, 0.35); add(hat(), tq + 3 * B / 4, -0.3, 0.35)
    # bass: off-beat eighths, saw through a low pass
    for e8 in range(8):
        if e8 % 2 == 0 and e8 != 0: continue
        n = int(B / 2 * SR * 0.9); f = note(root - 12)
        x = lp(saw(f, n) + 0.5 * saw(f, n, 0.01), 900 if not intro else 500, 2) * env(n, 0.004, 0.16)
        add(x * 0.55, t0 + e8 * B / 2 + (B / 2 if e8 == 0 else 0))
    # pluck arpeggio, 16ths
    if not intro:
        pat = [0, 1, 2, 1, 2, 0, 1, 2]
        for s16 in range(16):
            m = chord[pat[s16 % 8]] + 12 + (12 if s16 % 8 == 7 else 0)
            n = int(0.22 * SR); f = note(m)
            x = lp(saw(f, n) + saw(f, n, 0.006), 2600 + 1600 * (sec % 2), 2) * env(n, 0.002, 0.09)
            add(x * 0.16, t0 + s16 * B / 4, 0.35 if s16 % 2 else -0.35)
    # supersaw chord stabs on the off beats from bar 4
    if b >= 4 and not outro:
        for q in range(4):
            n = int(B * 0.45 * SR); x = np.zeros(n)
            for m in chord:
                for d in (-0.012, -0.004, 0.004, 0.012): x += saw(note(m + 12), n, d)
            x = lp(x / 12, 3500, 2) * env(n, 0.005, 0.12)
            add(x * 0.32, t0 + q * B + B / 2, 0.0)
    # impact at each new demo (every 7.6 s from 0.4 s)
for k in range(7):
    tt = 0.4 + k * 7.6
    if tt < DUR - 1:
        n = int(1.2 * SR); t = np.arange(n) / SR
        boom = np.sin(2 * np.pi * (45 + 60 * np.exp(-t / 0.08)) * t) * np.exp(-t / 0.5) * 0.5
        whoosh = lp(rng.standard_normal(n), 3000) * np.exp(-t / 0.25) * 0.12
        add(boom + whoosh, tt)

# apply sidechain to everything except the kick is approximate: duck the whole mix lightly, kick stays punchy
mixL = L * (0.55 + 0.45 * side); mixR = R * (0.55 + 0.45 * side)
# fades
fi = int(0.05 * SR); fo = int(2.2 * SR)
g = np.ones(N); g[:fi] = np.linspace(0, 1, fi); g[-fo:] = np.linspace(1, 0, fo) ** 1.5
mixL *= g; mixR *= g
# gentle saturation and normalise to -1 dBFS
st = np.stack([mixL, mixR], 1); st = np.tanh(st * 1.4) / np.tanh(1.4)
st *= 10 ** (-1 / 20) / np.max(np.abs(st))
wavfile.write(sys.argv[2] if len(sys.argv) > 2 else 'music.wav', SR, (st * 32767).astype(np.int16))
print('music', DUR, 's')
