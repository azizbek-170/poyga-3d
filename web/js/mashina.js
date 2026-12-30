// ───────────── MASHINA HARAKATI VA RAQIBLAR AQLI ─────────────
import { SOZLAMA, OLCHOV } from './sozlama.js';
import { sahna, chek, burchak } from './sahna.js';
import { trassa, yoldaTop } from './trassa.js';
import { mashinaModeli } from './modellar.js';
import { QADAM, jismYasa, jismQoy, mashinaKuch } from './fizika.js';

export function mashinaYasa(turi, rang, orin, raqib = null) {
  const m = {
    ...turi, rang, raqib, obj: mashinaModeli(turi.tur, rang), olchov: OLCHOV[turi.tur],
    x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, old: 0, yon: 0, i: 0, o: 0, yerda: 1, tepa: 1,
    bosib: 0, nitro: 50, nitroda: false, sirpanmoqda: false, urildi: 0, urTomon: [0, 0], agdarildi: 0, vaqt: 0, tugadi: 0, orin: 1,
    odam: null,                                      // odam boshqarsa, uning ma'lumotlari (oyin.js)
    kir: { gaz: 0, burilish: 0, tormoz: false, nitro: false },
  };
  jismYasa(m);
  const nuqta = -3 - orin * 2;                       // 2 qatorli start panjarasi
  m.bosib = nuqta;
  m.i = (nuqta + trassa.N) % trassa.N;
  yolgaQoy(m, orin % 2 ? 4 : -4);
  sahna.add(m.obj);
  return m;
}
export function mashinaOchir(m) { sahna.remove(m.obj); m.obj.userData.tozala(); }
export function yolgaQoy(m, chetga = 0) {            // mashinani yo'lga to'g'rilab qo'yadi
  const q = trassa.n[m.i], qiyalik = (trassa.n[(m.i + 1) % trassa.N].y - trassa.n[(m.i - 1 + trassa.N) % trassa.N].y) / (2 * trassa.ds);
  Object.assign(m, { old: 0, yon: 0, o: chetga, agdarildi: 0 });
  jismQoy(m, q.x + q.ox * chetga, q.y + .05, q.z + q.oz * chetga, Math.atan2(-q.tx, -q.tz), qiyalik);
}

// Motor, tormoz va shina: Rapier'ga qanday tezlik kerakligini aytamiz
export function mashinaHayda(m) {
  const k = m.kir, dt = QADAM, chimda = Math.abs(m.o) > SOZLAMA.yolEni + 1;
  m.nitroda = k.nitro && m.nitro > 0 && k.gaz > 0;
  if (m.nitroda) m.nitro = Math.max(0, m.nitro - SOZLAMA.nitroSarfi * dt);
  const eng = m.tezlik * (m.kuchlilik ?? 1) * (m.nitroda ? SOZLAMA.nitroKuchi : 1) * (chimda ? .5 : 1);
  mashinaKuch(m, (old, yon) => {
    if (k.gaz > 0 && old < eng) old += m.kuch * (m.nitroda ? 1.8 : 1) * Math.max(.12, 1 - Math.max(0, old) / eng) * 1.4 * dt;
    if (k.gaz < 0) old -= (old > 0 ? 34 : 9 * (1 + Math.min(0, old) / 14)) * dt;        // tormoz, keyin orqaga
    if (k.tormoz) old -= Math.sign(old) * Math.min(Math.abs(old), 15 * dt);
    if (old > eng) old -= (old - eng) * (chimda ? 2.2 : 1) * dt;
    old -= old * (k.gaz ? .02 : .35) * dt;
    // Burilish: juda sekinda kam, katta tezlikda og'irroq
    const burilish = -k.burilish * m.burilish * chek(old / 12) * (1 - .35 * Math.min(1, Math.abs(old) / 64)) * (k.tormoz ? 1.3 : 1);
    yon *= Math.exp(-(k.tormoz ? 1.6 : m.ushlash * trassa.sirpanish) * dt);              // yonga sirpanish so'nadi
    return { old, yon, burilish };
  });
}
// Rapier hisoblab bo'lgach: mashina trassaning qayerida ekanini yangilaymiz
export function mashinaKuzat(m) {
  const fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw), N = trassa.N;
  m.old = m.vx * fx + m.vz * fz; m.yon = m.vz * fx - m.vx * fz;
  m.sirpanmoqda = m.yerda > .4 && Math.abs(m.yon) > 7 && m.old > 14;
  if (m.sirpanmoqda) m.nitro = Math.min(100, m.nitro + 11 * QADAM);                      // drift nitro beradi
  const q = yoldaTop(m.i, m.x, m.z);
  m.bosib += ((q.i - m.i + N + N / 2) % N) - N / 2;                                      // jami bosib o'tilgan nuqtalar
  m.i = q.i; m.o = q.o;
  // Ag'darilib qolsa yoki trassadan chiqib ketsa, o'zi yo'lga qaytadi
  m.agdarildi = m.tepa < .35 && Math.hypot(m.vx, m.vz) < 6 ? m.agdarildi + QADAM : 0;
  if (m.agdarildi > 1.2 || Math.abs(m.o) > SOZLAMA.chegara + 5 || m.y < q.y - 5 || !Number.isFinite(m.x)) yolgaQoy(m);
}

// ── Raqib: oldindagi nuqtaga qarab buriladi, burilishdan oldin sekinlaydi ──
export function raqibBoshqar(m, hammasi, men, dt) {
  const { n, N, ds } = trassa, r = m.raqib;
  let maqsad = r.yolak;
  for (const b of hammasi) {                         // oldinda mashina bo'lsa, yonidan o'tadi
    const oraliq = (b.bosib - m.bosib) * ds;
    if (b !== m && oraliq > 1 && oraliq < 22 && Math.abs(b.o - m.o) < 3.2 && b.old < m.old + 2) maqsad = b.o > 0 ? b.o - 5 : b.o + 5;
  }
  r.chetga += (chek(maqsad, -6.5, 6.5) - r.chetga) * Math.min(1, dt * 1.5);
  const q = n[(m.i + 3 + Math.round(Math.max(0, m.old) * .28 / ds)) % N];
  const dx = q.x + q.ox * r.chetga - m.x, dz = q.z + q.oz * r.chetga - m.z;
  m.kir.burilish = chek(-burchak(Math.atan2(-dx, -dz) - m.yaw) * 3.5);

  // Orqada qolsa tezroq, juda oldinda bo'lsa sekinroq: poyga qiziq bo'lsin
  const farq = men ? (m.bosib - men.bosib) * ds : 0;
  m.kuchlilik = r.kuch * (farq > 70 ? .94 : farq < -90 ? 1.06 : 1);
  const mumkin = n[(m.i + 2) % N].tezlik * (.8 + .25 * r.kuch);
  m.kir.gaz = m.old > mumkin + 5 ? -1 : m.old > mumkin ? 0 : 1;
  r.tiqildi = Math.abs(m.old) < 3 ? r.tiqildi + dt : 0;
  if (r.tiqildi > 2.5) { yolgaQoy(m, r.yolak); r.tiqildi = 0; }
}
