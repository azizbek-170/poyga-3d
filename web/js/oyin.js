// ───────────── ASOSIY FAYL: menyu, poyga, takror, asosiy sikl ─────────────
import * as THREE from 'three';
import { SOZLAMA, MASHINALAR, RAQIB_RANGLARI, DARAJALAR, TRASSALAR, OCHKO, USLUBLAR } from './sozlama.js';
import { render, sahna, kamera, hudOlcham, rnd, chek, soyaniSur, sifat, sifatQoy, materiallar } from './sahna.js';
import { trassa, trassaYasa, buyumlarniYasa, buyumlarniChiz } from './trassa.js';
import { mashinaYasa, mashinaOchir, mashinaHayda, mashinaKuzat, raqibBoshqar, yolgaQoy } from './mashina.js';
import { QADAM, fizikaTayyor, dunyoYasa, dunyoQadam, buyumlar, bochkaPortla } from './fizika.js';
import { modellarniYukla, mashinaJonli } from './modellar.js';
import { effektlarniYukla, effektlarniYangila, effektlarniTozala, effekt, isit, olovYasa, tutun, shinaIzi, qorYogdir } from './effekt.js';
import { KIRISH, menyuKadri, kirishKadri, poygaKamerasi, marraKadri, takrorKadri, takrorBoshla } from './kamera.js';
import { kadrgaChiz, ekranga, togridan } from './uslub.js';
import { boshqaruvniUla, odamBoshqar, qoyVor, sensor } from './boshqaruv.js';
import { hudChiz, hudTozala, hudKino, vaqtMatni, grafikChiz, grafikBoshla } from './hud.js';
import { OVOZ, ovozniYoq, ovozAlmashtir, motorOvozi, musiqaniYukla, musiqaKuchi, zarbniOl } from './ovoz.js';
import { TIL } from './til.js';

const VIDEO_TIL = TIL === 'uz' ? '' : '_' + TIL;      // videodagi yozuv ham tanlangan tilda

const $ = id => document.getElementById(id);

// ── Xotira: rekordlar, ochko va tanlangan uslub brauzerda saqlanadi ──
const KALIT = 'poyga-xotira';
const xotira = { ochko: 0, rekord: {}, uslub: 0, sifat: 0 };     // sifat: 0 — avto, 1 — past, 2 — o'rta, 3 — yuqori
try { Object.assign(xotira, JSON.parse(localStorage.getItem(KALIT))); } catch { /* xotirasiz ham o'ynasa bo'ladi */ }
const saqla = () => { try { localStorage.setItem(KALIT, JSON.stringify(xotira)); } catch { /* saqlanmasa ham davom etamiz */ } };

const P = {                                          // poyga holati
  holat: 'menyu',                                    // menyu | kirish | sanoq | poyga | marra | natija | pauza
  trassa: 0, mashina: 1, mashina2: 0, daraja: 1, ikkilik: 0,          // ikkilik: 1 bo'lsa ikki kishi o'ynaydi
  uslub: chek(xotira.uslub | 0, 0, USLUBLAR.length - 1),
  sifat: chek(xotira.sifat | 0, 0, 3),
  mashinalar: [], odamlar: [], vaqt: 0, sanoq: 0, kutish: 0, rekord: 0, oldingiHolat: '', ichkarida: false,
  hisob: [0, 0],                                     // ikki kishilik o'yinda g'alabalar soni
  kino: 0,                                           // kirish yoki marra kadri boshlanganidan beri soniya
};
const KUTISH = 25;                                   // birinchi odam tugatgach, ikkinchisiga beriladigan vaqt
const MARRA = 2.4;                                   // marradagi sekin kadr, soniya
function ayt(matn, vaqt = 1.6, kimga = P.odamlar) { for (const m of kimga) { m.odam.xabar = matn; m.odam.xabarVaqti = vaqt; } }
const odamYasa = raqam => ({ raqam, aylana: 1, teskari: 0, xabar: '', xabarVaqti: 0, silkinish: 0, kamYaw: 0, fov: 60, kameraTayyor: false, havoda: 0, aylanaBoshi: 0, tez: [[]], aylanaVaqti: [] });

// ── Oynalar ──
function oynaOch(sarlavha, matn, tugma, bosilganda, tur = '') {
  $('sarlavha').textContent = sarlavha;
  $('matn').textContent = matn;
  $('boshla').textContent = tugma;
  $('boshla').onclick = () => { ovozniYoq(); $('boshla').blur(); bosilganda(); };
  $('menyuga').hidden = tur === 'menyu';
  $('tanlov').hidden = $('video').hidden = tur !== 'menyu';
  $('grafik').hidden = tur !== 'natija';
  $('oyna').className = tur;
  $('boshla').hidden = $('oyna').hidden = false;
}
$('menyuga').onclick = () => boshMenyu();

