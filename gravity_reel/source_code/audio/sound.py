"""Original score + sound design, synthesised from scratch (numpy/scipy), mixed under the narration and mastered to -14 LUFS / -1 dBTP."""
import json, os, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
W = os.environ.get('REEL_WORK', '/opt/w'); SR = 48000; DUR = 60.0; N = int(SR * DUR); rng = np.random.default_rng(7)
CUT = [0, 5, 11, 19, 23, 27, 34, 41, 49, 53]
def T(d): return np.arange(int(d * SR)) / SR
def filt(x, f, kind='low', o=2): return sosfilt(butter(o, np.array(f) / (SR / 2), kind, output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))
def brown(d): x = np.cumsum(noise(d)); x = filt(x, 18, 'high'); return x / np.abs(x).max()
def env(n, a, r): e = np.ones(n); A, R = int(a * SR), int(r * SR); e[:A] = np.linspace(0, 1, A) ** 1.5; e[n - R:] *= np.linspace(1, 0, R) ** 1.8; return e
class Bus:
    def __init__(s): s.b = np.zeros((N, 2))
    def add(s, x, t, g=1., pan=0.):
        if x.ndim == 1: a = (pan + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
        i = int(t * SR); j = max(0, -i); i = max(i, 0); n = min(len(x) - j, N - i)
        if n > 0: s.b[i:i + n] += g * x[j:j + n]
def verb(x, d=3.2, lp=4200, pre=.02):
    n = int(d * SR); ir = np.stack([filt(rng.standard_normal(n), lp) for _ in range(2)], 1) * np.exp(-6.2 * np.arange(n) / n)[:, None]
    ir = np.vstack([np.zeros((int(pre * SR), 2)), ir]); ir /= np.sqrt((ir ** 2).sum(0)); return np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1)
def sweep(f0, f1, d, curve=4.): t = T(d); f = f1 + (f0 - f1) * np.exp(-curve * t / d); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def impact(size=1., d=3.2):
    t = T(d); return (sweep(105 * size ** -.3, 27, d, 13) * np.exp(-2.0 * t) * 1.0 + filt(noise(d), 240) * np.exp(-9 * t) * 2.2 + filt(noise(d), [900, 5200], 'band') * np.exp(-38 * t) * .5
        + sum(np.sin(2 * np.pi * f * t + p) * np.exp(-k * t) for f, p, k in ((61, 0, 1.5), (92.4, 1, 2.2), (138, 2, 3.))) * .16)
def whoosh(d=1.1, lo=250, hi=3800, peak=.62):
    n = noise(d); t = T(d) / d; e = np.where(t < peak, (t / peak) ** 2.6, ((1 - t) / (1 - peak)) ** 1.7); out = np.zeros((len(n), 2)); K = 14
    for k in range(K):
        c = lo * (hi / lo) ** (k / (K - 1)); w = np.exp(-((np.log(c / lo) / np.log(hi / lo) - e) * 3.6) ** 2); b = filt(n, [c * .8, c * 1.25], 'band'); p = np.clip((t - .5) * 1.6, -1, 1); out += (b * w * e)[:, None] * np.stack([np.sqrt((1 - p) / 2), np.sqrt((1 + p) / 2)], 1)
    return out / np.abs(out).max()
def riser(d, f0=90, f1=520): t = T(d) / d; ph = 2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t ** 1.7)) / SR; x = sum(np.sin(ph * r) / (i + 1) for i, r in enumerate((1, 1.006, 2.01, 3.0))); return (x * .35 + filt(noise(d), [1200, 7000], 'band') * t * .5) * t ** 2.4
def braam(root, d=3.4):
    t = T(d); x = sum(((root * r * dt * t + ph) % 1 * 2 - 1) * a for r, a in ((1, 1), (1.5, .45), (2, .55), (.5, .9)) for dt, ph in ((1, 0), (1.004, .3), (.9965, .6)))
    lo, hi = filt(x, 260, o=2), filt(x, 1300, o=2); e = np.minimum(t / .05, 1) * np.exp(-1.15 * t); return np.tanh((lo * .8 + hi * np.exp(-3.2 * t) * .7) * .5) * e
