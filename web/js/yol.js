// ───────────── YO'L SHAKLI: trassa nuqtalari va xavfsiz tezlik (faqat hisob-kitob) ─────────────
import * as THREE from 'three';

const chek = (v, a, b) => Math.max(a, Math.min(b, v));

// Yo'l bo'ylab har ~4 metrda bitta nuqta: joyi, yo'nalishi, balandligi
export function nuqtalarYasa(t) {
  const egri = new THREE.CatmullRomCurve3(t.nuqtalar.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
  egri.arcLengthDivisions = 2000;
  const N = Math.round(egri.getLength() / 4), p = egri.getSpacedPoints(N).slice(0, N);
  const ds = egri.getLength() / N;
  p.forEach((q, i) => {
    const a = i / N * Math.PI * 2;                   // to'liq aylana, shuning uchun boshi va oxiri tutashadi
    q.y = t.tepalik * (1 - Math.cos(a) + .5 * Math.sin(a * 3));
  });
  return { ds, n: p.map((q, i) => {
    const a = p[(i - 1 + N) % N], b = p[(i + 1) % N], l = Math.hypot(b.x - a.x, b.z - a.z);
    const tx = (b.x - a.x) / l, tz = (b.z - a.z) / l;
    return { x: q.x, y: q.y, z: q.z, tx, tz, ox: -tz, oz: tx, egilish: 0, tezlik: 0 };   // (ox, oz) — o'ng tomon
  }) };
}

// Har nuqtada qancha tezlikda o'tish mumkin (raqiblar shunga qarab tormoz bosadi)
export function tezliklarniHisobla(n, ds, sirpanish) {
  const N = n.length;
  n.forEach((q, i) => {
    const a = n[(i - 3 + N) % N], b = n[(i + 3) % N];
    q.egilish = Math.asin(chek(a.tx * b.tz - a.tz * b.tx, -1, 1)) / (6 * ds);            // 1 / radius, musbat = o'ngga
    q.tezlik = Math.min(80, .95 * (.75 + .25 * sirpanish) / Math.max(Math.abs(q.egilish), 1e-4));
  });
  for (let k = 0; k < 2; k++) for (let i = N - 1; i >= 0; i--) {                          // burilishdan oldin sekinlash
    const keyin = n[(i + 1) % N].tezlik;
    n[i].tezlik = Math.min(n[i].tezlik, Math.sqrt(keyin * keyin + 2 * 16 * ds));
  }
}
