// Trassalar shaklini Manim uchun JSON qilib chiqaradi:  node asboblar/trassa_malumot.mjs > trassalar.json
import { registerHooks } from 'node:module';
const three = new URL('../web/kutubxona/three.module.js', import.meta.url).href;
registerHooks({ resolve: (nom, k, keyin) => nom === 'three' ? { url: three, format: 'module', shortCircuit: true } : keyin(nom, k) });
const { TRASSALAR } = await import('../web/js/sozlama.js');
const { nuqtalarYasa, tezliklarniHisobla } = await import('../web/js/yol.js');
const { default: lugat } = await import('../web/js/tarjima.js');
console.log(JSON.stringify({ lugat, trassalar: TRASSALAR.map(t => {
  const { n, ds } = nuqtalarYasa(t);
  tezliklarniHisobla(n, ds, t.sirpanish);
  return { nom: t.nom, tur: t.tur, rang: t.chet[0], uzunlik: n.length * ds, nuqtalar: n.map(q => [q.x, q.y, q.z, Math.min(64, q.tezlik) * 3.6, q.egilish]) };
}) }));