function tanlovYasa(id, royxat, kalit) {
  royxat.forEach((r, i) => {
    const b = document.createElement('button');
    b.textContent = r.nom;
    b.onclick = () => { ovozniYoq(); P[kalit] = i; if (kalit === 'uslub') uslubSaqla(); else if (kalit === 'sifat') sifatTanla(); else tayyorla(); malumot(); };
    $(id).append(b);
  });
}
const uslubSaqla = () => { xotira.uslub = P.uslub; saqla(); };
tanlovYasa('oyinchilar', [{ nom: 'BIR KISHI' }, { nom: 'IKKI KISHI' }], 'ikkilik');
tanlovYasa('trassalar', TRASSALAR, 'trassa');
tanlovYasa('mashinalar', MASHINALAR, 'mashina');
tanlovYasa('mashinalar2', MASHINALAR, 'mashina2');
$('oyinchilarQatori').hidden = sensor;                // telefonda ikki kishiga joy yetmaydi
tanlovYasa('darajalar', DARAJALAR, 'daraja');
tanlovYasa('uslublar', USLUBLAR, 'uslub');
tanlovYasa('sifatlar', ['AVTO', 'PAST', 'O\'RTA', 'YUQORI'].map(nom => ({ nom })), 'sifat');
function sifatTanla() {
  xotira.sifat = P.sifat; saqla();
  if (P.sifat) sifatQoy(3 - P.sifat); else sifatniTop();
}
function malumot() {
  for (const [id, k] of [['oyinchilar', 'ikkilik'], ['trassalar', 'trassa'], ['mashinalar', 'mashina'], ['mashinalar2', 'mashina2'], ['darajalar', 'daraja'], ['uslublar', 'uslub'], ['sifatlar', 'sifat']])
    [...$(id).children].forEach((b, i) => b.classList.toggle('tanlangan', i === P[k]));
  $('ikkinchiQator').hidden = !P.ikkilik;
  $('matn').textContent = P.ikkilik
    ? '1-o\'yinchi: WASD · Bo\'shliq — drift · Shift — nitro · R — qaytish\n2-o\'yinchi: strelkalar · J — drift · K — nitro · L — qaytish'
    : sensor ? 'Gaz o\'zi bosiladi. Pastdagi tugmalar bilan buriling, tormoz va nitro bering.' : 'WASD — haydash · Bo\'shliq — tormoz va drift · Shift — nitro\nV — kamera · R — yo\'lga qaytish · N — uslub · P — pauza · M — ovoz';
  const m = MASHINALAR[P.mashina];
  $('malumot').textContent = `${m.nom}: ${m.izoh} (${Math.round(m.tezlik * 3.6)} km/soat)\nRekord: ${P.rekord ? vaqtMatni(P.rekord) : 'hali yo\'q'}   Jami ochko: ${xotira.ochko}`;
  videoQoy(TRASSALAR[P.trassa].tur);
}
// Trassa grafigi: Manim'da yasalgan video. To'liq yuklab olamiz, shunda takrorlanganda uzilmaydi.
const videolar = {};
async function videoQoy(tur) {
  try {
    videolar[tur] ??= fetch(`video/${tur}${VIDEO_TIL}.webm`).then(j => { if (!j.ok) throw 0; return j.blob(); }).then(b => URL.createObjectURL(b));
    const url = await videolar[tur], v = $('video');
    if (TRASSALAR[P.trassa].tur !== tur || v.src === url) return;
    v.src = url; if (P.holat === 'menyu') await v.play();
  } catch { /* video ochilmasa ham o'yin ishlaydi */ }
}
function boshMenyu() {
  P.holat = 'menyu'; P.hisob = [0, 0];
  tayyorla();
  oynaOch('POYGA', '', 'START', poygaBoshla, 'menyu');
  malumot();
}

