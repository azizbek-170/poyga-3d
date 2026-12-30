"""O'yin musiqasini noldan yasaydi (faqat numpy) -> web/musiqa/poyga.ogg . Kerak: numpy, ffmpeg."""
import subprocess
import sys
from pathlib import Path

import numpy as np

SR, BPM, TAKT = 44100, 132, 32
ZARB = 60 / BPM
N = int(TAKT * 4 * ZARB * SR)
rng = np.random.default_rng(5)
chiq = np.zeros((2, N + SR * 2))
nota = lambda m: 440 * 2 ** ((m - 69) / 12)


def qosh(t, s, kuch=1.0, tomon=0.0):
    i = int(t * SR)
    s = s[: max(0, chiq.shape[1] - i)] * kuch
    chiq[0, i:i + len(s)] += s * (1 - max(0, tomon))
    chiq[1, i:i + len(s)] += s * (1 + min(0, tomon))


def arra(hz, davom, oxir=.02, detune=.006, yorug=.35):          # yumshoqroq "arra" to'lqini
    t = np.arange(int(davom * SR)) / SR
    s = sum(np.sin(2 * np.pi * hz * k * (1 + d) * t) / k * np.exp(-k * (1 - yorug) * .22) for k in range(1, 14) if hz * k < 15000 for d in (-detune, detune))
    return s * np.minimum(1, t / .004) * np.minimum(1, (davom - t) / oxir)


def baraban():
    t = np.arange(int(.32 * SR)) / SR
    return np.sin(2 * np.pi * (48 * t + 130 / 32 * (1 - np.exp(-32 * t)))) * np.exp(-9 * t) + .25 * rng.normal(size=len(t)) * np.exp(-300 * t)


def shovqin(davom, sunish, past=False):
    n = rng.normal(size=int(davom * SR))
    n = np.convolve(n, np.ones(6) / 6, "same") if past else np.diff(n, prepend=0)
    return n * np.exp(-sunish * np.arange(len(n)) / SR)


KICK, SNARE, HAT = baraban(), shovqin(.22, 18, True) * 1.6 + shovqin(.22, 22) * .35, shovqin(.05, 90)
AKKORD = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]        # Am F C G
KUY = [[76, 0, 74, 72, 0, 69, 72, 74], [72, 0, 69, 65, 0, 69, 72, 0], [76, 0, 79, 76, 0, 72, 74, 76], [74, 0, 71, 67, 0, 71, 74, 0]]
pump = np.ones(N + SR * 2)
for takt in range(TAKT):
    qism = takt // 8                                              # 0 kirish, 1 asosiy, 2 tinch, 3 cho'qqi
    bas, ak = AKKORD[takt % 4]
    t0 = takt * 4 * ZARB
    for z in range(4):
        t = t0 + z * ZARB
        if qism != 2 or takt % 8 >= 4 or z == 0:
            qosh(t, KICK, .95)
            i = int(t * SR)
            m = int(.22 * SR)
            pump[i:i + m] = np.minimum(pump[i:i + m], .35 + .65 * np.linspace(0, 1, m) ** .7)
        if z % 2 and qism != 2:
            qosh(t, SNARE, .34)
        for h in range(4):
            if qism in (1, 3) or h % 2 == 0:
                qosh(t + h * ZARB / 4, HAT, .1 if h == 2 else .05, .3)
    if takt % 8 == 7:                                             # bo'lim oxirida to'ldirish
        for h in range(8):
            qosh(t0 + (2 + h / 4) * ZARB, SNARE, .1 + h * .035)
musiqa = chiq.copy()
chiq[:] = 0
for takt in range(TAKT):
    qism, t0 = takt // 8, takt * 4 * ZARB
    bas, ak = AKKORD[takt % 4]
    for h in range(8):
        qosh(t0 + h * ZARB / 2, arra(nota(bas - 12 + (12 if h % 2 else 0)), ZARB / 2 * .9, yorug=.1), .2)
    for m, tom in zip(ak, (-.5, 0, .5)):
        qosh(t0, arra(nota(m), 4 * ZARB, .1, .009, .05 if qism != 3 else .4), .05, tom)
    for h in range(16):                                           # tez yugurik (arpedjio)
        if qism in (0, 1, 3):
            qosh(t0 + h * ZARB / 4, arra(nota(ak[h % 3] + 12), ZARB / 4 * .8, yorug=.3), .045, .6 * (-1) ** h)
    if qism in (1, 3):
        for h, m in enumerate(KUY[takt % 4]):
            if m:
                s = arra(nota(m + (12 if qism == 3 and takt % 8 >= 4 else 0)), ZARB / 2 * .95, .05, .004, .6)
                qosh(t0 + h * ZARB / 2, s, .085)
                qosh(t0 + (h + .75) * ZARB / 2, s, .03, .7)
musiqa += chiq * pump
musiqa[:, :SR * 2] += musiqa[:, N:N + SR * 2]                      # dumini boshiga qo'shamiz: takrorlanganda uzilmaydi
musiqa = np.tanh(musiqa[:, :N] * 1.1)
musiqa *= .85 / np.abs(musiqa).max()
fayl = Path(__file__).resolve().parent.parent / "web" / "musiqa" / "poyga.ogg"
fayl.parent.mkdir(exist_ok=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libvorbis", "-q:a", "4", str(fayl)],
               input=musiqa.T.astype("<f4").tobytes(), check=True)
print(f"{fayl.name}: {N / SR:.2f} soniya, {fayl.stat().st_size // 1024} KB")
