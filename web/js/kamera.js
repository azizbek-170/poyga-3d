// ───────────── KAMERA: poyga kamerasi va kino kadrlari ─────────────
// Kadr turlari Video ShotCraft kartalaridan olingan g'oyalar: kran ko'tarilishi, keskin yaqinlashish,
// dron sho'ng'ishi, muzlagan vaqtda aylanish. Menyu va takrorda kadrlar musiqa zarbida almashadi.
import { kamera, V, rnd, burchak, chek } from './sahna.js';
import { trassa } from './trassa.js';

const sil = t => { t = chek(t, 0, 1); return t * t * (3 - 2 * t); }, chiqish = t => 1 - (1 - chek(t, 0, 1)) ** 3;
const nuq = V(), qara = V(), a = V(), b = V();
// Mashinaga nisbatan nuqta: yon — o'ngga, tepa — balandga, old — oldinga
function nisbiy(v, m, yon, tepa, old) {
  const s = Math.sin(m.yaw), c = Math.cos(m.yaw), p = m.obj.position;
  return v.set(p.x + c * yon - s * old, p.y + tepa, p.z - s * yon - c * old);
}
function qoy(fov, tebranish = 0) {
  kamera.position.copy(nuq);
  kamera.position.x += rnd(-tebranish, tebranish); kamera.position.y += rnd(-tebranish, tebranish);
  kamera.lookAt(qara);
  kamera.fov = fov;
  kamera.updateProjectionMatrix();
}

// t — kadr boshlanganidan beri soniya, u — 0…1 kadrning qancha qismi o'tdi
const KADRLAR = {
  kran: (m, t, u) => { const k = chiqish(u); nisbiy(nuq, m, 3.2 + k * 3, .5 + k * 4.2, 3 + k * 4); nisbiy(qara, m, 0, .6, -k * .5); qoy(42 + k * 8); },
  aylana: (m, t) => { const q = 1 + t * .45; nisbiy(nuq, m, Math.sin(q) * 7, 1.5, Math.cos(q) * 7); nisbiy(qara, m, 0, .4, 0); qoy(46); },
  gildirak: (m, t, u) => { nisbiy(nuq, m, 3.4, .55, 3.4 - u * 6); nisbiy(qara, m, .4, .5, 1.6 - u * 3.4); qoy(38); },
  zarb: (m, t) => {                                  // keskin yaqinlashib, urilib to'xtaydi
    const k = chek(t / .16, 0, 1) ** 2, s = t > .16 ? Math.exp(-(t - .16) * 14) * .09 : 0;
    nisbiy(nuq, m, 2.4 - k * .8, 1.9 - k * .7, 12 - k * 6.4 - t * .12); nisbiy(qara, m, 0, .55, 0); qoy(48 - k * 6, s);
  },
  dron: (m, t, u) => { const k = sil(u); nisbiy(nuq, m, 9 - k * 6, 26 - k * 23, -16 + k * 7); nisbiy(qara, m, 0, .5, 1); qoy(52); },
  orqa: (m, t, u) => { nisbiy(nuq, m, -3.2 + u * 1.5, .8, -5.6); nisbiy(qara, m, .3, .7, 0); qoy(44); },
};
const MENYU = ['aylana', 'zarb', 'gildirak', 'kran', 'orqa', 'zarb', 'dron'];
export const menyu = { kadr: 0, boshi: 0, uzunligi: 3.6, vaqt: 0 };
export function menyuKadri(m, dt, zarb) {            // zarb.raqam oshganda va takt boshi kelganda yangi kadr
  menyu.vaqt += dt;
  if (zarb.yangiTakt && menyu.vaqt - menyu.boshi > 3) { menyu.kadr++; menyu.boshi = menyu.vaqt; }
  const t = menyu.vaqt - menyu.boshi;
  KADRLAR[MENYU[menyu.kadr % MENYU.length]](m, t, chek(t / menyu.uzunligi, 0, 1));
}

// ── Poyga oldidan kirish: dron → panjara bo'ylab → mashina orqasiga ──
export const KIRISH = 5;
export function kirishKadri(m, t) {
  const n = trassa.n, N = trassa.N;
  if (t < 2.1) {                                     // trassa ustidan uchib tushadi
    const k = sil(t / 2.1), q = n[Math.floor((N - 45 + k * 30) % N)];
    nuq.set(q.x + q.ox * 16 * (1 - k), q.y + 34 - k * 26, q.z + q.oz * 16 * (1 - k));
    qara.set(n[0].x, n[0].y + 3, n[0].z);
    return qoy(58 - k * 10);
  }
  if (t < 3.5) {                                     // startdagi mashinalar oldidan sirg'aladi
    const k = (t - 2.1) / 1.4, q = n[0];
    const old = 2 - k * 14, yon = -10.5 + k * 4;
    nuq.set(q.x + q.ox * yon + q.tx * old, q.y + 1.1, q.z + q.oz * yon + q.tz * old);
    qara.set(q.x - q.tx * (14 + k * 14), q.y + .6, q.z - q.tz * (14 + k * 14));
    return qoy(40);
  }
  const k = sil((t - 3.5) / 1.5);                    // o'yinchi mashinasining orqasiga aylanib o'tadi
  const q = (1 - k) * 2.6;
  nisbiy(nuq, m, Math.sin(q) * 7, 1.4 + k * 1.7, -Math.cos(q) * (7 + k * .6)); nisbiy(qara, m, 0, 1 + k * .2, k * 8);
  qoy(46 + k * 16);
}