// ── Poyga ──
let yozuv = [], yozuvSanoq = 0, takrorVaqti = 0, yigma = 0;           // takror uchun mashinalar yo'li
function tayyorla() {                                // trassa va mashinalarni start chizig'iga qo'yadi
  const t = TRASSALAR[P.trassa];
  if (trassa?.nom !== t.nom) trassaYasa(t);
  for (const n of trassa.nitrolar) { n.kut = 0; n.obj.visible = true; }
  P.mashinalar.forEach(m => { m.olov.ochir(); mashinaOchir(m); });
  effektlarniTozala();
  dunyoYasa(trassa);
  buyumlarniYasa();
  const tanlangan = [MASHINALAR[P.mashina]];
  if (P.ikkilik) tanlangan.push(MASHINALAR[P.mashina2]);
  P.odamlar = tanlangan.map((t, i) => {              // odamlar oxirgi qatordan boshlaydi
    const rang = i && t === tanlangan[0] ? '#ff5ac8' : t.rang;                       // bir xil mashina bo'lsa, ikkinchisi pushti
    const m = mashinaYasa(t, rang, 4 - tanlangan.length + i);
    m.odam = odamYasa(i);
    return m;
  });
  P.mashinalar = [...P.odamlar, ...RAQIB_RANGLARI.slice(0, 4 - tanlangan.length).map((r, i) =>
    mashinaYasa(MASHINALAR[i], r, i, { kuch: DARAJALAR[P.daraja].kuch - i * .015, yolak: [-3.5, 3.5, 0][i], chetga: i % 2 ? 4 : -4, tiqildi: 0 }))];
  for (const m of P.mashinalar) m.olov = olovYasa(m.obj, m.olchov.oq[1] + .95);
  yozuv = []; yozuvSanoq = 0; yigma = 0;
  Object.assign(P, { vaqt: 0, kutish: KUTISH, rekord: xotira.rekord[t.tur] ?? 0 });
  materiallar(sahna);
  for (let i = 0; i < 40; i++) turib();              // mashinalar prujinasiga o'tirib olsin
  orinlar();
}
function turib() {                                   // startda turish: faqat og'irlik va prujina ishlaydi
  for (const m of P.mashinalar) { Object.assign(m.kir, { gaz: 0, burilish: 0, tormoz: true, nitro: false }); mashinaHayda(m); }
  dunyoQadam(P.mashinalar);
  for (const m of P.mashinalar) { mashinaKuzat(m); m.urildi = 0; }
}
function poygaBoshla() {
  tayyorla();
  qoyVor();
  P.holat = 'kirish'; P.kino = 0;
  $('oyna').hidden = true; $('video').pause();
  isit(() => chiz(0, { yangiTakt: false }));
}
function sanoqBoshla() {
  P.holat = 'sanoq'; P.sanoq = 3;
  OVOZ.sanoq();
}
const PAUZALI = ['kirish', 'sanoq', 'poyga'];
function pauza() {
  if (P.holat === 'pauza') { P.holat = P.oldingiHolat; $('oyna').hidden = true; return; }
  if (!PAUZALI.includes(P.holat)) return;
  P.oldingiHolat = P.holat; P.holat = 'pauza';
  qoyVor();
  oynaOch('PAUZA', 'Biroz dam oling.', 'DAVOM ETISH', pauza);
}
function orinlar() {                                 // avval tugatganlar, keyin ko'proq yurganlar
  [...P.mashinalar].sort((a, b) => (a.tugadi || Infinity) - (b.tugadi || Infinity) || b.bosib - a.bosib).forEach((m, i) => { m.orin = i + 1; });
}
let natijaOyna = () => {};
function ikkilikNatija() {
  const [a, b] = P.odamlar, g = a.orin < b.orin ? 0 : 1, tur = TRASSALAR[P.trassa].tur;
  P.hisob[g]++;
  const eng = Math.min(a.tugadi || Infinity, b.tugadi || Infinity), yangi = !P.rekord || eng < P.rekord;
  if (yangi) { xotira.rekord[tur] = eng; saqla(); }
  const qator = m => `${m.odam.raqam + 1}-o'yinchi: ${m.orin}-o'rin, ${m.tugadi ? vaqtMatni(m.tugadi) : 'ulgurmadi'}`;
  const oxirgi = P.trassa === TRASSALAR.length - 1;
  return [`${g + 1}-O'YINCHI YUTDI!`, `${qator(a)}\n${qator(b)}${yangi ? '\nYANGI REKORD!' : ''}\nHisob: ${P.hisob[0]} : ${P.hisob[1]}`,
    oxirgi ? 'YANA BIR BOR' : 'KEYINGI TRASSA', () => { if (!oxirgi) P.trassa++; poygaBoshla(); }];
}
function birNatija() {
  const orin = P.odamlar[0].orin, ochko = Math.round(OCHKO[orin - 1] * DARAJALAR[P.daraja].ochko), tur = TRASSALAR[P.trassa].tur;
  const yangi = !P.rekord || P.vaqt < P.rekord;
  if (yangi) xotira.rekord[tur] = P.vaqt;
  xotira.ochko += ochko;
  saqla();
  const matn = `Vaqt: ${vaqtMatni(P.vaqt)}${yangi ? '  — YANGI REKORD!' : `\nRekord: ${vaqtMatni(P.rekord)}`}\nOchko: +${ochko}   Jami: ${xotira.ochko}`;
  const oxirgi = P.trassa === TRASSALAR.length - 1;
  if (orin > 1) return [`${orin}-O'RIN`, `${matn}\nYutish uchun birinchi keling!`, 'QAYTADAN', poygaBoshla];
  if (oxirgi) return ['G\'ALABA!', `${matn}\nSiz oxirgi trassada ham birinchisiz!`, 'YANA BIR BOR', poygaBoshla];
  return ['G\'ALABA!', matn, 'KEYINGI TRASSA', () => { P.trassa++; poygaBoshla(); }];
}
const yulduz = () => P.odamlar.reduce((a, b) => a.orin < b.orin ? a : b);              // kamera marrada kimni ko'rsatadi
function tugadi() {                                  // avval sekin marra kadri, keyin natija va takror
  P.holat = 'marra'; P.kino = 0;
  const n = P.ikkilik ? ikkilikNatija() : birNatija(), y = yulduz();
  if (P.ikkilik || y.orin === 1) for (let i = 0; i < 7; i++) {                          // g'olibga mushaklar
    const q = trassa.n[(y.i + [8, 3, -6, 12, -10, 0, 16][i] + trassa.N) % trassa.N], s = i % 2 ? 1 : -1;
    effekt('mushak', q.x + q.ox * 24 * s, q.y + rnd(9, 16), q.z + q.oz * 24 * s, 24, { kuch: 2.2, kechikish: i * .22 });
  }
  natijaOyna = () => {
    P.holat = 'natija'; takrorVaqti = 0;
    takrorBoshla(); grafikBoshla();
    oynaOch(...n, 'natija');
  };
}
// Natija oynasidagi grafik chiziqlari
function grafikChiziqlari() {
  const mumkin = { nom: 'mumkin bo\'lgan tezlik', tez: trassa.n.map(q => Math.min(q.tezlik, P.odamlar[0].tezlik) * 3.6) };
  return [mumkin, ...P.odamlar.map(m => {
    const v = m.odam.aylanaVaqti, eng = v.length ? v.indexOf(Math.min(...v)) : 0;
    return { nom: P.ikkilik ? `${m.odam.raqam + 1}-o'yinchi` : `eng tez aylanangiz${v.length ? ` ${vaqtMatni(v[eng])}` : ''}`, tez: m.odam.tez[eng] ?? [] };
  })];
}