def pad(notes, d, bright=700, a=1.4, r=1.8):
    t = T(d); L = np.zeros((len(t), 2))
    for i, f in enumerate(notes):
        for c in (0, 1):
            x = sum(((f * dt * t + rng.random()) % 1 * 2 - 1) for dt in (1 - .003 * (c + .6), 1, 1 + .0034 * (1.4 - c))); L[:, c] += filt(x, bright * (1 + .25 * np.sin(i + c)), o=2) / (1 + .35 * i)
    return L * env(len(t), a, r)[:, None] * (1 + .12 * np.sin(2 * np.pi * .23 * t))[:, None] / len(notes)
def pluck(f, d=.55, b=1.): t = T(d); return (np.sin(2 * np.pi * f * t) + .45 * b * np.sin(4 * np.pi * f * t + .3) * np.exp(-9 * t) + .22 * b * np.sin(6 * np.pi * f * t) * np.exp(-16 * t)) * np.exp(-7.5 * t) * np.minimum(t / .003, 1)
def key(f, d=4.5): t = T(d); return sum(np.sin(2 * np.pi * f * h * (1 + 2.5e-4 * h * h) * t) * np.exp(-(.9 + .75 * h) * t) / h ** 1.35 for h in range(1, 8)) * np.minimum(t / .004, 1)
def groan(d, f, glide=.88):    # stressed steel: inharmonic friction modes gliding down in pitch
    t = T(d); g = glide ** (t / d + .05 * np.sin(2 * np.pi * .7 * t)); x = np.zeros(len(t)); am = filt(noise(d), 9); am = np.clip(am / am.std(), 0, 2.5)
    for r, a in ((1, 1), (1.47, .7), (2.09, .6), (2.56, .4), (3.9, .25)): x += a * np.sin(2 * np.pi * np.cumsum(f * r * g) / SR + 2.2 * np.sin(2 * np.pi * np.cumsum(f * .5 * g) / SR))
    return x * am * env(len(t), .5, .9) * .3
m, fx = Bus(), Bus()
n2f = lambda s: 440 * 2 ** ((s - 69) / 12)
# --- score: D minor, opening out to an unresolved Bb major 9 for the final question
CH = [(0, 5.6, [38, 45, 50, 53], 420), (5, 6.6, [34, 46, 50, 57], 560), (11, 8.8, [31, 43, 50, 58], 620), (19, 8.8, [33, 45, 52, 57], 760), (27, 7.8, [29, 41, 48, 53], 480), (34, 7.8, [34, 46, 53, 62], 900), (41, 8.6, [38, 45, 50, 57, 62], 1150), (49, 5.8, [34, 46, 53, 57, 60], 700), (54, 6.0, [31, 46, 50, 57, 65], 900)]
for t, d, ns, b in CH: m.add(pad([n2f(x) for x in ns], d, b), t, .34); m.add(np.sin(2 * np.pi * n2f(ns[0]) * T(d)) * env(int(d * SR), .8, 1.4), t, .13)
STEP = .25; pat = [0, 7, 12, 7, 15, 12, 7, 12]
for i in range(int(5 / STEP), int(48.6 / STEP)):       # ticking ostinato: thins out underwater, drives the launch
    t = i * STEP; ch = [c for c in CH if c[0] <= t][-1]; root = ch[2][0] + 24
    if 27.8 < t < 34 and i % 4: continue
    lvl = np.interp(t, [5, 11, 19, 27, 27.1, 34, 41, 48.6], [.035, .055, .085, .10, .06, .08, .10, .16]); note = root + pat[i % 8]
    if note % 12 in (4, 11, 6, 1): note -= 1
    m.add(pluck(n2f(note), b=np.interp(t, [5, 48], [.3, 1.])), t, lvl * (1.25 if i % 4 == 0 else .8), pan=.5 * np.sin(i * .9))
for i in range(int(19 / .5), int(48.8 / .5)):          # low pulse from the city onward
    t = i * .5
    if 27.4 < t < 34.2: continue
    m.add(sweep(82, 41, .34, 7) * np.exp(-9 * T(.34)), t, .20 if i % 2 == 0 else .10)
