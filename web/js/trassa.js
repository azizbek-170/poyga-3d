// ───────────── TRASSA: yo'l, to'siq, yer va manzara ─────────────
import * as THREE from 'three';
import { SOZLAMA } from './sozlama.js';
import { sahna, osmonniSozla, chek, asliMaterial } from './sahna.js';
import { nuqtalarYasa, tezliklarniHisobla } from './yol.js';
import { kesimY, buyumlar } from './fizika.js';
import { narsaShakli } from './modellar.js';

const { yolEni: YOL, chegara: CHEGARA } = SOZLAMA;
const TEKIS = CHEGARA + 14;                          // yo'l atrofidagi tekis joy
export let trassa = null;                            // hozirgi trassa

const silliq = t => { t = chek(t, 0, 1); return t * t * (3 - 2 * t); };
const shovqin = (x, z) => .5 + .25 * Math.sin(x * .017 + z * .009) + .25 * Math.sin(z * .021 - x * .012);

// ── Rasmlar: hammasi kod bilan chiziladi ──
function rasm(w, h, chiz, takror = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  chiz(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (takror) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const donador = (kuch, dog) => rasm(256, 256, (x, w, h) => {      // asfalt va tuproq donalari
  const d = x.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { const v = 255 - Math.random() ** 2 * kuch - (Math.sin(i % w / w * 6.283) * Math.sin((i / w | 0) / h * 6.283) + 1) * dog; d.data.set([v, v, v, 255], i * 4); }
  x.putImageData(d, 0, 0);
});
const asfalt = donador(110, 9), tuproq = donador(80, 16);
function devorRasmi(qavat) {                         // [rang, yorug' derazalar]
  const chiroq = Array.from({ length: 8 * qavat }, () => Math.random() < .3);
  const chiz = fon => (x, w, h) => {
    x.fillStyle = fon ? '#d4cec6' : '#000'; x.fillRect(0, 0, w, h);
    const a = w / 8, b = h / qavat;
    chiroq.forEach((yoniq, i) => {
      const X = i % 8 * a, Y = (i >> 3) * b;
      if (fon) { x.fillStyle = '#b8b0a8'; x.fillRect(X, Y + b * .82, a, b * .08); x.fillStyle = yoniq ? '#ffdf9a' : '#3a4660'; } else x.fillStyle = yoniq ? '#ffc870' : '#000';
      x.fillRect(X + a * .16, Y + b * .16, a * .68, b * .56);
      if (fon) { x.fillStyle = '#e8e4dc'; x.fillRect(X + a * .47, Y + b * .16, a * .06, b * .56); }
    });
  };
  return new THREE.MeshStandardMaterial({ map: rasm(256, 512, chiz(true), false), emissiveMap: rasm(256, 512, chiz(false), false), emissive: '#ffffff', emissiveIntensity: .9, roughness: .75 });
}

function yolMesh(n, t, ds) {
  const N = n.length, QISM = 12, qismlar = Array.from({ length: QISM }, () => ({ joy: [], rang: [], uv: [] })), r = new THREE.Color();   // yo'l 12 bo'lak: faqat ko'ringani chiziladi
  // Yo'l bo'ylab lenta: (chet1, balandlik1) dan (chet2, balandlik2) gacha
  const lenta = (o1, h1, o2, h2, rangi) => {
    for (let i = 0; i < N; i++) {
      const a = n[i], b = n[(i + 1) % N], { joy, rang, uv } = qismlar[Math.floor(i * QISM / N)];
      const q = (s, o, h) => [s.x + s.ox * o, s.y + h, s.z + s.oz * o];
      const A = q(a, o1, h1), B = q(a, o2, h2), C = q(b, o1, h1), D = q(b, o2, h2), u1 = (o1 + h1) / 5, u2 = (o2 + h2) / 5, v1 = i * ds / 5, v2 = (i + 1) * ds / 5;
      joy.push(...A, ...B, ...C, ...B, ...D, ...C);
      uv.push(u1, v1, u2, v1, u1, v2, u2, v1, u2, v2, u1, v2);
      r.set(rangi(i));
      for (let k = 0; k < 6; k++) rang.push(r.r, r.g, r.b);
    }
  };
  const yol = () => t.yol, oq = '#e8e6dc';
  for (let k = 0; k < 10; k++) {                     // start chizig'i katak-katak
    const eni = (YOL - .5) * 2 / 10, x = -YOL + .5 + k * eni;
    lenta(x, 0, x + eni, 0, i => i < 2 ? ((k + i) % 2 ? '#ffffff' : '#101014') : yol());
  }
  for (const s of [-1, 1]) {
    const L = (a, ha, b, hb, f) => s > 0 ? lenta(a, ha, b, hb, f) : lenta(-b, hb, -a, ha, f);
    L(YOL - .5, 0, YOL - .25, 0, () => oq);          // chet chizig'i
    L(YOL - .25, 0, YOL, 0, yol);
    L(YOL, 0, YOL + 1.2, .12, i => t.chet[(i >> 1) % 2]);                                 // rangli chet
    L(YOL + 1.2, .12, YOL + 3, -.5, () => t.yer[1]);
    L(YOL + 3, -.5, CHEGARA + 1.2, -.5, i => t.yer[(i >> 3) % 2]);
    const T = CHEGARA + 1.2;                         // devor: ichki tomoni, tepasi, orqasi
    L(T, -.5, T + .02, .55, i => t.chet[(i >> 2) % 2]); L(T, .55, T + .02, 1.1, () => '#d5d5da');
    L(T, 1.1, T + .5, 1.1, () => '#e4e4e8'); L(T + .5, 1.1, T + .52, -1.4, () => '#a8a8b0');
  }
  const m = new THREE.Group(), material = new THREE.MeshStandardMaterial({ vertexColors: true, map: asfalt, roughness: t.tur === 'qor' ? .55 : .85, side: THREE.DoubleSide });
  for (const { joy, rang, uv } of qismlar) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(joy, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(rang, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const q = new THREE.Mesh(g, material);
    q.receiveShadow = true; q.userData.nurli = true; m.add(q);
  }
  const ch = [];                                     // o'rtadagi uzuq chiziq: yo'ldan sal tepada
  for (let i = 4; i < N; i += 4) for (const k of [0, 1]) {
    const a = n[(i + k) % N], b = n[(i + k + 1) % N], q = (s, o) => [s.x + s.ox * o, s.y + .015, s.z + s.oz * o];
    ch.push(...q(a, -.13), ...q(a, .13), ...q(b, -.13), ...q(a, .13), ...q(b, .13), ...q(b, -.13));
  }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.Float32BufferAttribute(ch, 3)); cg.computeVertexNormals();
  const c = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: oq, roughness: .8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  c.receiveShadow = true; m.add(c);
  return m;
}

function engYaqin(n, x, z) {
  let eng = Infinity, i = 0;
  for (let k = 0; k < n.length; k++) { const dx = n[k].x - x, dz = n[k].z - z, d = dx * dx + dz * dz; if (d < eng) { eng = d; i = k; } }
  return { i, d: Math.sqrt(eng) };
}
function yerBalandligi(n, t, x, z) {
  const { i, d } = engYaqin(n, x, z), s = silliq((d - TEKIS) / 130), asos = n[i].y - (d < CHEGARA + 9 ? 1.5 : .7);
  return { d, y: asos + (t.tog * shovqin(x, z) + (t.tog > 50 ? 9 * Math.sin(x * .06) * Math.sin(z * .053) : 0) - asos) * s };
}

function yerMesh(n, t, markaz) {
  const KATAK = 9, BOLAK = 192, g = new THREE.PlaneGeometry(KATAK * BOLAK, KATAK * BOLAK, BOLAK, BOLAK).rotateX(-Math.PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv, rang = new Float32Array(p.count * 3), r = t.yer.map(x => new THREE.Color(x)), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + markaz.x, z = p.getZ(i) + markaz.z;
    p.setXYZ(i, x, yerBalandligi(n, t, x, z).y, z);
    uv.setXY(i, x / 14, z / 14);
  }
  g.computeVertexNormals();
  const tosh = new THREE.Color(t.tur === 'qor' ? '#6d7480' : t.tur === 'chol' ? '#a8683c' : '#7a7466');
  for (let i = 0; i < p.count; i++) {                // tik joylar tosh rangida
    const x = p.getX(i), z = p.getZ(i), a = .5 + .5 * Math.sin(x * .05 + Math.sin(z * .04) * 2) * Math.cos(z * .047);
    c.copy(r[0]).lerp(r[1], a).lerp(tosh, silliq((.93 - g.attributes.normal.getY(i)) * 7));
    rang.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(rang, 3));
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, map: tuproq, roughness: .95 }), yer = new THREE.Group(), QISM = 16;
  for (let a = 0; a < BOLAK; a += QISM) for (let b = 0; b < BOLAK; b += QISM) {              // yerni bo'laklaymiz: faqat ko'ringani chiziladi
    const ix = [], quti = new THREE.Box3(), v = new THREE.Vector3(), E = BOLAK + 1;
    for (let i = a; i < a + QISM; i++) for (let j = b; j < b + QISM; j++) {
      const q = i * E + j;
      ix.push(q, q + E, q + 1, q + E, q + E + 1, q + 1);
      quti.expandByPoint(v.fromBufferAttribute(p, q)).expandByPoint(v.fromBufferAttribute(p, q + E + 1));
    }
    const bo = new THREE.BufferGeometry();
    for (const nom of ['position', 'normal', 'uv', 'color']) bo.setAttribute(nom, g.attributes[nom]);
    bo.setIndex(ix); bo.boundingSphere = quti.getBoundingSphere(new THREE.Sphere());
    const o = quti.getCenter(new THREE.Vector3());
    if (engYaqin(n, o.x, o.z).d > 150) {             // yo'ldan uzoq yer: past sifatda 4 barobar kam uchburchak
      const q = [];
      for (let i = a; i < a + QISM; i += 2) for (let j = b; j < b + QISM; j += 2) { const s = i * E + j; q.push(s, s + 2 * E, s + 2, s + 2 * E, s + 2 * E + 2, s + 2); }
      bo.userData.siyrak = q;
    }
    const m = new THREE.Mesh(bo, material);
    m.receiveShadow = true; m.userData.nurli = true; yer.add(m);
  }
  return yer;
}

const narsaMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
narsaMat.userData.umumiy = true;

// Yo'l chetidagi narsalar. Har tur bitta InstancedMesh, shuning uchun tez chiziladi.
function manzara(guruh, n, t, markaz) {
  let urug = 7;                                      // bir xil tasodif: trassa har safar bir xil ko'rinadi
  const tas = (a, b) => { urug = (urug * 16807) % 2147483647; return a + urug / 2147483647 * (b - a); };
  const joylar = (soni, yaqin, uzoq) => {
    const j = [];
    for (let k = 0; k < soni * 30 && j.length < soni; k++) {
      const x = markaz.x + tas(-620, 620), z = markaz.z + tas(-620, 620), { d, y } = yerBalandligi(n, t, x, z);
      if (d > yaqin && d < uzoq) j.push({ x, y, z });
    }
    return j;
  };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), tepa = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  const ek = (geo, material, joy, fn, nurli = false) => {           // fn: {s: o'lcham, dy: balandlik, rang}
    if (!joy.length) return;
    const kataklar = {};                             // 240 metrlik kataklarga bo'lamiz: kamera ko'rmagani chizilmaydi
    joy.forEach((p, i) => { (kataklar[`${Math.floor(p.x / 240)},${Math.floor(p.z / 240)}`] ??= []).push([p, i]); });
    for (const katak of Object.values(kataklar)) {
    const im = new THREE.InstancedMesh(geo, material, katak.length);
    im.castShadow = im.receiveShadow = true; im.userData.nurli = nurli;
    katak.forEach(([p, tartib], i) => {
      const { s, dy, rang } = fn(p, tartib);
      q.setFromAxisAngle(tepa, p.bur ?? 0);
      im.setMatrixAt(i, m.compose(new THREE.Vector3(p.x, p.y + dy, p.z), q, new THREE.Vector3(...s)));
      im.setColorAt(i, c.set(rang));
    });
    guruh.add(im);
    }
  };
  const kub = new THREE.BoxGeometry(1, 1, 1), mat = (o = {}) => new THREE.MeshStandardMaterial({ roughness: .8, ...o });
  const osimlik = (nom, soni, yaqin, uzoq, kichik, katta, rang = '#ffffff') => ek(narsaShakli(nom), narsaMat, joylar(soni, yaqin, uzoq).map(p => ({ ...p, k: tas(kichik, katta), bur: tas(0, 6.28) })),
    p => ({ s: [p.k, p.k, p.k], dy: -.1, rang }));

  if (t.tur === 'shahar') {
    const uy = joylar(260, CHEGARA + 26, 240).map(p => ({ ...p, w: tas(16, 30), h: tas(14, 80), d: tas(16, 30) })), devorRang = ['#ffffff', '#ffd0b4', '#c4d6f0', '#ece0a8', '#dcb8c4'];
    for (const [a, b, qavat] of [[0, 30, 6], [30, 55, 13], [55, 99, 22]]) ek(kub, devorRasmi(qavat), uy.filter(p => p.h >= a && p.h < b), (p, i) => ({ s: [p.w, p.h, p.d], dy: p.h / 2 - 1, rang: devorRang[i % 5] }), true);
    ek(kub, mat(), uy.flatMap(p => [{ ...p, tom: true }, p]), p => p.tom ? { s: [p.w + 1, 1.5, p.d + 1], dy: p.h - .5, rang: '#4a4a55' } : { s: [p.w * .3, 4, p.d * .3], dy: p.h + 1, rang: '#77747c' }, true);
    osimlik('daraxt', 170, CHEGARA + 6, CHEGARA + 24, .85, 1.5);
    const ch = [];                                   // ko'cha chiroqlari
    for (let i = 6; i < n.length; i += 14) { const s = i % 28 < 14 ? 1 : -1, a = n[i], o = s * (CHEGARA + 2.6); ch.push({ x: a.x + a.ox * o, y: a.y, z: a.z + a.oz * o, bur: Math.atan2(-a.oz * s, a.ox * s), s, a }); }
    ek(kub, mat({ metalness: .6 }), ch, () => ({ s: [.22, 9, .22], dy: 4, rang: '#5a5c66' }));
    const bosh = ch.map(p => ({ ...p, x: p.x - p.a.ox * p.s * 1.6, z: p.z - p.a.oz * p.s * 1.6 }));
    ek(kub, mat({ metalness: .6 }), bosh, () => ({ s: [3.4, .16, .2], dy: 8.5, rang: '#5a5c66' }));
    ek(kub, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(3) }), bosh.map(p => ({ ...p, x: p.x - p.a.ox * p.s, z: p.z - p.a.oz * p.s })), () => ({ s: [1.1, .1, .45], dy: 8.38, rang: '#ffffff' }));
  } else if (t.tur === 'chol') {
    osimlik('kaktus', 190, CHEGARA + 5, 230, .7, 1.4);
    osimlik('qoya', 260, CHEGARA + 4, 260, .4, 2.4, '#ffb890');
    osimlik('qoya', 70, CHEGARA + 55, 420, 9, 26, '#ff9a6a');
  } else {
    osimlik('archa', 700, CHEGARA + 6, 300, .8, 1.9);
    osimlik('qoya', 120, CHEGARA + 6, 300, .6, 4, '#9ab0d0');
  }

  // Start darvozasi
  const s = n[0], bur = Math.atan2(-s.tx, -s.tz), chetga = o => ({ x: s.x + s.ox * o, y: s.y, z: s.z + s.oz * o, bur });
  ek(kub, mat({ metalness: .7, roughness: .4 }), [chetga(-YOL - 2.5), chetga(YOL + 2.5)], () => ({ s: [.9, 11, .9], dy: 5, rang: '#c8ccd8' }));
  ek(kub, mat(), Array.from({ length: 12 }, (_, i) => chetga((i - 5.5) * 2)), (_, i) => ({ s: [2, 1.2, 1], dy: 10.2, rang: i % 2 ? '#15151c' : '#ffffff' }));
  const yozuv = new THREE.Mesh(new THREE.PlaneGeometry(22, 2.2), new THREE.MeshStandardMaterial({ map: rasm(1024, 102, (x, w, h) => {
    x.fillStyle = '#c8241c'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = 'italic 900 80px "Segoe UI", Arial, sans-serif'; x.textAlign = 'center'; x.fillText(`POYGA  ·  ${t.nom}`, w / 2, 80);
  }, false), side: THREE.DoubleSide, roughness: .6 }));
  yozuv.position.set(s.x - s.tx * .55, s.y + 8.5, s.z - s.tz * .55); yozuv.rotation.y = bur; yozuv.castShadow = true;
  guruh.add(yozuv);
}

