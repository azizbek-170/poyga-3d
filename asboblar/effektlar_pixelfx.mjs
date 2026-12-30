// pixelfx effektlarini o'yin uchun rasm varag'iga (sprite sheet) chiqaradi.
//   git clone https://github.com/patch-gg/pixelfx
//   node asboblar/effektlar_pixelfx.mjs <pixelfx papkasi>
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const ildiz = pathToFileURL(resolve(process.argv[2]) + '/').href, chiqish = new URL('../web/effektlar/', import.meta.url);
const { createFrame, clearFrame, createFx, composite, PAL } = await import(ildiz + 'src/core/index.js');

// kadr: [birinchi, oxirgi, qadam] — soniyasiga 30 kadr hisobida
const ROYXAT = [
  { nom: 'nitro', fayl: 'fire/fireball', kadr: [6, 35, 2], opts: { palette: PAL.ice } },
  { nom: 'olov', fayl: 'fire/fireball', kadr: [6, 35, 2] },
  { nom: 'uchqun', fayl: 'impacts/hit-spark', kadr: [0, 12, 1] },
  { nom: 'portlash', fayl: 'explosions/dirt-explosion', kadr: [1, 58, 3] },
  { nom: 'mushak', fayl: 'explosions/firework-burst', kadr: [12, 80, 3] },
];
const crcJ = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const x of b) c = crcJ[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
function png(w, h, rgba) {
  const q = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, y * w * 4, w * 4).copy(q, y * (w * 4 + 1) + 1);
  const bolak = (tur, d) => { const b = Buffer.concat([Buffer.from(tur), d]), u = Buffer.alloc(4), c = Buffer.alloc(4); u.writeUInt32BE(d.length); c.writeUInt32BE(crc(b)); return Buffer.concat([u, b, c]); };
  const bosh = Buffer.alloc(13); bosh.writeUInt32BE(w, 0); bosh.writeUInt32BE(h, 4); bosh[8] = 8; bosh[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bolak('IHDR', bosh), bolak('IDAT', deflateSync(q, { level: 9 })), bolak('IEND', Buffer.alloc(0))]);
}
const malumot = {};
for (const e of ROYXAT) {
  const mod = await import(`${ildiz}src/fx/${e.fayl}.js`), { w, h } = mod.meta.size ? { w: mod.meta.size[0] ?? mod.meta.size.w, h: mod.meta.size[1] ?? mod.meta.size.h } : mod.meta;
  const markaz = mod.meta.origin ?? mod.meta.pivot ?? [w / 2, h / 2], ox = markaz[0] ?? markaz.x, oy = markaz[1] ?? markaz.y;
  const fx = createFx(mod, { x: ox, y: oy, ...e.opts }), f = createFrame(w, h), kadrlar = [];
  for (let k = 0; k <= e.kadr[1]; k++) {
    if (k >= e.kadr[0] && (k - e.kadr[0]) % e.kadr[2] === 0) {
      clearFrame(f); fx.draw(f);
      const c = new Uint8ClampedArray(w * h * 4); composite(f, c, null); kadrlar.push(c);
    }
    fx.update(1 / 30);
  }
  const ustun = Math.ceil(Math.sqrt(kadrlar.length * h / w)), qator = Math.ceil(kadrlar.length / ustun), W = ustun * w, H = qator * h, hammasi = new Uint8ClampedArray(W * H * 4);
  kadrlar.forEach((c, i) => { for (let y = 0; y < h; y++) hammasi.set(c.subarray(y * w * 4, (y + 1) * w * 4), ((Math.floor(i / ustun) * h + y) * W + (i % ustun) * w) * 4); });
  const b = png(W, H, hammasi);
  writeFileSync(new URL(`${e.nom}.png`, chiqish), b);
  malumot[e.nom] = { w, h, ustun, qator, soni: kadrlar.length, tezlik: 30 / e.kadr[2], markaz: [ox / w, oy / h] };
  console.log(e.nom, `${W}x${H}`, kadrlar.length, 'kadr', b.length >> 10, 'KB');
}
writeFileSync(new URL('effektlar.json', chiqish), JSON.stringify(malumot, null, 1));