for t, s in ((49.6, 69), (50.6, 65), (51.6, 62), (53.2, 70), (54.4, 69), (55.4, 65), (56.9, 74), (58.0, 69)): m.add(key(n2f(s)), t, .105, pan=.2 * np.sin(s))
# --- sound design
fx.add(riser(.46, 160, 900), 0, .35); fx.add(impact(1.6, 4.2), .45, .95); fx.add(braam(36.7, 4.2), .45, .60); fx.add(whoosh(2.6, 120, 2400, .3), .5, .28)
fx.add(filt(brown(5.2), 95) * env(int(5.2 * SR), .5, 1.5), 0, .9)
for c, g in ((5, .45), (11, .5), (19, .62), (23, .38), (27, .3), (34, .42), (41, .5), (49, .5), (53, .4)): fx.add(whoosh(.95), c - .60, .22); fx.add(impact(1.), c, g)
fx.add(braam(29.1), 19, .30); fx.add(braam(36.7), 41, .26)
fx.add(riser(1.3), 7.2, .20); fx.add(impact(1.3), 8.5, .62)                                   # 9.81 -> 19.62 lands
for k in range(24): fx.add(filt(noise(.02), [2500, 6000], 'band') * np.exp(-260 * T(.02)), 7.2 + 1.3 * (k / 24) ** .8, .06, pan=.3 * (-1) ** k)
for t in (11.9, 12.75, 13.6, 14.35): 
    for q, g in ((0, .5), (.22, .33)): fx.add(sweep(74, 38, .26, 6) * np.exp(-13 * T(.26)), t + q, g)   # heartbeat
fx.add(whoosh(1.0, 200, 2600, .35), 14.70, .30); thud = lambda s: sweep(120, 38, .5, 9) * np.exp(-9 * T(.5)) + filt(noise(.5), 700) * np.exp(-34 * T(.5)) * .9
fx.add(thud(1), 15.92, .62, .45); fx.add(thud(1), 16.94, .34, -.45)                           # 2 g lands first, and harder
for t, f, d, g, p in ((19.8, 74, 3.0, .34, -.4), (21.9, 58, 2.6, .30, .5), (23.6, 88, 3.0, .36, .3), (25.1, 47, 2.2, .40, -.3)): fx.add(groan(d, f), t, g, p)
sea = filt(noise(1.7), [250, 5200], 'band') * (.6 + .4 * np.sin(2 * np.pi * .6 * T(1.7))); fx.add(sea * env(len(sea), .35, .25), 26.9, .11)
spl = filt(noise(1.5), [180, 6000], 'band') * np.exp(-3.4 * T(1.5)); fx.add(spl * np.minimum(T(1.5) / .02, 1), 28.20, .42); fx.add(impact(1.4), 28.25, .55)
uw = np.stack([filt(brown(6.2), 210) for _ in (0, 1)], 1) * env(int(6.2 * SR), .25, .8)[:, None]; fx.add(uw, 28.3, .75)
for _ in range(95):
    t0 = 28.3 + min(rng.exponential(1.0), 5.2); f = rng.uniform(320, 1300); d = rng.uniform(.03, .11); t = T(d); fx.add(np.sin(2 * np.pi * (f * t + f * 2.6 * t * t)) * np.sin(np.pi * t / d) ** 2, t0, .055, rng.uniform(-.8, .8))
