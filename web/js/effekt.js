// ───────────── EFFEKTLAR: olov, portlash, uchqun, tutun, shina izi, qor ─────────────
// Rasmlar pixelfx'dan (MIT), asboblar/effektlar_pixelfx.mjs bilan chiqarilgan. Tutun, iz va qor — kod bilan.
import * as THREE from 'three';
import { sahna, kamera, rnd } from './sahna.js';

let malumot = {};
const rasm = {};
export async function effektlarniYukla() {
  malumot = await (await fetch('effektlar/effektlar.json')).json();
  await Promise.all(Object.keys(malumot).map(async nom => {
    const t = rasm[nom] = await new THREE.TextureLoader().loadAsync(`effektlar/${nom}.png`), m = malumot[nom];
    t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
    t.repeat.set(1 / m.ustun, 1 / m.qator);
  }));
  hovuzYasa();
}
function kadrQoy(t, m, i) { t.offset.set(i % m.ustun / m.ustun, 1 - (Math.floor(i / m.ustun) + 1) / m.qator); }

// ── Bir marta o'ynaydigan effekt (doim kameraga qaragan) ──
// Spraytlar o'chirilmaydi, navbat bilan qayta ishlatiladi: aks holda har uchqunda o'yin bir lahza qotardi
const SONLAR = { uchqun: 8, portlash: 3, olov: 6, mushak: 7 }, HOVUZ = {};
let jonli = [];
function hovuzYasa() {
  for (const nom in SONLAR) {
    HOVUZ[nom] = { i: 0, l: Array.from({ length: SONLAR[nom] }, () => {
      const t = rasm[nom].clone();
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, blending: nom === 'portlash' ? THREE.NormalBlending : THREE.AdditiveBlending }));
      s.visible = false; s.center.set(malumot[nom].markaz[0], 1 - malumot[nom].markaz[1]);
      sahna.add(s);
      return { s, t, m: malumot[nom], vaqt: 0 };
    }) };
  }
}
export function effekt(nom, x, y, z, eni, { bur = 0, kuch = 1, kechikish = 0 } = {}) {
  const h = HOVUZ[nom], e = h.l[h.i++ % h.l.length];
  e.s.material.rotation = bur; e.s.material.color.setScalar(kuch);
  e.s.scale.set(eni, eni * e.m.h / e.m.w, 1);
  e.s.position.set(x, y, z);
  e.s.visible = false; e.vaqt = -kechikish;
  if (!jonli.includes(e)) jonli.push(e);
}
// Hamma effektni bir marta ko'rsatib olish: videokarta ularni oldindan tayyorlaydi
export function isit(chiz) {
  const eski = sahna.children.map(o => [o, o.visible, o.frustumCulled]);
  for (const o of [tutunlar, izlar, qor, ...Object.values(HOVUZ).flatMap(h => h.l.map(e => e.s))]) { o.visible = true; o.frustumCulled = false; }
  sahna.traverse(o => { if (o.userData.olov) { o.userData.eski = o.visible; o.visible = true; } });
  chiz();
  for (const [o, v, f] of eski) { o.visible = v; o.frustumCulled = f; }
  sahna.traverse(o => { if (o.userData.olov) o.visible = o.userData.eski; });
}

