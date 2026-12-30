// ───────────── OVOZLAR ─────────────
// Motor va effektlarni brauzerning o'zi yaratadi. Musiqa: asboblar/musiqa_yasa.py,
// zarblari librosa bilan topilgan (web/musiqa/poyga.json).
import { SOZLAMA } from './sozlama.js';

let ctx = null, umumiy, motorlar, shovqin, yoqilgan = true;

export function ovozniYoq() {                       // brauzer ovozga faqat tugma bosilgandan keyin ruxsat beradi
  if (ctx) { ctx.resume(); return; }
  if (!window.AudioContext) return;
  ctx = new AudioContext();
  umumiy = ctx.createGain();
  umumiy.gain.value = yoqilgan ? .5 : 0;
  umumiy.connect(ctx.destination);
  shovqin = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = shovqin.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  motorlar = [motorYasa(-.6), motorYasa(.6)];
  musiqaniUla();
}
function motorYasa(tomon) {                         // tomon: −1 chap quloq, 1 o'ng quloq
  const chiqish = ctx.createStereoPanner();
  chiqish.connect(umumiy);
  const filtr = ctx.createBiquadFilter(); filtr.frequency.value = 520;
  const kuchi = ctx.createGain(); kuchi.gain.value = 0;
  const a = ctx.createOscillator(); a.type = 'sawtooth';
  const b = ctx.createOscillator(); b.type = 'square';
  a.connect(filtr); b.connect(filtr); filtr.connect(kuchi).connect(chiqish);
  a.start(); b.start();

  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();   // g'ildirak chiyillashi
  s.buffer = shovqin; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 6;
  const sirpanish = ctx.createGain(); sirpanish.gain.value = 0;
  s.connect(f).connect(sirpanish).connect(chiqish); s.start();
  return { a, b, kuchi, sirpanish, chiqish, tomon };
}
export function ovozAlmashtir() {
  yoqilgan = !yoqilgan;
  if (ctx) umumiy.gain.value = yoqilgan ? .5 : 0;
  return yoqilgan;
}
export function motorOvozi(odamlar, ishlayapti) {
  if (!ctx) return;
  const t = ctx.currentTime, uzatma = 15;
  motorlar.forEach((q, i) => {
    const m = odamlar[i], yoniq = ishlayapti && !!m, v = Math.abs(m?.old ?? 0);
    const aylanish = v < uzatma ? v / uzatma : .45 + .55 * ((v % uzatma) / uzatma);
    const hz = 45 + aylanish * 85 + v * .5;         // uzatma almashganda ovoz pasayib yana ko'tariladi
    q.a.frequency.setTargetAtTime(hz, t, .05); q.b.frequency.setTargetAtTime(hz / 2, t, .05);
    q.kuchi.gain.setTargetAtTime(yoniq ? .12 : 0, t, .1);
    q.sirpanish.gain.setTargetAtTime(yoniq && m.sirpanmoqda ? .5 : 0, t, .06);
    q.chiqish.pan.value = odamlar.length > 1 ? q.tomon : 0;
  });
}
function pasay(kuch, davom) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(kuch, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + davom);
  g.connect(umumiy);
  return g;
}
function ton(dan, ga, davom, kuch, tur = 'square') {
  if (!ctx) return;
  const o = ctx.createOscillator();
  o.type = tur;
  o.frequency.setValueAtTime(dan, ctx.currentTime);
  o.frequency.exponentialRampToValueAtTime(ga, ctx.currentTime + davom);
  o.connect(pasay(kuch, davom));
  o.start(); o.stop(ctx.currentTime + davom);
}
function shovqinli(davom, hz, kuch) {
  if (!ctx) return;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = shovqin; f.type = 'lowpass'; f.frequency.value = hz;
  s.connect(f).connect(pasay(kuch, davom));
  s.start(); s.stop(ctx.currentTime + davom);
}
export const OVOZ = {
  sanoq: () => ton(440, 440, .25, .3),
  start: () => ton(880, 880, .6, .3),
  olindi: () => ton(500, 1300, .2, .25),
  aylana: () => ton(700, 1050, .3, .25),
  zarba: () => { ton(140, 45, .2, .5, 'sawtooth'); shovqinli(.18, 900, .5); },
  portlash: () => { ton(90, 28, .7, .9, 'sine'); shovqinli(.9, 420, 1.3); },
  tushdi: () => ton(80, 40, .16, .5, 'sine'),
};

// ───────────── MUSIQA VA ZARBLAR ─────────────
let xom = null, tahlil = null, musiqa = null, boshi = 0, balandlik = 1;
export async function musiqaniYukla() {
  tahlil = await (await fetch('musiqa/poyga.json')).json();
  fetch('musiqa/poyga.ogg').then(j => j.ok ? j.arrayBuffer() : null).then(b => { xom = b; if (ctx) musiqaniUla(); }).catch(() => { /* musiqasiz ham o'ynasa bo'ladi */ });
}
async function musiqaniUla() {
  if (!xom || musiqa) return;
  const b = xom; xom = null;
  let ovoz;
  try { ovoz = await ctx.decodeAudioData(b); } catch { return; }      // brauzer .ogg ni bilmasa, musiqasiz davom etamiz
  const s = ctx.createBufferSource();
  s.buffer = ovoz; s.loop = true;
  musiqa = ctx.createGain(); musiqa.gain.value = SOZLAMA.musiqa * balandlik;
  s.connect(musiqa).connect(umumiy);
  boshi = ctx.currentTime; s.start();
}
export function musiqaKuchi(k) {                    // poygada pastroq, menyu va takrorda balandroq
  if (k === balandlik) return;
  balandlik = k;
  musiqa?.gain.setTargetAtTime(SOZLAMA.musiqa * k, ctx.currentTime, .4);
}
// Hozir qaysi zarb: { raqam, yangi, yangiTakt, quvvat }. Musiqa boshlanmagan bo'lsa, oddiy soat bilan hisoblaydi.
let oxirgi = -1;
export function zarbniOl() {
  const { zarblar, davomiylik, taktBoshi, quvvat } = tahlil, soat = musiqa ? ctx.currentTime - boshi : performance.now() / 1000;
  const davr = Math.floor(soat / davomiylik), t = soat - davr * davomiylik;
  let i = zarblar.length - 1;
  while (i >= 0 && zarblar[i] > t) i--;
  const raqam = davr * zarblar.length + i, yangi = raqam !== oxirgi;
  oxirgi = raqam;
  return { raqam, yangi, yangiTakt: yangi && i >= 0 && (i - taktBoshi) % 4 === 0, quvvat: quvvat[Math.max(0, i)] ?? .5 };
}