boshqaruvniUla({
  pauza,
  otkaz: () => { if (P.holat !== 'kirish' || P.kino < .3) return false; P.kino = KIRISH; return true; },
  kamera: () => { P.ichkarida = !P.ichkarida; },
  qaytar: kim => { const m = P.odamlar[kim]; if (P.holat === 'poyga' && m && !m.tugadi) yolgaQoy(m); },
  uslub: () => { P.uslub = (P.uslub + 1) % USLUBLAR.length; uslubSaqla(); ayt(`USLUB: ${USLUBLAR[P.uslub].nom}`, 1.2); if (P.holat === 'menyu') malumot(); },
  ovoz: () => ayt(ovozAlmashtir() ? 'OVOZ YOQILDI' : 'OVOZ O\'CHIRILDI'),
}, () => PAUZALI.includes(P.holat), () => P.ikkilik === 1);

// ── Tutun, uchqun, shina izi ──
const ehtimol = soniyada => Math.random() < soniyada * QADAM * (sifat === 2 ? .4 : 1);
function mashinaEffektlari(m) {
  const s = Math.sin(m.yaw), c = Math.cos(m.yaw), tez = Math.abs(m.old), chimda = Math.abs(m.o) > SOZLAMA.yolEni + 1, qor = trassa.tur === 'qor';
  const sirpanish = m.yerda > .3 ? chek((Math.abs(m.yon) - 5) / 9, 0, 1) + (m.kir.tormoz && tez > 12 ? .5 : 0) + (m.kir.gaz < 0 && m.old > 14 ? .35 : 0) : 0;
  for (const g of [2, 3]) {                          // orqa g'ildiraklar
    const yon = (g === 2 ? -1 : 1) * m.olchov.iz, orq = m.olchov.oq[1], x = m.x + c * yon + s * orq, z = m.z - s * yon + c * orq;
    shinaIzi(m, g, x, m.y, z, chimda ? 0 : sirpanish, qor);
    if (sirpanish > .25 && ehtimol(26)) tutun(qor ? 'qor' : 'tutun', x, m.y + .25, z, m.vx * .25 + rnd(-1, 1), rnd(.4, 1.4), m.vz * .25 + rnd(-1, 1), qor ? .8 : 1.1, rnd(.6, 1.2));
    if ((chimda || qor) && m.yerda && tez > 8 && ehtimol(qor && !chimda ? tez * .25 : tez * .55)) tutun(qor ? 'qor' : trassa.tur === 'chol' ? 'chang' : 'ot', x, m.y + .2, z, m.vx * .2 + rnd(-2, 2), rnd(.8, 2.6), m.vz * .2 + rnd(-2, 2), 1, rnd(.5, 1.1));
  }
  // Havodan tushish
  if (m.yerda) {
    if (m.havoda > .35) {
      for (let i = 0; i < 10; i++) tutun(qor ? 'qor' : 'tutun', m.x + rnd(-1, 1), m.y + .2, m.z + rnd(-2, 2), rnd(-4, 4), rnd(.5, 2), rnd(-4, 4), 1.2, .8);
      if (m.odam) { OVOZ.tushdi(); m.odam.silkinish = Math.max(m.odam.silkinish, .5); }
    }
    m.havoda = 0;
  } else m.havoda = (m.havoda ?? 0) + QADAM;
  if (m.odam) m.odam.havoda = m.havoda;
  // To'qnashuv: uchqun tegilgan tomonda chiqadi
  m.uchqunKut = (m.uchqunKut ?? 0) - QADAM;
  if (m.urildi > 2.5 && m.uchqunKut < 0) {
    m.uchqunKut = .12;
    const [nx, nz] = m.urTomon;
    effekt('uchqun', m.x - nx * 1.3, m.y + .7, m.z - nz * 1.3, chek(m.urildi * .35, 2, 6), { kuch: 3, bur: rnd(0, 6) });
    if (m.odam && m.urildi > 5) { OVOZ.zarba(); m.odam.silkinish = Math.max(m.odam.silkinish, Math.min(1, m.urildi / 22)); }
  }
  m.urildi = 0;
}
function bochkalar() {
  for (const b of buyumlar) {
    if (b.tur !== 'bochka' || b.portladi || b.jism.isSleeping()) continue;
    const v = b.jism.linvel();
    if (Math.hypot(v.x, v.y, v.z) < 9) continue;     // qattiq urilgan bochka portlaydi
    const p = bochkaPortla(b, P.mashinalar);
    effekt('portlash', p.x, p.y - .5, p.z, 15);
    effekt('uchqun', p.x, p.y + .5, p.z, 11, { kuch: 4 });
    for (let i = 0; i < 3; i++) effekt('olov', p.x + rnd(-1, 1), p.y - .4, p.z + rnd(-1, 1), 4.5, { kuch: 2.5, kechikish: .25 + i * .3 });
    for (let i = 0; i < 16; i++) tutun('qora', p.x, p.y + .5, p.z, rnd(-6, 6), rnd(1, 7), rnd(-6, 6), 2.2, rnd(.8, 1.8));
    OVOZ.portlash();
    for (const m of P.odamlar) m.odam.silkinish = Math.max(m.odam.silkinish, chek(1.3 - Math.hypot(m.x - p.x, m.z - p.z) / 40, 0, 1));
  }
}

