// ───────────── SAHNA: kamera, quyosh, osmon, soyalar, ekran o'lchami ─────────────
import * as THREE from 'three';

const $ = id => document.getElementById(id);
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const rnd = (a, b) => a + Math.random() * (b - a);
export const chek = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v));
export const burchak = a => Math.atan2(Math.sin(a), Math.cos(a));      // burchakni −π … π oralig'iga keltiradi

export const render = new THREE.WebGLRenderer({ canvas: $('sahna'), antialias: true, powerPreference: 'high-performance' });
render.toneMapping = THREE.ACESFilmicToneMapping;    // faqat past sifatda: qolganida rangni uslub.js o'zi ishlaydi
render.toneMappingExposure = 1.05;
render.shadowMap.enabled = true;
render.shadowMap.type = THREE.PCFShadowMap;
export const sahna = new THREE.Scene();
export const kamera = new THREE.PerspectiveCamera(65, 1, .3, 2500);
sahna.fog = new THREE.Fog('#ffffff', 260, 1100);
const osmonNuri = new THREE.HemisphereLight('#ffffff', '#6a6058', .5), quyosh = new THREE.DirectionalLight('#ffffff', 3);
quyosh.castShadow = true;
quyosh.shadow.mapSize.set(2048, 2048);
Object.assign(quyosh.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 420 });
quyosh.shadow.bias = -.0004; quyosh.shadow.normalBias = .05;
sahna.add(osmonNuri, quyosh, quyosh.target);

