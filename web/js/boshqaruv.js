// ───────────── BOSHQARUV: klaviatura va telefon tugmalari ─────────────
import { chek } from './sahna.js';

// Har tugma: [o'yinchi raqami, amal]
const BIRINCHI = { KeyW: 'gaz', KeyS: 'orqa', KeyA: 'chap', KeyD: 'ong', Space: 'tormoz', ShiftLeft: 'nitro', KeyR: 'qaytar' };
const IKKINCHI = { ArrowUp: 'gaz', ArrowDown: 'orqa', ArrowLeft: 'chap', ArrowRight: 'ong', KeyJ: 'tormoz', KeyK: 'nitro', KeyL: 'qaytar' };
const UMUMIY = { KeyV: 'kamera', KeyM: 'ovoz', KeyN: 'uslub', KeyP: 'pauza', Escape: 'pauza' };

const yangi = () => ({ bosilgan: {}, burilish: 0 });
const kirish = [yangi(), yangi()], birMarta = {};
let faol = () => false, ikkiKishi = () => false;
export const sensor = matchMedia('(pointer: coarse)').matches;
if (sensor) document.body.classList.add('sensor');

export function boshqaruvniUla(royxat, poygadami, ikkitami) { Object.assign(birMarta, royxat); faol = poygadami; ikkiKishi = ikkitami; }
function amal(kim, nom, holat) {
  if (birMarta[nom]) { if (holat) birMarta[nom](kim); } else kirish[kim].bosilgan[nom] = holat;
}
function top(kod) {
  if (UMUMIY[kod]) return [0, UMUMIY[kod]];
  if (BIRINCHI[kod]) return [0, BIRINCHI[kod]];
  if (IKKINCHI[kod]) return [ikkiKishi() ? 1 : 0, IKKINCHI[kod]];      // bir kishi o'ynasa, strelkalar ham uniki
  return kod === 'ShiftRight' && !ikkiKishi() ? [0, 'nitro'] : null;
}
addEventListener('keydown', e => {
  if (['Space', 'Enter'].includes(e.code) && !e.repeat && birMarta.otkaz?.()) { e.preventDefault(); return; }     // kirish kadrlarini o'tkazib yuborish
  const t = top(e.code);
  if (!t || e.ctrlKey || e.altKey || e.metaKey) return;
  if (faol()) e.preventDefault();
  if (!e.repeat) amal(...t, true);
});
addEventListener('keyup', e => { const t = top(e.code); if (t) amal(...t, false); });
export function qoyVor() { for (const k of kirish) { k.bosilgan = {}; k.burilish = 0; } }
addEventListener('blur', () => { qoyVor(); if (faol()) birMarta.pauza(); });
addEventListener('pointerdown', () => birMarta.otkaz?.());
addEventListener('contextmenu', e => e.preventDefault());
document.querySelectorAll('.sensorli button').forEach(b => {
  b.onpointerdown = () => amal(0, b.dataset.t, true);
  b.onpointerup = b.onpointercancel = b.onpointerleave = () => amal(0, b.dataset.t, false);
});

export function odamBoshqar(kim, kir, dt) {
  const k = kirish[kim], b = k.bosilgan, maqsad = (b.ong ? 1 : 0) - (b.chap ? 1 : 0);
  k.burilish += chek(maqsad - k.burilish, -dt * 6, dt * 6);            // rul silliq buriladi
  kir.burilish = k.burilish;
  kir.gaz = b.orqa ? -1 : b.gaz || sensor ? 1 : 0;                     // telefonda gaz o'zi bosiladi
  kir.tormoz = !!b.tormoz;
  kir.nitro = !!b.nitro;
}
