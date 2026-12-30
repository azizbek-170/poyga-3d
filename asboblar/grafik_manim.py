"""Manim bilan har trassa uchun jonli grafik (xarita + tezlik) -> web/video/<tur>.webm

    node asboblar/trassa_malumot.mjs > trassalar.json
    python asboblar/grafik_manim.py trassalar.json <vaqtinchalik papka> [shahar|chol|qor] [--til=ru|en]
"""
import json
import shutil
import subprocess
import sys
from pathlib import Path

from manim import (DOWN, LEFT, RIGHT, UP, Axes, Create, DecimalNumber, Dot, FadeIn, Line, Scene, Text, ValueTracker, VGroup, VMobject,
                   Write, always_redraw, color_gradient, linear, tempconfig)

TIL = next((a[6:] for a in sys.argv if a.startswith("--til=")), "uz")
sys.argv = [a for a in sys.argv if not a.startswith("--til=")]
QOSHIMCHA = "" if TIL == "uz" else "_" + TIL
M = json.loads(Path(sys.argv[1]).read_text("utf-8-sig"))
TRASSALAR, LUGAT = M["trassalar"], M["lugat"]
SOZLAR = {"masofa, km": ["расстояние, км", "distance, km"], "Uzunligi": ["Длина", "Length"], "Burilishlar": ["Повороты", "Turns"], "Eng sekin joyi": ["Самое медленное место", "Slowest point"], "km": ["км", "km"], "ta": ["", ""]}
Text.set_default(font="Segoe UI")
PAPKA = Path(__file__).resolve().parent.parent / "web" / "video"
SHKALA = color_gradient(["#ff4d3d", "#ffd23e", "#4be08a"], 32)       # sekin = qizil, tez = yashil


def tr(s):                                  # --til=ru yoki --til=en bo'lsa, yozuvni lug'atdan almashtiradi
    if TIL == "uz":
        return s
    k = ("ru", "en").index(TIL)
    for a, b in {**LUGAT, **SOZLAR}.items():
        if s == a:
            return b[k]
        if s == a.upper():
            return b[k].upper()
    raise KeyError(s)


def sig(t, eni):                            # uzun yozuvni joyiga sig'diradi
    return t.scale_to_fit_width(eni) if t.width > eni else t


class Grafik(Scene):
    t = None

    def construct(self):
        t, p = self.t, self.t["nuqtalar"]
        N, km = len(p), t["uzunlik"] / 1000
        xs, zs = [q[0] for q in p], [q[2] for q in p]
        k = min(6.0 / (max(xs) - min(xs)), 4.6 / (max(zs) - min(zs)))
        X = lambda i: [(p[i % N][0] - (max(xs) + min(xs)) / 2) * k - 3.3, -(p[i % N][2] - (max(zs) + min(zs)) / 2) * k - .5, 0]
        eng, sekin = max(q[3] for q in p), min(q[3] for q in p)
        rang = lambda v: SHKALA[int((v - sekin) / (eng - sekin + .01) * 31)]
        # burilishlar soni: yetarlicha egri bo'lgan uzluksiz bo'laklar
        egri = [abs(q[4]) > .008 for q in p]
        burilish = sum(egri[i] and not egri[i - 1] for i in range(N))

        fon = VMobject(stroke_width=16, stroke_color="#3a3358").set_points_as_corners([X(i) for i in range(0, N + 1, 2)])
        yol = VGroup(*[Line(X(i), X(i + 3), stroke_width=7, color=rang(p[i][3])) for i in range(0, N, 2)])
        nom = Text(tr(t["nom"]), font_size=50, weight="BOLD", color="#ffd23e").to_corner(UP + LEFT, buff=.4)
        o = Axes(x_range=[0, km, .5], y_range=[0, 250, 50], x_length=5.6, y_length=2.9, tips=False,
                 axis_config={"color": "#8a80b0", "stroke_width": 2}).move_to([3.7, -1.55, 0])
        belgi = VGroup(*[Text(str(v), font_size=18, color="#b8b0d8").next_to(o.c2p(0, v), LEFT, buff=.1) for v in (0, 100, 200)],
                       Text(tr("km/soat"), font_size=18, color="#b8b0d8").next_to(o.c2p(0, 250), UP, buff=.1),
                       Text(tr("masofa, km"), font_size=18, color="#b8b0d8").next_to(o, DOWN, buff=.12))
        son = VGroup()
        for i, (yozuv, qiymat, xona, birlik) in enumerate([("Uzunligi", km, 2, "km"), ("Burilishlar", burilish, 0, "ta"), ("Eng sekin joyi", sekin, 0, "km/soat")]):
            q = VGroup(Text(tr(yozuv), font_size=24, color="#b8b0d8"), Text(f"{qiymat:.{xona}f} {tr(birlik)}".strip(), font_size=28, weight="BOLD", color="#fff4d6")).arrange(RIGHT, buff=.25)
            son.add(q)
        son.arrange(DOWN, aligned_edge=LEFT, buff=.2).move_to([3.6, 2.35, 0])

        v = ValueTracker(0)
        i = lambda: min(N - 1, int(v.get_value() * N))
        nuqta = always_redraw(lambda: Dot(X(i()), radius=.16, color="#ffffff", stroke_width=4, stroke_color="#e23b2e"))
        chiziq = always_redraw(lambda: VMobject(stroke_width=4, stroke_color="#4be08a").set_points_as_corners(
            [o.c2p(j / N * km, p[j][3]) for j in range(0, i() + 1, 2)] + [o.c2p(i() / N * km, p[i()][3])]))
        uchi = always_redraw(lambda: Dot(o.c2p(i() / N * km, p[i()][3]), radius=.09, color=rang(p[i()][3])))
        hozir = always_redraw(lambda: Text(f"{p[i()][3]:.0f}", font_size=30, weight="BOLD", color=rang(p[i()][3])).next_to(o.c2p(i() / N * km, p[i()][3]), UP, buff=.12))

        self.add(fon)
        self.play(Write(nom), Create(yol, lag_ratio=.1), run_time=1.3)
        self.play(Create(o), FadeIn(belgi), FadeIn(son, shift=UP * .2), run_time=.6)
        self.add(chiziq, uchi, hozir, nuqta)
        self.play(v.animate.set_value(1), run_time=5.5, rate_func=linear)
        self.wait(.8)


vaqtincha = Path(sys.argv[2])
for t in TRASSALAR:
    if len(sys.argv) > 3 and t["tur"] not in sys.argv[3:]:
        continue
    with tempconfig({"pixel_width": 768, "pixel_height": 432, "frame_rate": 24, "background_color": "#1c1730", "media_dir": str(vaqtincha / (t["tur"] + TIL)),
                     "disable_caching": True, "verbosity": "ERROR", "progress_bar": "none", "output_file": t["tur"]}):
        s = Grafik()
        s.t = t
        s.render()
        mp4 = Path(s.renderer.file_writer.movie_file_path)
    PAPKA.mkdir(parents=True, exist_ok=True)
    chiq = PAPKA / f"{t['tur']}{QOSHIMCHA}.webm"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp4), "-an", "-c:v", "libvpx-vp9", "-crf", "36", "-b:v", "0", "-row-mt", "1", str(chiq)], check=True)
    print(chiq.name, chiq.stat().st_size // 1024, "KB", flush=True)
