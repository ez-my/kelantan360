"""Jana semua bunyi latar aplikasi dengan sintesis, tanpa rakaman atau sampel orang lain.

Guna: python3 tools/build_sound.py [nama ...]   (perlu numpy dan ffmpeg)
Setiap gelung dibina secara berkala (hujung bersambung dengan mula), kemudian ditambah
0.25 saat di kedua dua hujung. Pemain mengulang dari 0.25 hingga 0.25 + panjang gelung.
"""
import subprocess, sys, pathlib
import numpy as np

SR, PAD = 44100, .25
OUT = pathlib.Path(__file__).resolve().parent.parent / 'audio'


def noise(n, r, lo=20, hi=18000, tilt=0., soft=.35):
    """Hingar berkala dengan jalur dan kecondongan spektrum tertentu (dB setiap oktaf)."""
    f = np.fft.rfftfreq(n, 1 / SR); f[0] = 1
    a = 10 ** (tilt * np.log2(f / 1000) / 20)
    a *= 1 / (1 + (lo / f) ** (2 / soft)) ** .5 / (1 + (f / hi) ** (2 / soft)) ** .5
    X = a * np.exp(2j * np.pi * r.random(len(f))); X[0] = 0
    x = np.fft.irfft(X, n); return x / x.std()


def band(x, lo, hi, soft=.35):
    f = np.fft.rfftfreq(len(x), 1 / SR); f[0] = 1e-3
    return np.fft.irfft(np.fft.rfft(x) / (1 + (lo / f) ** (2 / soft)) ** .5 / (1 + (f / hi) ** (2 / soft)) ** .5, len(x))


def slow(n, r, hz):
    """Lengkung rawak perlahan 0 hingga 1, berkala."""
    k = max(3, int(n / SR * hz)); p = r.random(k); t = np.arange(n) / n * k; i = t.astype(int); u = t - i; u = u * u * (3 - 2 * u)
    return p[i % k] * (1 - u) + p[(i + 1) % k] * u


def put(x, at, s, g=1.):
    """Tambah bunyi pendek pada kedudukan at (saat), membalut di hujung."""
    i = (int(at * SR) + np.arange(len(s))) % x.shape[-1]; np.add.at(x, i, s * g)


def pan(L, at, s, g, p):
    a = (p + 1) * np.pi / 4; put(L[0], at, s, g * np.cos(a)); put(L[1], at, s, g * np.sin(a))


def room(x, r, t60, wet, pre=.012, lp=5200):
    """Gema bilik: konvolusi berkala dengan hingar yang mereput."""
    out = []
    for ch in x:
        m = int(t60 * SR * 1.2); ir = np.zeros(x.shape[-1]); e = r.standard_normal(m) * 10 ** (-3 * np.arange(m) / (t60 * SR)); k = int(pre * SR); ir[k:k + m] = e
        ir = band(ir, 180, lp); ir /= np.sqrt((ir ** 2).sum()); out.append(ch + wet * np.fft.irfft(np.fft.rfft(ch) * np.fft.rfft(ir), len(ch)))
    return np.array(out)


def env(n, a, d):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) / d)


# ───── Suara ramai: sumber glotis dan forman, tiada perkataan sebenar ─────
VOW = [(730, 1190, 2500), (500, 1750, 2450), (320, 2250, 2950), (470, 930, 2450), (340, 850, 2350), (580, 1300, 2450)]


def talk(sec, r, f0):
    """Satu orang bercakap merepek: suku kata rawak dengan nada naik turun."""
    n = int(sec * SR); y = np.zeros(n); at = 0.; base = f0
    while at < sec - .3:
        phrase = r.integers(4, 13); fall = r.uniform(.8, .95)
        for s in range(phrase):
            d = r.uniform(.085, .2) * (1.5 if s == phrase - 1 else 1); m = int(d * SR); i0 = int(at * SR)
            if i0 + m >= n: return y
            t = np.arange(m) / SR; f = base * (1.12 - .24 * s / phrase * (1 - fall) * 4) * (1 + .05 * np.sin(2 * np.pi * (3 + r.random() * 2) * t + r.random() * 6)) * r.uniform(.93, 1.1)
            ph = 2 * np.pi * np.cumsum(f) / SR; v = VOW[r.integers(6)]; w = VOW[r.integers(6)]; k = min(1.18, (f0 / 120) ** .22); z = np.zeros(m); u = t / d
            for h in range(1, int(min(4200, SR / 2.2) / base) + 1):
                fr = h * base; g = 0
                for q, (A, B) in enumerate(zip(v, w)): c = (A + (B - A) * u) * k; g = g + [1, .55, .28][q] / (1 + ((fr - c) / (55 + 40 * q + c * .035)) ** 2)
                z += g * np.sin(h * ph) / h ** .55
            e = np.sin(np.pi * np.clip(u, 0, 1)) ** .55 * r.uniform(.55, 1); y[i0:i0 + m] += z * e
            if r.random() < .45: # bunyi geser konsonan
                q = int(r.uniform(.025, .07) * SR); c = r.standard_normal(q) * np.hanning(q); c = np.diff(c, prepend=0); y[i0:i0 + q] += c[:len(y[i0:i0 + q])] * r.uniform(.15, .5)
            at += d * r.uniform(.8, 1.05)
        at += r.uniform(.25, 1.5)
    return y