// ── Osmon gumbazi: rang o'tishi, quyosh va bulutlar ──
const osmonMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, defines: { OKTAVA: 5 },
  uniforms: { ufq: { value: new THREE.Color() }, zenit: { value: new THREE.Color() }, nur: { value: new THREE.Color() }, quyosh: { value: V(0, 1, 0) } },
  vertexShader: 'varying vec3 y; void main(){ y = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
  fragmentShader: `varying vec3 y; uniform vec3 ufq, zenit, nur, quyosh;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float s(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
    void main(){
      vec3 d = normalize(y); float b = max(d.y, 0.), q = max(dot(d, quyosh), 0.);
      vec3 c = mix(ufq, zenit, pow(b, .55));
      c += nur * (pow(q, 6.) * .22 + pow(q, 60.) * .5);
      if (d.y > .02) {                                 // bulutlar
        vec2 p = d.xz / (d.y + .12) * 1.6; float k = 0., a = .5;
        for (int i = 0; i < OKTAVA; i++) { k += a * s(p); p = p * 2.1 + 7.; a *= .5; }
        c = mix(c, mix(ufq, nur, .6) * 1.15, smoothstep(.5, .85, k) * .75 * smoothstep(.02, .2, d.y));
      }
      c += nur * smoothstep(.9994, .9997, q) * 14.;
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const osmon = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), osmonMat);
osmon.frustumCulled = false; osmon.renderOrder = 5;          // oxirida: faqat ochiq qolgan joyi chiziladi
sahna.add(osmon);
const pmrem = new THREE.PMREMGenerator(render), osmonSahna = new THREE.Scene();
osmonSahna.add(new THREE.Mesh(osmon.geometry, osmonMat));
const yerAksi = new THREE.Mesh(new THREE.CircleGeometry(9, 24).rotateX(-Math.PI / 2).translate(0, -1.5, 0), new THREE.MeshBasicMaterial());
osmonSahna.add(yerAksi);
let aks = null;

export function osmonniSozla(t) {
  const u = osmonMat.uniforms;
  u.ufq.value.set(t.osmon); u.zenit.value.set(t.zenit); u.nur.value.set(t.nur); u.quyosh.value.set(...t.quyosh).normalize();
  yerAksi.material.color.set(t.yer[1]).multiplyScalar(.7);
  sahna.fog.color.set(t.osmon);
  aks?.dispose();
  aks = pmrem.fromScene(osmonSahna, .02);            // mashina bo'yog'ida shu osmon aks etadi
  sahna.environment = aks.texture;
  sahna.environmentIntensity = (t.tur === 'shahar' ? 1.25 : .7) * t.yorug;
  osmonNuri.color.set(t.osmon); osmonNuri.groundColor.set(t.yer[0]); osmonNuri.intensity = (t.tur === 'shahar' ? 1.1 : .45) * t.yorug;
  quyosh.color.set(t.nur); quyosh.intensity = 3.4 * t.yorug;
}
const yon = V(), tik = V(), surish = V();
export function soyaniSur(x, y, z) {                 // soya faqat ko'rinayotgan joyda hisoblanadi
  const q = osmonMat.uniforms.quyosh.value, birlik = 140 / quyosh.shadow.mapSize.x;
  yon.set(0, 1, 0).cross(q).normalize(); tik.crossVectors(q, yon);
  surish.set(x, y, z);                               // piksel to'riga yopishtiramiz: soya titramaydi
  const a = Math.round(surish.dot(yon) / birlik) * birlik - surish.dot(yon), b = Math.round(surish.dot(tik) / birlik) * birlik - surish.dot(tik);
  surish.addScaledVector(yon, a).addScaledVector(tik, b);
  quyosh.target.position.copy(surish);
  quyosh.position.copy(surish).addScaledVector(q, 200);
}

// ── Ekran va sifat: 0 — yuqori, 1 — o'rta, 2 — past (eski videokartalar uchun) ──
export const hud = $('hud'), hudOlcham = { w: 1, h: 1, k: 1 };           // w, h — yozuvlar joylashadigan o'lcham, k — chizish aniqligi
const OLCHAM = [1, .75, .62], KORISH = [2500, 1300, 520];                 // tasvir o'lchami va necha metrgacha ko'rinishi
export let sifat = 0;
let ozgardi = () => {};
export const olchamOzgarsa = f => { ozgardi = f; olcham(); };
export function olcham() {
  let k = Math.min(devicePixelRatio, 1.5) * OLCHAM[sifat];
  if (sifat === 2) k = Math.min(k, Math.sqrt(300000 / (innerWidth * innerHeight)));          // katta ekranda ham tez ishlasin
  render.setSize(Math.max(2, Math.round(innerWidth * k)), Math.max(2, Math.round(innerHeight * k)), false);
  hudOlcham.k = sifat === 2 ? Math.min(1, 1100 / innerWidth) : 1; hudOlcham.w = innerWidth; hudOlcham.h = innerHeight;
  hud.width = Math.round(innerWidth * hudOlcham.k); hud.height = Math.round(innerHeight * hudOlcham.k);
  ozgardi(sifat);
}
export function sifatQoy(d) {
  sifat = d;
  render.shadowMap.enabled = quyosh.castShadow = d < 2;
  const m = d ? 1024 : 2048;
  if (quyosh.shadow.mapSize.x !== m) { quyosh.shadow.mapSize.setScalar(m); quyosh.shadow.map?.dispose(); quyosh.shadow.map = null; }
  kamera.far = KORISH[d];
  sahna.fog.near = [260, 220, 130][d]; sahna.fog.far = [1100, 900, 500][d];
  osmonMat.defines.OKTAVA = d === 2 ? 2 : 5; osmonMat.needsUpdate = true;
  olcham();
  materiallar(sahna);
}
// Past sifatda murakkab (PBR) materiallar oddiysiga almashadi, soya o'rniga mashina tagida qora dog' turadi
export function asliMaterial(ota) {
  ota.traverse(o => {
    if (o.userData.asl) { o.material = o.userData.asl; delete o.userData.asl; }
    if (o.userData.aslGeo) { o.geometry = o.userData.aslGeo; delete o.userData.aslGeo; }
  });
}
// Qimirlamaydigan narsalar (yer, yo'l, binolar) yorug'ligi bir marta hisoblanib, nuqta rangiga yoziladi
const nurliRang = new WeakMap();
function nurliShakl(geo) {
  if (geo.userData.nurli) return geo.userData.nurli;
  const { normal: n, color: c } = geo.attributes, g = new THREE.BufferGeometry();
  for (const nom in geo.attributes) g.setAttribute(nom, geo.attributes[nom]);
  g.setIndex(geo.userData.siyrak ?? geo.index); g.boundingSphere = geo.boundingSphere;
  if (!nurliRang.has(n)) {
    const q = osmonMat.uniforms.quyosh.value, r = new Float32Array(n.count * 3), S = quyosh.color, O = osmonNuri.color, Y = osmonNuri.groundColor;
    for (let i = 0; i < n.count; i++) {
      let x = n.getX(i), y = n.getY(i), z = n.getZ(i);
      if (y < -.2) { x = -x; y = -y; z = -z; }
      const kun = Math.max(0, x * q.x + y * q.y + z * q.z) * quyosh.intensity / Math.PI, t = y * .5 + .5, k = osmonNuri.intensity * 1.5 / Math.PI;
      ['r', 'g', 'b'].forEach((a, j) => { r[i * 3 + j] = (c ? c.array[i * 3 + j] : 1) * (kun * S[a] + k * (Y[a] + (O[a] - Y[a]) * t)); });
    }
    nurliRang.set(n, new THREE.BufferAttribute(r, 3));
  }
  g.setAttribute('color', nurliRang.get(n));
  return geo.userData.nurli = g;
}
function nurliMaterial(a) {
  const y = new THREE.MeshBasicMaterial({ vertexColors: true, map: a.map, color: a.color, side: a.side });
  if (a.emissiveMap) {                               // derazalar chirog'i
    y.onBeforeCompile = s => {
      s.uniforms.nurRasm = { value: a.emissiveMap };
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D nurRasm;').replace('#include <opaque_fragment>', 'outgoingLight += texture2D(nurRasm, vMapUv).rgb * .9;\n#include <opaque_fragment>');
    };
    y.customProgramCacheKey = () => 'deraza';
  }
  return y;
}
export function materiallar(ota) {
  asliMaterial(ota);
  ota.traverse(o => {
    if (o.userData.dog) o.visible = sifat === 2;
    if (o.userData.korinish) o.visible = (o.userData.korinish === 'yengil') === (sifat === 2);
    if (sifat === 2 && o.geometry?.userData.yengil) { o.userData.aslGeo = o.geometry; o.geometry = o.geometry.userData.yengil; o.computeBoundingSphere?.(); }
    const a = o.material;
    if (sifat < 2 || !a?.isMeshStandardMaterial) return;
    if (o.userData.nurli) {
      o.userData.asl = a; o.material = a.userData.yengil ??= nurliMaterial(a);
      o.userData.aslGeo = o.geometry; o.geometry = nurliShakl(o.geometry);
      return;
    }
    const y = a.userData.yengil ??= new (a.metalness > .3 || a.clearcoat ? THREE.MeshPhongMaterial : THREE.MeshLambertMaterial)({
      vertexColors: a.vertexColors, map: a.map, emissiveMap: a.emissiveMap, emissive: a.emissive, emissiveIntensity: a.emissiveIntensity, color: a.color, side: a.side,
      polygonOffset: a.polygonOffset, polygonOffsetFactor: a.polygonOffsetFactor, polygonOffsetUnits: a.polygonOffsetUnits,
    });
    if (y.isMeshPhongMaterial) { y.shininess = 70; y.specular.set('#8a8a8a'); }
    o.userData.asl = a; o.material = y;
  });
}
addEventListener('resize', olcham);
