// ───────────── MODELLAR: Blender'da yasalgan .glb fayllarni o'qiydi ─────────────
// Fayllarni qayta yasash: asboblar/modellar_blender.py
import * as THREE from 'three';
import { OLCHOV } from './sozlama.js';

const TUR = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, SON = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
async function glb(nom) {                            // → { obyekt nomi: [{ geo, mat }] }
  const javob = await fetch(`modellar/${nom}.glb`);
  if (!javob.ok) throw new Error(`modellar/${nom}.glb topilmadi`);
  const b = await javob.arrayBuffer(), d = new DataView(b), uz = d.getUint32(12, true);
  const j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, uz))), bosh = 28 + uz;
  const oqi = i => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], k = SON[a.type], T = TUR[a.componentType];
    const joy = bosh + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), qadam = v.byteStride ?? k * T.BYTES_PER_ELEMENT;
    const xom = b.slice(joy, joy + qadam * a.count);
    if (qadam === k * T.BYTES_PER_ELEMENT) return new THREE.BufferAttribute(new T(xom, 0, a.count * k), k, !!a.normalized);
    const c = new T(a.count * k), s = qadam / T.BYTES_PER_ELEMENT, x = new T(xom);
    for (let e = 0; e < a.count; e++) for (let m = 0; m < k; m++) c[e * k + m] = x[e * s + m];
    return new THREE.BufferAttribute(c, k, !!a.normalized);
  };
  return Object.fromEntries(j.nodes.filter(n => n.mesh !== undefined).map(n => [n.name, j.meshes[n.mesh].primitives.map(p => {
    const geo = new THREE.BufferGeometry(), at = p.attributes;
    geo.setAttribute('position', oqi(at.POSITION)); geo.setAttribute('normal', oqi(at.NORMAL));
    if (at.COLOR_0 !== undefined) geo.setAttribute('color', oqi(at.COLOR_0));
    if (p.indices !== undefined) geo.setIndex(oqi(p.indices));
    return { geo, mat: j.materials[p.material] };
  })]));
}

const model = {}, yengil = {}, narsa = {};
export async function modellarniYukla() {
  await Promise.all([
    ...Object.keys(OLCHOV).map(async t => { model[t] = await glb(t); }),
    ...Object.keys(OLCHOV).map(async t => { yengil[t] = await glb(`${t}_past`); }),
    ...['daraxt', 'archa', 'kaktus', 'qoya', 'konus', 'bochka', 'shinalar'].map(async t => {
      const [toliq, past] = (await Promise.all([glb(t), glb(`${t}_past`)])).map(m => birlashtir(Object.values(m).flat()));
      narsa[t] = toliq; toliq.userData.yengil = past;                        // past sifatda sahna.js shunisini qo'yadi
    }),
  ]);
}
// Bir narsaning hamma bo'lagini bitta shaklga yig'adi (rangi nuqtalarda): minglab daraxt bitta buyruqda chiziladi
function birlashtir(bolaklar) {
  const p = [], n = [], c = [];
  for (const { geo, mat } of bolaklar) {
    const g = geo.index ? geo.toNonIndexed() : geo, r = mat.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1], a = g.attributes;
    for (let i = 0; i < a.position.count; i++) {
      const ao = a.color ? .25 + .75 * a.color.getX(i) : 1;
      p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
      c.push(r[0] * ao, r[1] * ao, r[2] * ao);
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [nom, m] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(nom, new THREE.Float32BufferAttribute(m, 3));
  g.userData.umumiy = true;                          // trassa almashganda o'chirilmasin
  return g;
}
export const narsaShakli = nom => narsa[nom];

// Umumiy materiallar (faqat bo'yoq va stop chirog'i har mashinada alohida)
const M = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
const UMUMIY = {
  oyna: new THREE.MeshPhysicalMaterial({ vertexColors: true, color: '#10161d', roughness: .05, metalness: .2, clearcoat: 1, envMapIntensity: 1.5 }),
  qora: M({ color: '#17171b', roughness: .6 }), xrom: M({ color: '#d8dade', metalness: 1, roughness: .16 }),
  disk: M({ color: '#b9bcc4', metalness: 1, roughness: .28 }), shina: M({ color: '#17171a', roughness: .92 }),
  chiroq: M({ color: '#fff6dd', emissive: '#ffedc0', emissiveIntensity: 1.6, roughness: .2 }),
};

const dogGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), dogMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
  vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec2 u; void main(){ vec2 q = smoothstep(1., .55, abs(u)); gl_FragColor = vec4(0., 0., 0., q.x * q.y * .55); }',
});