const nitroGeo = new THREE.CapsuleGeometry(.55, 1.1, 6, 16), nitroMat = new THREE.MeshPhysicalMaterial({ color: '#1f9fe8', metalness: .6, roughness: .2, clearcoat: 1, emissive: '#1a9cff', emissiveIntensity: 1.6 });
nitroGeo.userData.umumiy = nitroMat.userData.umumiy = true;
export function trassaYasa(t) {
  if (trassa) {
    sahna.remove(trassa.guruh);
    asliMaterial(trassa.guruh);
    trassa.guruh.traverse(o => {
      if (o.geometry && !o.geometry.userData.umumiy) { o.geometry.userData.nurli?.dispose(); o.geometry.dispose(); }
      const m = o.material;
      if (m && !m.userData.umumiy) { for (const x of [m.map, m.emissiveMap]) if (x && x !== asfalt && x !== tuproq) x.dispose(); m.userData.yengil?.dispose(); m.dispose(); }
      if (o.isInstancedMesh) o.dispose();
    });
  }
  const { n, ds } = nuqtalarYasa(t);
  tezliklarniHisobla(n, ds, t.sirpanish);
  const xs = n.map(q => q.x), zs = n.map(q => q.z), guruh = new THREE.Group();
  const markaz = { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 };
  guruh.add(yerMesh(n, t, markaz), yolMesh(n, t, ds));
  manzara(guruh, n, t, markaz);

  const nitrolar = [];                               // yo'ldagi ko'k nitro ballonlari
  for (let k = 1; k <= 8; k++) {
    const q = n[Math.floor(k / 8.5 * n.length)], o = [-5, 0, 5][k % 3];
    const obj = new THREE.Mesh(nitroGeo, nitroMat);
    obj.position.set(q.x + q.ox * o, q.y + 1.5, q.z + q.oz * o);
    obj.rotation.z = .35; obj.castShadow = true;
    guruh.add(obj);
    nitrolar.push({ obj, kut: 0 });
  }
  sahna.add(guruh);
  guruh.updateMatrixWorld(true);
  guruh.traverse(o => { if (!nitrolar.some(x => x.obj === o)) o.matrixAutoUpdate = false; });                 // qimirlamaydi: har kadrda qayta hisoblanmasin
  osmonniSozla(t);
  trassa = { ...t, n, ds, N: n.length, guruh, nitrolar, markaz };
  return trassa;
}