function poygaQadami() {                             // fizika va qoidalarning bitta qadami (QADAM soniya)
  const dt = QADAM, marra = P.holat === 'marra';
  const oldingi = P.odamlar.reduce((a, b) => a.bosib > b.bosib ? a : b);               // raqiblar oldindagi odamga moslashadi
  if (!marra) P.vaqt += dt;
  for (const m of P.mashinalar) {
    if (m.odam && !m.tugadi) { if (!P.avto) odamBoshqar(m.odam.raqam, m.kir, dt); }
    else raqibBoshqar(m, P.mashinalar, m.odam ? null : oldingi, dt);
    mashinaHayda(m);
  }
  dunyoQadam(P.mashinalar);
  for (const m of P.mashinalar) {
    mashinaKuzat(m);
    mashinaEffektlari(m);
    if (!m.tugadi && !marra && m.bosib >= SOZLAMA.aylanalar * trassa.N) {
      m.tugadi = P.vaqt;
      if (m.odam) { m.odam.aylanaVaqti.push(P.vaqt - m.odam.aylanaBoshi); m.raqib = { kuch: .7, yolak: 5, chetga: m.o, tiqildi: 0 }; m.kir.tormoz = m.kir.nitro = false; }   // tugatgan mashina o'zi yuradi
    }
  }
  bochkalar();
  if (++yozuvSanoq % Math.round(1 / 30 / QADAM) === 0) {                      // soniyasiga 30 marta yozib boramiz, oxirgi 24 soniya saqlanadi
    yozuv.push(P.mashinalar.map(m => [m.hozir.p.x, m.hozir.p.y, m.hozir.p.z, m.hozir.q.x, m.hozir.q.y, m.hozir.q.z, m.hozir.q.w, m.i, m.nitroda ? 1 : 0, m.kir.burilish]));
    if (yozuv.length > 720) yozuv.shift();
  }
  if (marra) return;

  for (const n of trassa.nitrolar) {                 // nitro ballonlari
    n.obj.rotation.y += dt * 3;
    if ((n.kut -= dt) > 0) continue;
    n.obj.visible = true;
    const m = P.mashinalar.find(m => Math.hypot(m.x - n.obj.position.x, m.z - n.obj.position.z) < 3.2);
    if (!m) continue;
    n.kut = 8; n.obj.visible = false;
    m.nitro = Math.min(100, m.nitro + 35);
    if (m.odam) { OVOZ.olindi(); ayt('NITRO +35', 1, [m]); }
  }
  orinlar();

  for (const m of P.odamlar) {
    if (m.tugadi) continue;
    const o = m.odam, q = trassa.n[m.i];
    o.teskari = m.vx * q.tx + m.vz * q.tz < -4 ? o.teskari + dt : 0;
    const aylana = Math.max(1, Math.floor(m.bosib / trassa.N) + 1);
    if (aylana > o.aylana) {
      o.aylana = aylana; o.aylanaVaqti.push(P.vaqt - o.aylanaBoshi); o.aylanaBoshi = P.vaqt; o.tez.push([]);
      OVOZ.aylana(); ayt(aylana === SOZLAMA.aylanalar ? 'OXIRGI AYLANA!' : `${aylana}-AYLANA`, 1.6, [m]);
    }
    if (m.bosib >= 0) o.tez[o.aylana - 1][m.i] = Math.abs(m.old) * 3.6;
  }
  const tugatgan = P.odamlar.filter(m => m.tugadi).length;
  if (tugatgan) P.kutish -= dt;
  if (tugatgan === P.odamlar.length || P.kutish <= 0) tugadi();
}

