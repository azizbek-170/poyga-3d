// ───────────── HUD: o'rin, aylana, tezlik, nitro, kichik xarita ─────────────
import { SOZLAMA } from './sozlama.js';
import { hud, hudOlcham } from './sahna.js';
import { sensor } from './boshqaruv.js';
import { trassa } from './trassa.js';

const c = hud.getContext('2d'), SHRIFT = '"Segoe UI", system-ui, sans-serif';
export const vaqtMatni = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;

function yoz(matn, x, y, o = 16, tekis = 'left', rang = '#ffffff') {
  c.font = `italic 800 ${o}px ${SHRIFT}`; c.textAlign = tekis;
  c.lineJoin = 'round'; c.lineWidth = Math.max(3, o / 9); c.strokeStyle = '#0b0c14b0'; c.strokeText(matn, x, y);
  c.fillStyle = rang; c.fillText(matn, x, y);
}

const xar = { kalit: '', c: document.createElement('canvas') };                 // yo'l chizig'i bir marta chiziladi
function xarita(P, x, y, o) {
  const kalit = `${trassa.nom} ${o} ${hudOlcham.k}`;
  if (xar.kalit !== kalit) {
    const n = trassa.n, xs = n.map(q => q.x), zs = n.map(q => q.z), x0 = Math.min(...xs), z0 = Math.min(...zs), k = o / Math.max(Math.max(...xs) - x0, Math.max(...zs) - z0);
    Object.assign(xar, { kalit, x0, z0, k });
    xar.c.width = xar.c.height = Math.ceil((o + 20) * hudOlcham.k);
    const g = xar.c.getContext('2d');
    g.scale(hudOlcham.k, hudOlcham.k); g.translate(10, 10);
    for (const [eni, rang] of [[8, '#1c1730'], [4, '#fff4d6']]) {
      g.lineWidth = eni; g.strokeStyle = rang; g.beginPath();
      for (let i = 0; i < n.length; i += 4) g.lineTo((n[i].x - x0) * k, (n[i].z - z0) * k);
      g.closePath(); g.stroke();
    }
    g.fillStyle = '#e23b2e'; g.fillRect((n[0].x - x0) * k - 5, (n[0].z - z0) * k - 1.5, 10, 3);
  }
  c.drawImage(xar.c, x - 10, y - 10, o + 20, o + 20);
  const X = q => x + (q.x - xar.x0) * xar.k, Y = q => y + (q.z - xar.z0) * xar.k;
  for (const m of [...P.mashinalar].reverse()) {
    const r = m.odam ? 6 : 4;
    c.beginPath(); c.arc(X(m), Y(m), r, 0, 7); c.fillStyle = m.rang; c.fill();
    c.lineWidth = 2; c.strokeStyle = m.odam ? '#ffffff' : '#1c1730'; c.stroke();
  }
}

export function hudTozala() { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, hud.width, hud.height); c.setTransform(hudOlcham.k, 0, 0, hudOlcham.k, 0, 0); }

const TUGMALAR = ['WASD — haydash · Bo\'shliq — drift\nShift — nitro · R — qaytish', 'Strelkalar — haydash · J — drift\nK — nitro · L — qaytish'];