// ── Rapier buyumlarini chizish ──
let buyumMesh = {};
const bm = new THREE.Matrix4(), bq = new THREE.Quaternion(), bp = new THREE.Vector3(), bs = new THREE.Vector3(1, 1, 1), past = new THREE.Vector3();
export function buyumlarniYasa() {
  for (const m of Object.values(buyumMesh)) { sahna.remove(m); m.dispose(); }
  buyumMesh = {};
  for (const tur of ['konus', 'bochka', 'shinalar']) {
    const soni = buyumlar.filter(b => b.tur === tur).length;
    if (!soni) continue;
    const m = buyumMesh[tur] = new THREE.InstancedMesh(narsaShakli(tur), narsaMat, soni);
    m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
    sahna.add(m);
  }
  buyumlarniChiz(true);
}
export function buyumlarniChiz(hammasi = false) {
  const i = { konus: 0, bochka: 0, shinalar: 0 };
  for (const b of buyumlar) {
    const k = i[b.tur]++, uxlayapti = b.jism.isSleeping();
    if (!hammasi && uxlayapti && b.chizildi) continue;
    b.chizildi = uxlayapti;
    const p = b.jism.translation(), q = b.jism.rotation();
    bq.set(q.x, q.y, q.z, q.w);
    past.set(0, -b.h, 0).applyQuaternion(bq);
    buyumMesh[b.tur].setMatrixAt(k, bm.compose(bp.set(p.x + past.x, p.y + past.y, p.z + past.z), bq, bs.setScalar(b.portladi ? 0 : 1)));
    buyumMesh[b.tur].instanceMatrix.needsUpdate = true;
  }
}

// Mashina yo'lning qayerida: i — eng yaqin nuqta, o — o'rtadan necha metr chetda, y — balandlik
export function yoldaTop(eskiI, x, z) {
  const { n, N } = trassa;
  let eng = Infinity, i = eskiI;
  for (let k = -8; k <= 8; k++) {                    // faqat atrofini qidiramiz: yo'lni qisqartirib bo'lmaydi
    const j = (eskiI + k + N) % N, dx = n[j].x - x, dz = n[j].z - z, d = dx * dx + dz * dz;
    if (d < eng) { eng = d; i = j; }
  }
  const a = n[i], old = (x - a.x) * a.tx + (z - a.z) * a.tz, b = n[(i + (old > 0 ? 1 : -1) + N) % N], f = Math.min(1, Math.abs(old) / trassa.ds);
  const orta = k => a[k] + (b[k] - a[k]) * f;
  const ox = orta('ox'), oz = orta('oz'), o = (x - orta('x')) * ox + (z - orta('z')) * oz;
  return { i, o, ox, oz, tx: orta('tx'), tz: orta('tz'), y: orta('y') + kesimY(o), qiyalik: (n[(i + 1) % N].y - n[(i - 1 + N) % N].y) / (2 * trassa.ds) };
}
