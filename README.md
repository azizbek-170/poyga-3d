# Poyga — 3D mashina poygasi

### ▶ [Brauzerda oʻynash](https://poyga-3d.pages.dev/)

[![Poyga oʻyinidan kadr](rasm.jpg)](https://poyga-3d.pages.dev/)

**Zaxira havola:** https://azizbek-170.github.io/poyga-3d/

**Tillar / Languages / Языки:** O'zbekcha, English, Русский. Til menyudagi tugmalar bilan tanlanadi, matnlar `web/js/tarjima.js` da.

**Ishga tushirish:** PyCharm'da `main.py` ni oching va ▶ Run bosing. O'yin brauzerda ochiladi.
Hech narsa o'rnatish shart emas, internet ham kerak emas.

**PyCharm'siz:** Python 3 o'rnatilgan bo'lsa, shu papkada `python main.py` deb yozing.

**Maqsad:** 3 ta raqibdan oldin 3 aylanani tugatish. Trassalar: shahar, cho'l, qorli tog'.

**Ikki kishilik rejim:** menyuda **IKKI KISHI** ni tanlang. Ekran ikkiga bo'linadi, kim oldin kelsa, o'sha yutadi.

| Vazifasi | 1-o'yinchi | 2-o'yinchi |
|---|---|---|
| haydash | WASD | strelkalar |
| tormoz va drift | Bo'shliq | J |
| nitro | Shift (chap) | K |
| yo'lga qaytish | R | L |

## Bir kishilik tugmalar

| Tugma | Vazifasi |
|---|---|
| W / S yoki ↑ / ↓ | gaz / tormoz va orqaga |
| A / D yoki ← / → | burilish |
| Bo'shliq | qo'l tormozi (burilishda drift, nitro to'ldiradi) |
| Shift | nitro |
| V / R | kamera / yo'lga qaytish |
| N | film uslubi: tabiiy, kino, anime, eski kino, termo, chizma, piksel |
| P / M | pauza / ovoz |
| Bo'shliq yoki Enter | poyga oldidagi kino kadrlarini o'tkazib yuborish |

## Sekin ishlasa

Menyudagi **SIFAT** qatorida AVTO turadi: o'yin kompyuterga mos sifatni o'zi tanlaydi. Xohlasangiz PAST ni tanlang.
PAST sifatda yengil modellar (`*_past.glb`) ishlatiladi, ularni `asboblar/yengil_modellar.py` yasaydi.
Kuchli videokartada YUQORI ni tanlasangiz, soyalar, yaltiroq bo'yoq va shu'lalar yoqiladi.

## Qaysi vosita nimaga ishlatilgan

| Vosita | O'yinda nima qiladi |
|---|---|
| Blender | mashinalar, daraxt, qoya, bochka modellari (`web/modellar`) |
| Rapier | prujina, og'irlik, to'qnashuv, qulaydigan konus va bochkalar |
| pixelfx | nitro olovi, uchqun, portlash, mushak rasmlari (`web/effektlar`) |
| Manim | menyudagi trassa grafigi (`web/video`) |
| librosa | musiqa zarblarini topadi (`web/musiqa/poyga.json`), menyu va takror kadrlari shu zarbda almashadi |
| Video ShotCraft | kamera harakatlari g'oyasi (`kamera.js`), kodi noldan yozilgan |
| Lemo Opuscar | film uslublari g'oyasi (`uslub.js`), kodi noldan yozilgan |

## Fayllar (`web/js`)

| Fayl | Ichida nima bor |
|---|---|
| `sozlama.js` | mashinalar, trassalar, raqiblar, musiqa balandligi — **o'zgartirishni shu yerdan boshlang** |
| `sahna.js` | osmon, quyosh, soya, sifat darajalari |
| `yol.js`, `trassa.js` | yo'l shakli, yer, uylar va daraxtlar |
| `modellar.js` | Blender modellarini o'qish |
| `fizika.js` | Rapier fizikasi |
| `mashina.js` | haydash, nitro, raqiblar aqli |
| `effekt.js` | olov, tutun, uchqun, shina izi, qor |
| `kamera.js` | poyga kamerasi va kino kadrlari |
| `uslub.js` | film uslublari |
| `boshqaruv.js` | klaviatura va telefon |
| `hud.js` | spidometr, xarita, natija grafigi |
| `ovoz.js` | motor, effektlar, musiqa |
| `oyin.js` | menyu, poyga qoidalari, asosiy sikl |

`asboblar` papkasida model, musiqa va grafiklarni **qayta yasaydigan** skriptlar bor. O'ynash uchun ular kerak emas.

Litsenziyalar: [Three.js](https://threejs.org) — MIT, [Rapier](https://rapier.rs) — Apache-2.0, [pixelfx](https://github.com/patch-gg/pixelfx) — MIT. Matnlari `web/kutubxona` va `web/effektlar` ichida.