for t0, g in ((30.3, .12), (32.4, .10)): fx.add(np.sin(2 * np.pi * 1180 * T(1.8)) * np.exp(-3.8 * T(1.8)) * np.minimum(T(1.8) / .004, 1), t0, g)
fx.add(groan(3.2, 41, .8), 30.6, .42)
fx.add(sweep(210, 52, 2.4, 2.2) * env(int(2.4 * SR), .5, .6), 36.0, .22); fx.add(filt(noise(2.4), [300, 1400], 'band') * env(int(2.4 * SR), 1.6, .3), 35.9, .06); fx.add(impact(1.), 38.25, .42)
rd = 7.75; t = T(rd); thr = np.interp(t, [0, .35, .6, 2.9, 3.95, rd - .5, rd], [0, .25, .62, .62, 1, .72, 0]); rk = np.stack([filt(brown(rd), 420) * 1.5 + filt(noise(rd), [90, 900], 'band') * .32 for _ in (0, 1)], 1)
cr = (rng.random(len(t)) > .9988) * rng.exponential(1, len(t)); cr = filt(fftconvolve(cr, np.exp(-T(.012) * 420) * rng.standard_normal(int(.012 * SR)))[:len(t)], [300, 5000], 'band')
fx.add((rk + cr[:, None] * .75) * thr[:, None], 41.32, .52); fx.add(impact(1.6), 41.5, .6); fx.add(riser(1.1), 44.2, .2); fx.add(impact(1.5), 45.3, .6)
fx.add(riser(2.2, 60, 240), 55.05, .10); fx.add(sweep(150, 60, 2.2, 1.6) * env(int(2.2 * SR), .8, .6), 55.0, .16); fx.add(impact(1.3, 3.4), 56.75, .52); fx.add(whoosh(1.2), 57.9, .16)
mus = m.b + .55 * verb(m.b, 3.6, 5200); sfx = fx.b + .22 * verb(fx.b, 2.6, 3000)
# --- narration: warm EQ, gentle compression, short room
vo = np.zeros(N)
for l in json.load(open(f'{W}/vo/meta.json')):
    x, sr = sf.read(f"{W}/vo/line{l['i']}.wav"); x = resample_poly(x, 2, 1); i = int(l['start'] * SR); vo[i:i + len(x)] += x[:N - i]
vo = filt(vo, 62, 'high'); vo = vo + .30 * filt(vo, [95, 210], 'band', 1) + .22 * filt(vo, [2600, 6000], 'band', 1) - .12 * filt(vo, [320, 620], 'band', 1)
e = np.sqrt(filt(vo ** 2, 12).clip(1e-9)); g = np.minimum(1, (.09 / np.maximum(e, 1e-4)) ** .42); vo = vo * g; vo /= np.abs(vo).max()
v2 = np.stack([vo, vo], 1); v2 = v2 + .055 * verb(v2, .9, 5200, .012)
mt = pyln.Meter(SR); lufs = mt.integrated_loudness; setl = lambda x, L: x * 10 ** ((L - lufs(x)) / 20)
v2 = setl(v2, -15.0); mus = setl(mus, -23.5); sfx = setl(sfx, -21.5)
act = filt((np.abs(vo) > .02).astype(float), 2.2).clip(0, 1); act = np.maximum(act, np.roll(act, -int(.12 * SR)))
duck = 1 - .56 * act; ds = 1 - .66 * act
mix = v2 + mus * duck[:, None] + sfx * ds[:, None]
for f in ('voice', 'music', 'sfx'): sf.write(f'{W}/vo/stem_{f}.wav', {'voice': v2, 'music': mus * duck[:, None], 'sfx': sfx * ds[:, None]}[f].clip(-1, 1), SR, subtype='PCM_16')
fade = np.ones(N); k = int(.9 * SR); fade[-k:] = np.linspace(1, 0, k) ** 1.3; mix *= fade[:, None]
# --- master: look-ahead limiter on a 4x-oversampled peak envelope
from scipy.ndimage import minimum_filter1d, uniform_filter1d
def limit(x, c):
    p = np.abs(resample_poly(x, 4, 1, axis=0)).max(1).reshape(-1, 4).max(1)[:len(x)]; g = np.minimum(1, c / np.maximum(p, 1e-9)); w = int(.006 * SR); return x * uniform_filter1d(minimum_filter1d(g, 2 * w), w)[:, None]
for _ in range(4): mix = limit(mix * 10 ** ((-14.0 - lufs(mix)) / 20), 10 ** (-1.5 / 20))
tp = 20 * np.log10(np.abs(resample_poly(mix, 4, 1, axis=0)).max()); sf.write(f'{W}/vo/mix.wav', mix, SR, subtype='PCM_24')
print('LUFS %.2f  TP %.2f dB' % (lufs(mix), tp))
for l in json.load(open(f'{W}/vo/meta.json')):
    a, b = int(l['start'] * SR), int((l['start'] + l['dur']) * SR); r = lambda x: 20 * np.log10(np.sqrt((x[a:b] ** 2).mean()) + 1e-9); print(l['i'], 'voice-over-bed margin %.1f dB' % (r(v2) - r(mus * duck[:, None] + sfx * ds[:, None])))