def babble(sec, r, count, near=.35):
    n = int(sec * SR); L = np.zeros((2, n))
    for i in range(count):
        s = talk(sec * r.uniform(.6, .95), r, r.choice([r.uniform(95, 140), r.uniform(175, 245), r.uniform(180, 255)])); s /= s.std() + 1e-9
        d = r.random() ** .7; m = min(len(s), n); s = band(np.pad(s[:m], (0, n - m)), 130, 5200 - 3300 * d); pan(L, r.uniform(0, sec), s, near + (1 - near) * (1 - d) ** 1.5, r.uniform(-.9, .9))
    return L / L.std()


def clink(r, f=None, d=.12):
    """Bunyi sudu, pinggan atau gelas: jumlah mod logam atau seramik."""
    n = int(.6 * SR); t = np.arange(n) / SR; f = f or r.uniform(1900, 4200); s = sum(a * np.sin(2 * np.pi * f * q * t + r.random() * 6) * np.exp(-t / (d / q ** .6)) for q, a in ((1, 1), (1.51, .6), (2.32, .5), (2.93, .3), (4.1, .2)))
    return s * np.minimum(1, t / .0008) + .5 * np.exp(-t / .003) * r.standard_normal(n) * .4


# ───── Gelung ─────
def pasar(r):
    L = room(babble(24, r, 34), r, 1.5, 1.15); n = L.shape[1]
    for _ in range(26): pan(L, r.uniform(0, 24), band(np.pad(clink(r, r.uniform(500, 1500), .05), (0, 3000)), 200, 4000), r.uniform(.1, .35), r.uniform(-1, 1))
    return L + .12 * np.array([noise(n, r, 90, 900, -5) for _ in '12'])


def kedai(r):
    n = 24 * SR; L = babble(24, r, 11, .25) * .8
    for _ in range(34): pan(L, r.uniform(0, 24), clink(r, d=r.uniform(.05, .14)), r.uniform(.12, .6) ** 1.2, r.uniform(-1, 1))
    for _ in range(5): # kacau air dalam gelas
        a, f, p = r.uniform(0, 22), r.uniform(2300, 3300), r.uniform(-.8, .8)
        for j in range(r.integers(5, 10)): pan(L, a + j * r.uniform(.14, .17), clink(r, f * r.uniform(.98, 1.03), .06), r.uniform(.15, .3), p)
    return room(L, r, .55, .55) + .13 * np.array([noise(n, r, 70, 700, -4) for _ in '12'])


def goreng(r):
    n = 14 * SR; x = noise(n, r, 2400, 11000, -1.5) * (.5 + .5 * slow(n, r, 7)) * (.7 + .3 * slow(n, r, .6)) * .55
    k = int(14 * 260); at = r.random(k) * 14; g = r.pareto(2.2, k) * .5
    for a, b in zip(at, g): m = r.integers(20, 160); put(x, a, r.standard_normal(m) * np.exp(-np.arange(m) / (m / 5)), min(b, 5))
    for _ in range(26): m = int(r.uniform(.008, .03) * SR); t = np.arange(m) / SR; put(x, r.uniform(0, 14), np.sin(2 * np.pi * r.uniform(500, 1600) * t * (1 + 12 * t)) * np.hanning(m), r.uniform(.4, 1.6))
    return np.array([band(x, 500, 12500) + .16 * noise(n, r, 90, 420, -4)])


