"""Musiqa zarblarini librosa bilan topadi -> web/musiqa/poyga.json . Kamera kadrlari shu zarblarda almashadi.

O'z musiqangizni qo'ymoqchi bo'lsangiz: uni web/musiqa/poyga.ogg nomi bilan saqlang,
Python 3.13 da  pip install librosa  qiling va shu faylni ishga tushiring.
"""
import json
from pathlib import Path

import librosa
import numpy as np

papka = Path(__file__).resolve().parent.parent / "web" / "musiqa"
y, sr = librosa.load(papka / "poyga.ogg", sr=22050)
kuch = librosa.onset.onset_strength(y=y, sr=sr)
bpm, kadr = librosa.beat.beat_track(onset_envelope=kuch, sr=sr, trim=False)
zarb = librosa.frames_to_time(kadr, sr=sr)
akkord = librosa.util.sync(librosa.feature.chroma_cqt(y=y, sr=sr), kadr, aggregate=np.median)      # har zarbdagi notalar
farq = np.linalg.norm(np.diff(akkord, axis=1), axis=0)[: len(kadr) - 1]                             # akkord qayerda almashadi
bosh = int(np.argmax([farq[f::4].mean() for f in range(4)]))       # takt boshi: akkord eng ko'p almashadigan zarb
rms = librosa.feature.rms(y=y)[0]
quvvat = np.array([rms[a:b].mean() for a, b in zip(kadr, [*kadr[1:], len(rms)]) if b > a])
quvvat = (quvvat - quvvat.min()) / (np.ptp(quvvat) or 1)
(papka / "poyga.json").write_text(json.dumps({"bpm": round(60 / float(np.diff(zarb).mean()), 2), "davomiylik": round(len(y) / sr, 3), "taktBoshi": bosh,
                                              "zarblar": [round(float(z), 3) for z in zarb], "quvvat": [round(float(q), 2) for q in quvvat]}), "utf-8")
print("BPM", round(60 / np.diff(zarb).mean(), 1), "| zarblar:", len(zarb), "| takt boshi:", bosh, "| birinchilari:", zarb[:4].round(3), "| o'rtacha oraliq:", np.diff(zarb).mean().round(4))