// ── Nitro olovi: mashina orqasiga mahkamlangan ikki kesishgan tekislik ──
export function olovYasa(obj, z) {
  const g = new THREE.Group(), t = rasm.nitro.clone(), m = malumot.nitro;
  const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, color: new THREE.Color(2.6, 2.6, 2.6) });
  const uz = 3.4, geo = new THREE.PlaneGeometry(uz, uz * m.h / m.w * 1.3).translate(-uz * .37, 0, 0);     // rasmning o'ng tomoni — olov boshi
  for (const s of [-1, 1]) for (const a of [0, Math.PI / 2]) {
    const q = new THREE.Mesh(geo, mat);
    q.rotation.set(0, Math.PI / 2, 0); q.rotateX(a);
    q.position.set(s * .5, .42, z);
    g.add(q);
  }
  g.visible = false; g.userData.olov = true;
  obj.add(g);
  let vaqt = 0, kuch = 0;
  return {
    yangila(dt, yoniq) {
      kuch += ((yoniq ? 1 : 0) - kuch) * Math.min(1, dt * 14);
      g.visible = kuch > .04;
      if (!g.visible) return;
      vaqt += dt * m.tezlik * 1.6;
      kadrQoy(t, m, Math.floor(vaqt) % m.soni);
      for (const q of g.children) q.scale.set(kuch * (.9 + Math.random() * .2), kuch, 1);
    },
    ochir() { geo.dispose(); mat.dispose(); t.dispose(); },
  };
}