def ombak(r):
    T = 30; n = T * SR; t = np.arange(n) / SR; L = .16 * np.array([noise(n, r, 45, 1500, -4) for _ in '12'])
    lo, mi, hi = ([noise(n, r, *a) for _ in '12'] for a in ((40, 480, -4), (250, 3000, -4), (1800, 9000, -3)))
    for a, g, p in ((1.5, 1, -.25), (9.2, .75, .35), (16.4, .95, .05), (23.6, .8, -.4)):
        u = (t - a) % T; rise = np.clip(u / 2.6, 0, 1) ** 2.2; br = np.exp(-np.maximum(0, u - 2.6) / 1.5); back = np.clip((u - 2.7) / .7, 0, 1) * np.exp(-np.maximum(0, u - 3.2) / 2.3)
        for c, q in enumerate((1 - p * .5, 1 + p * .5)): L[c] += g * q * (.9 * lo[c] * rise * br + .75 * mi[c] * rise ** 1.8 * br + .3 * hi[c] * back)
    return L


def air(r):
    n = 16 * SR; L = np.array([noise(n, r, 130, 7000, -3.6) * (.86 + .14 * slow(n, r, 5)) + .45 * noise(n, r, 60, 380, -3) * (.7 + .3 * slow(n, r, 2)) for _ in '12'])
    for _ in range(620): m = int(r.uniform(.012, .05) * SR); t = np.arange(m) / SR; pan(L, r.uniform(0, 16), np.sin(2 * np.pi * r.uniform(380, 1500) * (t + r.uniform(2, 7) * t * t)) * np.hanning(m), r.uniform(.15, .6), r.uniform(-1, 1))
    return L


def chirp(f0, f1, d, r, wob=0, h2=.12):
    n = int(d * SR); u = np.arange(n) / n; f = f0 + (f1 - f0) * u + wob * np.sin(2 * np.pi * u * 2.5); ph = 2 * np.pi * np.cumsum(f) / SR; return (np.sin(ph) + h2 * np.sin(2 * ph)) * np.sin(np.pi * u) ** .8


def kampung(r):
    T = 32; n = T * SR; L = np.array([.16 * noise(n, r, 220, 4200, -4) * (.25 + .75 * slow(n, r, .35)) + .05 * noise(n, r, 60, 500, -3) for _ in '12']); B = np.zeros((2, n))
    for a, f, p, g in ((2, 860, -.6, .55), (13.5, 860, -.6, .5), (22, 800, .5, .33)): # merbok: siri pendek lembut
        for j in range(8): s = chirp(f * (1.12 if j == 0 else 1), f * .93, .2 if j == 0 else .085, r, h2=.05); pan(B, a + (0 if j == 0 else .16 + j * .125), s, g * (1 - j * .05), p)
    for a, p, g in ((6, .7, .3), (17.5, .2, .24), (27.5, -.8, .28)): # burung kecil: siulan turun naik
        f = r.uniform(2700, 3600)
        for j in range(r.integers(4, 8)): pan(B, a + j * r.uniform(.17, .21), chirp(f * r.uniform(.92, 1.1), f * r.uniform(.8, 1.25), r.uniform(.07, .13), r, 160), g * r.uniform(.6, 1), p)
    for a, p in ((9.7, -.3), (20.2, .85), (30, .1)): # pipit
        for j in range(r.integers(5, 11)): pan(B, a + j * .11 + r.random() * .05, chirp(r.uniform(4300, 5600), r.uniform(3700, 4600), .04, r), r.uniform(.08, .17), p + r.uniform(-.1, .1))
    for a, p in ((11, .4), (25, -.4)): # merbah: bunyi berair dua nada
        for f, g, dt in ((1500, 1900, 0), (2100, 1700, .15), (1650, 2300, .31), (2200, 1600, .5)): pan(B, a + dt, chirp(f, g, .13, r, 120), .22, p)
    return L + room(B, r, 1.1, .5, .03, 6000)


def malam(r):
    T = 24; n = T * SR; t = np.arange(n) / SR; L = np.array([.045 * noise(n, r, 150, 2500, -4) for _ in '12'])
    for f, rate, duty, g, p in ((4310, 2.0, .42, .16, -.7), (4720, 1.625, .4, .12, .6), (3980, 2.25, .36, .08, .1), (6150, 0, 1, .035, -.2), (5480, 0, 1, .03, .8)): # cengkerik
        f = round(f * T) / T; tr = round(r.uniform(38, 58) * T) / T; e = .5 - .5 * np.cos(2 * np.pi * tr * t); e = e ** 1.5
        if rate: u = (t * rate + r.random()) % 1; e = e * np.clip(np.sin(np.pi * np.clip(u / duty, 0, 1)) * 3, 0, 1)
        s = np.sin(2 * np.pi * f * t) * e * (.6 + .4 * slow(n, r, .4)); L[0] += g * np.cos((p + 1) * np.pi / 4) * s; L[1] += g * np.sin((p + 1) * np.pi / 4) * s
    for _ in range(13): # katak
        a, f, p, g = r.uniform(0, T), r.uniform(210, 420), r.uniform(-1, 1), r.uniform(.06, .2)
        for j in range(r.integers(2, 6)): m = int(.13 * SR); q = np.arange(m) / SR; pan(L, a + j * .24, np.sin(2 * np.pi * f * q + 2.2 * np.sin(2 * np.pi * f * .5 * q)) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 42 * q))) * np.hanning(m), g, p)
    return room(L, r, .8, .25)