// ── Ko'rinish: Rapier'ning ikki qadami orasini silliqlaymiz ──
const A = new THREE.Quaternion(), B = new THREE.Quaternion();
function pozaQoy(obj, p0, q0, p1, q1, k) {
  obj.position.set(p0.x + (p1.x - p0.x) * k, p0.y + (p1.y - p0.y) * k, p0.z + (p1.z - p0.z) * k);
  obj.quaternion.copy(A.set(q0.x, q0.y, q0.z, q0.w)).slerp(B.set(q1.x, q1.y, q1.z, q1.w), k);
}
function mashinalarniKorsat(dt, sekin) {
  if (P.holat === 'natija' && yozuv.length > 60) {   // takror: yozib olingan yo'l qayta o'ynaladi
    const eski = takrorVaqti;
    takrorVaqti = (takrorVaqti + dt) % ((yozuv.length - 2) / 30);
    const f = takrorVaqti * 30, i = Math.floor(f), k = f - i, qayta = takrorVaqti < eski;
    if (qayta) takrorBoshla();
    P.mashinalar.forEach((m, j) => {
      const a = yozuv[i][j], b = yozuv[i + 1][j], o = l => ({ x: l[0], y: l[1], z: l[2] }), q = l => ({ x: l[3], y: l[4], z: l[5], w: l[6] });
      const sakradi = Math.hypot(b[0] - a[0], b[2] - a[2]) > 8;
      pozaQoy(m.obj, o(a), q(a), sakradi ? o(a) : o(b), sakradi ? q(a) : q(b), k);
      const v = B.set(a[3], a[4], a[5], a[6]);
      m.yaw = Math.atan2(2 * (v.w * v.y + v.x * v.z), 1 - 2 * (v.x * v.x + v.y * v.y));
      m.i = a[7];
      const tez = sakradi ? 0 : Math.hypot(b[0] - a[0], b[2] - a[2]) * 30;
      mashinaJonli(m.obj, { rul: a[9], yurish: tez * dt, tormoz: false });
      m.olov.yangila(dt, a[8]);
    });
    return;
  }
  const k = P.holat === 'menyu' ? 1 : yigma / QADAM;
  for (const m of P.mashinalar) {
    const e = m.eski ?? m.hozir, uzoq = Math.hypot(e.p.x - m.hozir.p.x, e.p.z - m.hozir.p.z) > 4 ? m.hozir : e;
    pozaQoy(m.obj, uzoq.p, uzoq.q, m.hozir.p, m.hozir.q, k);
    mashinaJonli(m.obj, { rul: m.kir.burilish, osma: m.osma, yurish: m.old * dt * sekin, tormoz: P.holat !== 'menyu' && (m.kir.gaz < 0 || m.kir.tormoz) });
    m.olov.yangila(dt * sekin, m.nitroda && P.holat !== 'menyu');
  }
}