// ── Poyga kamerasi ──
export function poygaKamerasi(m, o, dt, ichkarida) {
  const p = m.obj.position;
  if (!o.kameraTayyor) { o.kamYaw = m.yaw; o.kamY = p.y; o.uz = 7.6; o.kameraTayyor = true; }
  // Kamera mashina burnidan ko'ra harakat yo'nalishiga ko'proq qaraydi: driftda yonboshi ko'rinadi
  const tez = Math.hypot(m.vx, m.vz), yonalish = tez > 6 && m.old > 0 ? m.yaw + chek(burchak(Math.atan2(-m.vx, -m.vz) - m.yaw), -.5, .5) * .6 : m.yaw;
  o.kamYaw += burchak(yonalish - o.kamYaw) * (1 - Math.exp(-dt * 6));
  o.kamY += (p.y - o.kamY) * (1 - Math.exp(-dt * 12));
  o.uz += (7.4 - (m.nitroda ? -1.1 : 0) + chek(tez / 64, 0, 1) * .8 - o.uz) * (1 - Math.exp(-dt * 4));
  const s = Math.sin(o.kamYaw), c = Math.cos(o.kamYaw), k = o.silkinish * .35 + (m.nitroda ? .03 : 0);
  o.silkinish = Math.max(0, o.silkinish - dt * 3);
  const fov = 58 + Math.min(1, tez / 64) * 13 + (m.nitroda ? 10 : 0);                    // tezlik oshsa ko'rinish kengayadi
  o.fov += (fov - o.fov) * Math.min(1, dt * 4);
  if (ichkarida) {                                   // kapot ustidan
    nisbiy(nuq, m, 0, m.tur === 'jip' ? 1.75 : 1.4, .55);
    kamera.position.copy(nuq).add(a.set(rnd(-k, k), rnd(-k, k), 0));
    kamera.quaternion.copy(m.obj.quaternion);
    kamera.fov = o.fov; kamera.updateProjectionMatrix();
    return;
  }
  nuq.set(p.x + s * o.uz, o.kamY + 3, p.z + c * o.uz);
  qara.set(p.x - s * 9, o.kamY + 1.1, p.z - c * 9);
  qoy(o.fov, k);
}

// ── Marra: vaqt sekinlashadi, kamera mashina atrofida aylanadi ──
export function marraKadri(m, t) {
  const q = .4 + sil(t / 2.4) * 2.7;
  nisbiy(nuq, m, Math.sin(q) * 6.4, 1.2 + Math.sin(t) * .5, -Math.cos(q) * 6.4); nisbiy(qara, m, 0, .7, 0);
  qoy(50);
}

// ── Takror (televideniyedagidek): har taktda boshqa kamera ──
const TAKROR = ['yolda', 'vertolyot', 'old', 'yolda', 'gildirak', 'yolda', 'orqada'];
const tk = { kadr: -1, boshi: 0, tur: '', x: 0, y: 0, z: 0 };
export const takrorBoshla = () => { tk.kadr = -1; };
export function takrorKadri(m, vaqt, zarb) {
  const p = m.obj.position, uzoq = Math.hypot(p.x - tk.x, p.z - tk.z);
  if (tk.kadr < 0 || (zarb.yangiTakt && vaqt - tk.boshi > 1.7) || (tk.tur === 'yolda' && uzoq > 95) || vaqt < tk.boshi) {
    tk.kadr++; tk.boshi = vaqt; tk.tur = TAKROR[tk.kadr % TAKROR.length];
    const q = trassa.n[(m.i + 14) % trassa.N], o = (tk.kadr % 2 ? 1 : -1) * 15;
    Object.assign(tk, { x: q.x + q.ox * o, y: q.y + [1, 5, 2.2][tk.kadr % 3], z: q.z + q.oz * o });
  }
  const t = vaqt - tk.boshi;
  if (tk.tur === 'yolda') {                          // yo'l chetidagi operator: mashina uzoqda bo'lsa yaqinlashtiradi
    nuq.set(tk.x, tk.y, tk.z); qara.copy(p).add(b.set(0, .6, 0));
    return qoy(chek(620 / Math.max(8, uzoq), 13, 62), .012);
  }
  if (tk.tur === 'vertolyot') { nisbiy(nuq, m, 12, 17, -13 + t * 2); nisbiy(qara, m, 0, 0, 5); return qoy(50); }
  if (tk.tur === 'old') { nisbiy(nuq, m, 2.6 - t * .7, 1, 7.5); nisbiy(qara, m, 0, .7, 0); return qoy(48, .02); }
  if (tk.tur === 'gildirak') { nisbiy(nuq, m, 2, .55, -2.6); nisbiy(qara, m, .9, .6, 6); return qoy(66, .02); }
  nisbiy(nuq, m, 1.2, 1.5, -6.5); nisbiy(qara, m, 0, .9, 4); qoy(60, .015);
}