// m — shu yarmida o'ynayotgan mashina, (x0, w) — ekranning qaysi qismi
export function hudChiz(P, m, x0, w) {
  if (P.holat !== 'sanoq' && P.holat !== 'poyga') return;
  const h = hudOlcham.h, tor = w < 700, telefon = sensor && tor, ikki = P.odamlar.length > 1, o = m.odam;
  c.save();
  c.beginPath(); c.rect(x0, 0, w, h); c.clip();
  c.translate(x0, 0);

  yoz(`${m.orin}`, 16, 58, 56, 'left', m.orin === 1 ? '#ffd23e' : '#fff4d6');
  yoz(`/${P.mashinalar.length} O'RIN`, 54, 58, 18);
  yoz(`AYLANA ${Math.min(SOZLAMA.aylanalar, o.aylana)}/${SOZLAMA.aylanalar}`, 16, 86);
  yoz(vaqtMatni(m.tugadi || P.vaqt), 16, 108);
  if (P.rekord) yoz(`REKORD ${vaqtMatni(P.rekord)}`, 16, 130, 13, 'left', '#ffd23e');
  xarita(P, w - (tor ? 105 : 175), 20, tor ? 85 : 150);

  // Spidometr: tezlik yoyi va uning ichida nitro
  const R = tor ? 58 : 82, X = telefon ? w / 2 : w - R - 26, Y = telefon ? h - 200 : h - R - 18, kmh = Math.abs(m.old) * 3.6, A = Math.PI * .75, uz = Math.PI * 1.5;
  const yoy = (r, eni, ulush, rang) => { c.beginPath(); c.arc(X, Y, r, A, A + uz * Math.min(1, Math.max(0, ulush))); c.lineWidth = eni; c.strokeStyle = rang; c.stroke(); };
  c.beginPath(); c.arc(X, Y, R + 8, 0, 7); c.fillStyle = '#0b0c1488'; c.fill();
  c.lineCap = 'butt';
  yoy(R, 9, 1, '#ffffff28'); yoy(R, 9, kmh / 320, kmh > 230 ? '#ff5a3c' : '#ffffff');
  yoy(R - 13, 7, 1, '#3ad0ff30'); yoy(R - 13, 7, m.nitro / 100, m.nitroda ? '#ffffff' : '#3ad0ff');
  yoz(`${Math.round(kmh)}`, X, Y + R * .16, R * .56, 'center');
  yoz('km/soat', X, Y + R * .42, R * .19, 'center', '#c8d0e0');
  yoz('NITRO', X, Y + R * .8, R * .17, 'center', '#3ad0ff');
  if (ikki) yoz(`${o.raqam + 1}-O'YINCHI`, 16, h - 24, 16, 'left', m.rang);

  if (P.holat === 'sanoq') {
    yoz(`${Math.ceil(P.sanoq)}`, w / 2, h * .42, 110, 'center', '#ffd23e');
    if (ikki) TUGMALAR[o.raqam].split('\n').forEach((q, i) => yoz(q, w / 2, h * .52 + i * 24, tor ? 13 : 16, 'center'));
  } else if (m.tugadi) {
    yoz(`${m.orin}-O'RIN!`, w / 2, h * .3, tor ? 34 : 50, 'center', '#ffd23e');
    yoz(`Sherigingizni kutamiz: ${Math.ceil(P.kutish)}`, w / 2, h * .3 + 34, tor ? 14 : 18, 'center');
  } else if (m.yerda === 0 && P.holat === 'poyga' && o.xabarVaqti <= 0 && o.havoda > .45) yoz('SAKRASH!', w / 2, h * .28, tor ? 22 : 34, 'center', '#3ad0ff');
  else if (o.teskari > 1) yoz('ORQAGA KETYAPSIZ!', w / 2, h * .32, tor ? 22 : 34, 'center', '#ff5a45');
  else if (o.xabarVaqti > 0) yoz(o.xabar, w / 2, h * .28, tor ? 22 : 34, 'center', '#ffd23e');
  c.restore();
  if (x0 > 0) { c.fillStyle = '#1c1730'; c.fillRect(x0 - 3, 0, 6, h); }      // o'rtadagi chiziq
}

// ── Natija oynasidagi jonli grafik: tezligingiz trassa bo'ylab qanday o'zgargan ──
export function hudKino(hoshiya, chaqnash) {           // past sifatda kino hoshiyasi va chaqnash shu yerda chiziladi
  const { w, h } = hudOlcham;
  if (hoshiya) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h * .11); c.fillRect(0, h * .89, w, h * .11 + 1); }
  if (chaqnash > .01) { c.fillStyle = `rgba(255,255,255,${chaqnash})`; c.fillRect(0, 0, w, h); }
}
const RANGLAR = ['#ffffff60', '#ffd23e', '#4be08a', '#ff7ad0'];
let grafikVaqti = 0;
export const grafikBoshla = () => { grafikVaqti = 0; };
export function grafikChiz(kanvas, chiziqlar, dt) {  // chiziqlar: [{ nom, tez: [har nuqtadagi tezlik] }]
  grafikVaqti += dt;
  const g = kanvas.getContext('2d'), w = kanvas.width, h = kanvas.height, X0 = 46, Y0 = h - 24, W = w - X0 - 12, H = h - 58, N = trassa.N, k = Math.min(1, grafikVaqti / 2.6);
  g.clearRect(0, 0, w, h);
  g.font = `600 12px ${SHRIFT}`; g.textBaseline = 'middle';
  for (const v of [0, 100, 200, 300]) {
    const y = Y0 - v / 320 * H;
    g.fillStyle = '#ffffff22'; g.fillRect(X0, y, W, 1);
    g.fillStyle = '#c8d0e0'; g.textAlign = 'right'; g.fillText(v, X0 - 8, y);
  }
  g.textAlign = 'left'; g.fillText('km/soat', 4, 12);
  g.textAlign = 'right'; g.fillText(`trassa bo'ylab, ${(N * trassa.ds / 1000).toFixed(1)} km`, w - 12, h - 9);
  let yx = X0 + 58;
  chiziqlar.forEach((ch, c) => {
    g.strokeStyle = RANGLAR[c]; g.lineWidth = c ? 2.5 : 2; g.setLineDash(c ? [] : [5, 5]);
    g.beginPath();
    let bor = false, x = 0, y = 0;
    for (let i = 0; i <= k * (N - 1); i++) {
      if (ch.tez[i] === undefined) continue;
      x = X0 + i / N * W; y = Y0 - Math.min(320, ch.tez[i]) / 320 * H;
      if (bor) g.lineTo(x, y); else g.moveTo(x, y);
      bor = true;
    }
    g.stroke();
    if (c && bor) { g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fillStyle = RANGLAR[c]; g.fill(); }
    g.fillStyle = RANGLAR[c]; g.textAlign = 'left'; g.fillText(ch.nom, yx, 12); yx += g.measureText(ch.nom).width + 16;
  });
  g.setLineDash([]);
}