const olcham = new THREE.Vector2();
let tezEffekt = 0, chaqnash = 0, hudSanoq = 0;
function chiz(dt, zarb) {
  const kino = ['menyu', 'kirish', 'marra', 'natija'].includes(P.holat) || (P.holat === 'pauza' && P.oldingiHolat === 'kirish');
  const kor = kino ? [P.holat === 'marra' || P.holat === 'natija' ? yulduz() : P.odamlar[0]] : P.odamlar, n = kor.length;
  render.getSize(olcham);
  const hudVaqti = sifat < 2 || ++hudSanoq % 2 === 0;  // past sifatda yozuvlar har ikkinchi kadrda yangilanadi
  if (hudVaqti) hudTozala();
  kor.forEach((m, i) => {
    const x = Math.round(olcham.x * i / n), eni = Math.round(olcham.x * (i + 1) / n) - x;
    kamera.aspect = eni / olcham.y;
    // Menyu va natijada oyna chapda turadi, shuning uchun manzarani o'ngga suramiz
    if ((P.holat === 'menyu' || P.holat === 'natija') && innerWidth > 900) kamera.setViewOffset(eni, olcham.y, -eni * .17, 0, eni, olcham.y); else kamera.clearViewOffset();
    if (P.holat === 'menyu') menyuKadri(m, dt, zarb);
    else if (P.holat === 'marra') marraKadri(m, P.kino);
    else if (P.holat === 'natija') takrorKadri(m, takrorVaqti, zarb);
    else if (kino) kirishKadri(m, P.kino);
    else poygaKamerasi(m, m.odam, dt, P.ichkarida);
    kamera.updateMatrixWorld();
    m.obj.visible = !(P.ichkarida && !kino);
    const p = m.obj.position, uzoq = P.holat === 'kirish' && P.kino < 2.1;
    soyaniSur(uzoq ? trassa.n[0].x : p.x - Math.sin(m.yaw) * 30 * (kino ? 0 : 1), p.y, uzoq ? trassa.n[0].z : p.z - Math.cos(m.yaw) * 30 * (kino ? 0 : 1));
    qorYogdir(dt / n, trassa.tur === 'qor');
    kadrgaChiz(sahna, kamera, x, eni, P.uslub);
    m.obj.visible = true;
    if (hudVaqti) hudChiz(P, m, hudOlcham.w * i / n, hudOlcham.w / n);
  });
  tezEffekt += ((n === 1 && !kino && kor[0].nitroda ? 1 : 0) - tezEffekt) * Math.min(1, dt * 6);
  chaqnash = Math.max(0, chaqnash - dt * 3);
  const hoshiya = P.holat === 'kirish' || P.holat === 'marra' ? 1 : 0;
  if (togridan(P.uslub) && hudVaqti) hudKino(hoshiya, chaqnash);
  ekranga({ uslub: P.uslub, parda: hoshiya, tez: tezEffekt, chaqnash }, dt);
}