// ── Tutun va chang: yumshoq dog'lar ──
const SONI = 700, zarra = Array.from({ length: SONI }, () => ({ umr: 0, boshi: 1 })), geo = new THREE.BufferGeometry();
const joy = new THREE.BufferAttribute(new Float32Array(SONI * 3), 3), rangi = new THREE.BufferAttribute(new Float32Array(SONI * 4), 4), olcham = new THREE.BufferAttribute(new Float32Array(SONI), 1);
geo.setAttribute('position', joy); geo.setAttribute('rang', rangi); geo.setAttribute('olcham', olcham);
const nuqMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { bal: { value: 700 } },
  vertexShader: 'attribute vec4 rang; attribute float olcham; varying vec4 r; varying float s; uniform float bal; void main(){ r = rang; vec4 p = modelViewMatrix * vec4(position, 1.); s = fract(position.x * 7.3); gl_Position = projectionMatrix * p; gl_PointSize = min(olcham * bal * projectionMatrix[1][1] * .5 / max(.5, -p.z), 420.); }',
  fragmentShader: `varying vec4 r; varying float s; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
    void main(){ vec2 p = gl_PointCoord - .5; float d = length(p) * 2., k = n(p * 5. + s * 40.) * .6 + n(p * 11. + s * 9.) * .4; float a = smoothstep(1., .15, d + (k - .5) * .7) * r.a; if (a < .004) discard; gl_FragColor = vec4(r.rgb * (.8 + k * .4), a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const tutunlar = new THREE.Points(geo, nuqMat);
tutunlar.frustumCulled = false; tutunlar.renderOrder = 2;
sahna.add(tutunlar);
let navbat = 0;
const RANG = { tutun: [.62, .62, .66, .34], chang: [.52, .36, .19, .42], qor: [.92, .95, 1, .55], ot: [.33, .3, .2, .35], qora: [.05, .05, .055, .5] };
export function tutun(tur, x, y, z, vx, vy, vz, katta = 1, umr = .9) {
  const q = zarra[navbat];
  navbat = (navbat + 1) % SONI;
  Object.assign(q, { x, y, z, vx, vy, vz, katta, umr, boshi: umr, r: RANG[tur] });
}

// ── Shina izlari: halqa bo'lib to'ladigan uzun lenta ──
const IZ = 2400, izGeo = new THREE.BufferGeometry(), izJoy = new THREE.BufferAttribute(new Float32Array(IZ * 18), 3), izRang = new THREE.BufferAttribute(new Float32Array(IZ * 24), 4);
izGeo.setAttribute('position', izJoy); izGeo.setAttribute('color', izRang);
const izlar = new THREE.Mesh(izGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
izlar.frustumCulled = false; izlar.renderOrder = 1;
sahna.add(izlar);
let izNavbat = 0, izSoni = 0;
export function shinaIzi(m, g, x, y, z, kuch, qor) { // g — g'ildirak raqami; oldingi nuqta bilan yangisini ulaydi
  const e = (m.iz ??= [])[g];
  if (kuch <= .05) { m.iz[g] = null; return; }
  if (!e) { m.iz[g] = { x, y, z }; return; }
  const dx = x - e.x, dz = z - e.z, l = Math.hypot(dx, dz);
  if (l < .5) return;
  if (l < 6) {
    const ox = -dz / l * .13, oz = dx / l * .13, i = izNavbat, a = kuch * .6, h = .02, r = qor ? .35 : .015;
    izNavbat = (i + 1) % IZ; izSoni = Math.max(izSoni, i + 1); izGeo.setDrawRange(0, izSoni * 6); izlar.visible = true;
    izJoy.array.set([e.x - ox, e.y + h, e.z - oz, e.x + ox, e.y + h, e.z + oz, x - ox, y + h, z - oz, e.x + ox, e.y + h, e.z + oz, x + ox, y + h, z + oz, x - ox, y + h, z - oz], i * 18);
    for (let k = 0; k < 6; k++) izRang.array.set([r, r, r * 1.1, a], i * 24 + k * 4);
    izJoy.addUpdateRange(i * 18, 18); izRang.addUpdateRange(i * 24, 24);
    izJoy.needsUpdate = izRang.needsUpdate = true;
  }
  m.iz[g] = { x, y, z };
}

export function effektlarniYangila(dt, ekranBalandligi, haqiqiy = dt) {       // haqiqiy — sekin kadrda ham o'zgarmaydigan vaqt
  nuqMat.uniforms.bal.value = ekranBalandligi;
  jonli = jonli.filter(e => {
    e.vaqt += e.m === malumot.mushak ? haqiqiy : dt;
    const i = Math.floor(e.vaqt * e.m.tezlik);
    if (i >= e.m.soni) { e.s.visible = false; return false; }
    if (i >= 0) { e.s.visible = true; kadrQoy(e.t, e.m, i); }
    return true;
  });
  tutunlar.visible = zarra.some(q => q.umr > 0);
  if (!tutunlar.visible) return;
  zarra.forEach((q, i) => {
    if (q.umr <= 0) { olcham.array[i] = 0; rangi.array[i * 4 + 3] = 0; return; }
    q.umr -= dt;
    const t = 1 - q.umr / q.boshi, s = Math.exp(-2 * dt);
    q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vx *= s; q.vz *= s; q.vy = q.vy * s + .5 * dt;
    joy.array.set([q.x, q.y, q.z], i * 3);
    olcham.array[i] = q.katta * (.6 + t * 2.4);
    rangi.array.set([q.r[0], q.r[1], q.r[2], q.r[3] * Math.min(1, t * 8) * (1 - t) ** 1.3], i * 4);
  });
  joy.needsUpdate = rangi.needsUpdate = olcham.needsUpdate = true;
}
export function effektlarniTozala() {
  for (const e of jonli) e.s.visible = false;
  jonli = [];
  for (const q of zarra) q.umr = 0;
  izJoy.array.fill(0); izJoy.clearUpdateRanges(); izJoy.needsUpdate = true; izNavbat = izSoni = 0; izlar.visible = false;
}

// ── Qor: kamera atrofida yog'adi ──
const QOR = 900, qorGeo = new THREE.BufferGeometry();
qorGeo.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: QOR * 3 }, () => rnd(-40, 40)), 3));
const qor = new THREE.Points(qorGeo, new THREE.PointsMaterial({ color: '#ffffff', size: .16, transparent: true, opacity: .85 }));
qor.frustumCulled = false;
sahna.add(qor);
export function qorYogdir(dt, bormi) {
  qor.visible = bormi;
  if (!bormi) return;
  const p = qorGeo.attributes.position, k = kamera.position, o = (v, c) => c + ((((v - c + 40) % 80) + 80) % 80) - 40;
  for (let i = 0; i < QOR; i++) p.setXYZ(i, o(p.getX(i) + dt * 3, k.x), o(p.getY(i) - dt * 7, k.y), o(p.getZ(i), k.z));
  p.needsUpdate = true;
}