// Past sifat: mashinaning hamma qismi bitta shakl, ranglari nuqtalarda. Shunda videokartaga kam buyruq ketadi.
const YENGIL_MAT = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: '#777777' });
function yigma(bolaklar, rang) {
  const p = [], n = [], c = [], ix = [], r = new THREE.Color();
  for (const { geo, mat } of bolaklar) {
    const a = geo.attributes, bosh = p.length / 3, nom = mat.name;
    r.set(rang);
    if (nom !== 'rang') r.copy((UMUMIY[nom] ?? UMUMIY.qora).color);
    if (nom === 'chiroq') r.multiplyScalar(2);
    for (let i = 0; i < a.position.count; i++) {
      const ao = a.color ? a.color.getX(i) : 1;
      p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
      c.push(r.r * ao, r.g * ao, r.b * ao);
    }
    for (let i = 0; i < geo.index.count; i++) ix.push(bosh + geo.index.getX(i));
  }
  const g = new THREE.BufferGeometry();
  for (const [nom, m] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(nom, new THREE.Float32BufferAttribute(m, 3));
  g.setIndex(ix);
  return g;
}

// Burni −Z tomonda, pasti y = 0
export function mashinaModeli(tur, rang) {
  const g = new THREE.Group(), o = OLCHOV[tur];
  const boyoq = new THREE.MeshPhysicalMaterial({ vertexColors: true, color: rang, metalness: .35, roughness: .32, clearcoat: 1, clearcoatRoughness: .06 });
  const stop = M({ color: '#a00808', emissive: '#ff1a10', emissiveIntensity: .4, roughness: .3 });
  const mat = nom => nom === 'rang' ? boyoq : nom === 'stop' ? stop : UMUMIY[nom] ?? UMUMIY.qora;
  const qosh = (ota, bolaklar) => bolaklar.forEach(b => { const m = new THREE.Mesh(b.geo, mat(b.mat.name)); m.castShadow = true; m.userData.korinish = 'toliq'; ota.add(m); });
  const stopmi = b => b.mat.name === 'stop', kuzovGeo = yigma(yengil[tur].kuzov.filter(b => !stopmi(b)), rang), gilGeo = yigma(yengil[tur].gildirak, rang);
  const yengilQosh = (ota, geo, material) => { const m = new THREE.Mesh(geo, material); m.userData.korinish = 'yengil'; m.visible = false; ota.add(m); };
  yengilQosh(g, kuzovGeo, YENGIL_MAT);
  for (const b of yengil[tur].kuzov.filter(stopmi)) yengilQosh(g, b.geo, stop);
  qosh(g, model[tur].kuzov);
  g.userData = { stop, gildiraklar: [], olchov: o };
  for (const z of o.oq) for (const s of [-1, 1]) {   // tartibi fizika.js dagi bilan bir xil
    const rul = new THREE.Group(), gil = new THREE.Group();
    rul.position.set(s * o.iz, o.gildirak, z);
    rul.rotation.y = s < 0 ? Math.PI : 0;            // diskning chiroyli tomoni tashqariga qarasin
    qosh(gil, model[tur].gildirak); yengilQosh(gil, gilGeo, YENGIL_MAT);
    rul.add(gil); g.add(rul);
    g.userData.gildiraklar.push({ rul, gil, s, oldingi: z < 0 });
  }
  const dog = new THREE.Mesh(dogGeo, dogMat);        // past sifatda soya o'rnini bosadi
  dog.scale.set(o.iz * 2 + 1.2, 1, o.oq[1] - o.oq[0] + 2.6); dog.position.y = .06; dog.userData.dog = true; dog.visible = false;
  g.add(dog);
  g.userData.tozala = () => { for (const m of [boyoq, stop]) { m.userData.yengil?.dispose(); m.dispose(); } kuzovGeo.dispose(); gilGeo.dispose(); };
  return g;
}
// G'ildirak aylanishi, burilishi, prujina va stop chirog'i
export function mashinaJonli(obj, { rul, osma, yurish, tormoz }) {
  const u = obj.userData;
  u.gildiraklar.forEach((g, i) => {
    if (osma) g.rul.position.y += (osma[i] - g.rul.position.y) * .5;
    g.rul.rotation.y = (g.s < 0 ? Math.PI : 0) - (g.oldingi ? rul * .42 : 0);
    g.gil.rotation.x -= g.s * yurish / u.olchov.gildirak;
  });
  u.stop.emissiveIntensity = tormoz ? 5 : .4;
  if (u.stop.userData.yengil) u.stop.userData.yengil.emissiveIntensity = tormoz ? 2 : .4;
}