def bandar(r):
    T = 28; n = T * SR; t = np.arange(n) / SR; L = np.array([.5 * noise(n, r, 35, 420, -5) + .1 * noise(n, r, 300, 2200, -5) for _ in '12'])
    for a, g, dr, bk in ((3, .9, 1, 0), (10, .7, -1, 1), (16.5, 1, -1, 0), (23, .65, 1, 1)): # kereta dan motosikal lalu
        u = (t - a + T / 2) % T - T / 2; e = 1 / (1 + (u / 1.1) ** 2) ** 1.3; x = noise(n, r, 180, 2300, -3.5) * e; f = (95 if bk else 48) * (1 - .06 * np.tanh(u * 1.4)) ; ph = 2 * np.pi * np.cumsum(f) / SR; w = np.clip(1 - (np.abs(u) / 7) ** 4, 0, 1)
        x = x + sum(np.sin(k * ph) / k ** (.7 if bk else 1) for k in range(1, 9 if bk else 6)) * e * (.35 if bk else .5) * w; p = np.tanh(u * .9) * dr * .8; L[0] += g * x * np.cos((p + 1) * np.pi / 4); L[1] += g * x * np.sin((p + 1) * np.pi / 4)
    return L


def hujan(r):
    n = 16 * SR; L = np.array([noise(n, r, 500, 11000, -2.2) * (.85 + .15 * slow(n, r, 1.2)) + .4 * noise(n, r, 70, 600, -3) for _ in '12'])
    for _ in range(2600): m = r.integers(40, 260); pan(L, r.uniform(0, 16), r.standard_normal(m) * np.exp(-np.arange(m) / (m / 6)), r.uniform(.4, 1.7), r.uniform(-1, 1))
    for _ in range(300): m = int(r.uniform(.01, .03) * SR); t = np.arange(m) / SR; pan(L, r.uniform(0, 16), np.sin(2 * np.pi * r.uniform(700, 2200) * (t + 6 * t * t)) * np.hanning(m), r.uniform(.2, .7), r.uniform(-1, 1))
    return L


def dron(r):
    T = 6; n = T * SR; t = np.arange(n) / SR; x = np.zeros(n)
    for f in (166, 169.5, 173, 178.5): # empat motor, setiap satu sedikit berbeza
        f = round(f * T) / T; ph = 2 * np.pi * f * t + .5 * np.sin(2 * np.pi * r.integers(2, 6) / T * t + r.random() * 6)
        for k in range(1, 22): x += np.sin(k * ph + r.random() * 6) / k ** .95 * (1.5 if k % 2 == 0 else 1)
    x /= x.std(); return np.array([band(x + .45 * noise(n, r, 700, 7000, -3) * (.8 + .2 * np.sin(2 * np.pi * round(170 * T) / T * t)), 140, 6000)])


ALL = {f.__name__: (f, i) for i, f in enumerate((pasar, kedai, goreng, ombak, air, kampung, malam, bandar, hujan, dron))}


def write(name):
    f, i = ALL[name]; x = f(np.random.default_rng(100 + i)); x = x - x.mean(axis=1, keepdims=True); x *= .1 / x.std(); x = np.tanh(x * 1.15) / 1.15; x *= min(1, .89 / np.abs(x).max())
    k = int(PAD * SR); y = np.concatenate([x[:, -k:], x, x[:, :k]], axis=1); OUT.mkdir(exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(len(y)), '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '64k' if len(y) == 1 else '96k', str(OUT / f'{name}.mp3')], input=y.T.astype('<f4').tobytes(), check=True)
    print(f'{name:8} {x.shape[1] / SR:5.1f}s  rms {x.std():.3f}  puncak {np.abs(x).max():.2f}  {(OUT / (name + ".mp3")).stat().st_size // 1024} KB')


if __name__ == '__main__':
    for q in sys.argv[1:] or ALL: write(q)