// ── Asosiy sikl ──
function qadam() {                                   // QADAM soniyalik bitta qadam
  if (P.holat === 'poyga' || P.holat === 'marra') poygaQadami();
  else if (P.holat === 'sanoq' || P.holat === 'kirish') turib();
}
function vaqtniYurit(dt) {                           // haqiqiy vaqt bo'yicha o'zgaradigan holatlar
  if (P.holat === 'kirish') { P.kino += dt; if (P.kino >= KIRISH) { chaqnash = .35; sanoqBoshla(); } } else if (P.holat === 'sanoq') {
    const eski = Math.ceil(P.sanoq);
    P.sanoq -= dt;
    if (P.sanoq <= 0) { P.holat = 'poyga'; for (const m of P.mashinalar) m.kir.tormoz = false; OVOZ.start(); ayt('START!'); } else if (Math.ceil(P.sanoq) < eski) OVOZ.sanoq();
  } else if (P.holat === 'marra') {
    if (P.kino === 0) chaqnash = .8;
    if ((P.kino += dt) >= MARRA) natijaOyna();
  }
  for (const m of P.odamlar) m.odam.xabarVaqti -= dt;
}
let ogir = 0, kadrlar = 0, yarim = false, navbatdagi = 0;              // yarim: 60 ga ulgurmasa, bir tekis 30 kadr
function sifatniKuzat(dt) {                          // sekin kompyuterda sifatni o'zi pasaytiradi
  if (dt > .2 || document.hidden) return;
  kadrlar++; ogir += dt;
  if (ogir < 2.5) return;
  if (sifat === 2 && !yarim && ogir / kadrlar > 1 / 48) yarim = true;
  if (!P.sifat && ogir / kadrlar > 1 / 32 && sifat < 2) { sifatQoy(sifat + 1); xotira.avto = sifat; saqla(); }
  kadrlar = ogir = 0;
}
function sifatniTop() {                              // AVTO: yuqoridan boshlab sinab ko'radi va ulguradiganini tanlaydi
  if (xotira.avto >= 0) { sifatQoy(xotira.avto); return; }                 // avval aniqlangan
  const gl = render.getContext(), p = new Uint8Array(4), bir = () => { const t = performance.now(); chiz(0, { yangiTakt: false }); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); return performance.now() - t; };
  for (let d = 0; d < 3; d++) {
    sifatQoy(d);
    if (d === 2) break;
    bir(); bir();                                    // birinchi kadrlar shader yig'ilishi tufayli sekin
    if (Math.min(bir(), bir()) < 15) break;
  }
  xotira.avto = sifat; saqla();
}
function kadr(dt) {
  const zarb = zarbniOl(), toxta = P.holat === 'pauza', d = toxta ? 0 : dt, sekin = P.holat === 'marra' ? .16 + .84 * Math.max(0, 1 - P.kino / .25) : 1;
  if (!toxta) {
    vaqtniYurit(dt);
    yigma += dt * sekin;
    while (yigma >= QADAM) { yigma -= QADAM; qadam(); }
  }
  mashinalarniKorsat(d, sekin);
  buyumlarniChiz();
  effektlarniYangila(d * sekin, olcham.y, d);
  motorOvozi(P.odamlar, ['poyga', 'sanoq', 'marra'].includes(P.holat));
  musiqaKuchi(toxta ? .25 : P.holat === 'poyga' ? .55 : 1);
  chiz(d, zarb);
  if (P.holat === 'natija') grafikChiz($('grafik'), grafikChiziqlari(), dt);
}

// Brauzer konsolida (F12) tajriba qilish uchun: poyga.P.odamlar[0].nitro = 100
window.poyga = { P, SOZLAMA, qadam, kadr, raqibBoshqar, trassaniOl: () => trassa, buyumlar: () => buyumlar, tugadi, render, kamera, sifatQoy, sifat: () => sifat, yarimmi: () => yarim, yozuv: () => yozuv, qotir: false };

try {
  await Promise.all([fizikaTayyor(), modellarniYukla(), effektlarniYukla(), musiqaniYukla()]);
  sifatQoy(2);
  boshMenyu();
  sifatTanla();
  isit(() => chiz(0, { yangiTakt: false }));
  let oldingi = performance.now();
  render.setAnimationLoop(hozir => {
    if (yarim && hozir - navbatdagi < 28) return;    // notekis 60/30 o'rniga barqaror 30: ko'zga silliqroq
    navbatdagi = hozir;
    const xom = Math.max(0, (hozir - oldingi) / 1000);
    oldingi = hozir;
    sifatniKuzat(xom);
    if (!window.poyga.qotir) kadr(Math.min(.05, xom));
  });
} catch (xato) {
  console.error(xato);
  $('matn').textContent = `O'yin ochilmadi: ${xato.message}\nSahifani main.py orqali ochganingizni tekshiring va F5 bosing.`;
}
