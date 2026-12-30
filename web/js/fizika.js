// ───────────── FIZIKA: Rapier dunyosi (yo'l, devor, mashina, buyumlar) ─────────────
// Rapier og'irlik, to'qnashuv, sakrash va ag'darilishni hisoblaydi. Biz faqat kuch beramiz:
// 4 ta g'ildirak prujinasi, motor, tormoz va shinaning yo'lga yopishishi.
import * as R from 'rapier';
import { SOZLAMA } from './sozlama.js';

const { yolEni: YOL, chegara: CHEGARA, tortishish: G } = SOZLAMA;
export const QADAM = 1 / 60;                         // fizika soniyasiga 60 marta hisoblanadi, orasi silliqlanadi
const MASSA = 1200, MARKAZ = .5;                     // og'irlik markazi yerdan .5 m tepada
const YOL_BOR = .35, CHOKISH = .12;                  // prujina yo'li va tinch turgandagi cho'kishi, metr
const PRUJINA = MASSA * G / 4 / CHOKISH, SONDIRISH = 4200;

let dunyo = null;
export let buyumlar = [];                            // konus, bochka, shina: urilsa uchib ketadi
export const fizikaTayyor = () => R.init();

// Yo'l kesimi: o'rtadan o metr chetda yer yo'ldan qancha baland/past
export const KESIM = [[-CHEGARA - 3, -.5], [-YOL - 3, -.5], [-YOL - 1.2, .12], [-YOL, 0], [YOL, 0], [YOL + 1.2, .12], [YOL + 3, -.5], [CHEGARA + 3, -.5]];
export function kesimY(o) {
  const a = Math.abs(o);
  return a < YOL ? 0 : a < YOL + 1.2 ? (a - YOL) * .1 : a < YOL + 3 ? .12 - (a - YOL - 1.2) / 1.8 * .62 : -.5;
}

export function dunyoYasa(t) {
  dunyo?.free();
  dunyo = new R.World({ x: 0, y: -G, z: 0 });
  dunyo.timestep = QADAM;
  const { n, N } = t, K = KESIM.length, nuqta = new Float32Array(N * K * 3), uch = [];
  n.forEach((q, i) => KESIM.forEach(([o, h], k) => nuqta.set([q.x + q.ox * o, q.y + h, q.z + q.oz * o], (i * K + k) * 3)));
  for (let i = 0; i < N; i++) for (let k = 0; k < K - 1; k++) {
    const a = i * K + k, b = ((i + 1) % N) * K + k;
    uch.push(a, a + 1, b, a + 1, b + 1, b);
  }
  dunyo.createCollider(R.ColliderDesc.trimesh(nuqta, new Uint32Array(uch)).setFriction(.6));
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) {                       // devorlar: ko'rinishi past, o'zi baland
    const a = n[i], b = n[(i + 1) % N], o = s * (CHEGARA + 2.2);
    const ax = a.x + a.ox * o, az = a.z + a.oz * o, bx = b.x + b.ox * o, bz = b.z + b.oz * o, yaw = Math.atan2(bx - ax, bz - az);
    dunyo.createCollider(R.ColliderDesc.cuboid(1, 5, Math.hypot(bx - ax, bz - az) / 2 + .3).setTranslation((ax + bx) / 2, (a.y + b.y) / 2 + 3, (az + bz) / 2)
      .setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }).setFriction(.02).setRestitution(.35));
  }
  buyumlarQoy(t);
}

const TURLAR = { konus: [.4, .24, 4], bochka: [.57, .41, 30], shinalar: [.46, .5, 45] };      // yarim balandlik, radius, og'irlik
function buyumlarQoy({ n, N }) {
  buyumlar = [];
  const qoy = (tur, i, o) => {
    const q = n[(i + N) % N], [h, r, kg] = TURLAR[tur], x = q.x + q.ox * o, z = q.z + q.oz * o, y = q.y + kesimY(o);
    const jism = dunyo.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y + h + .02, z).setLinearDamping(.25).setAngularDamping(.5));
    dunyo.createCollider(R.ColliderDesc.cylinder(h, r).setMass(kg).setFriction(.7).setRestitution(.25), jism);
    buyumlar.push({ tur, jism, h, portladi: false });
  };
  let oxirgi = -99;
  for (let i = 12; i < N - 12; i++) {                                          // har burilish cho'qqisida, tashqi tomonda
    const e = Math.abs(n[i].egilish);
    if (e < .009 || i - oxirgi < 22 || e < Math.abs(n[i - 1].egilish) || e < Math.abs(n[i + 1].egilish)) continue;
    oxirgi = i;
    const s = -Math.sign(n[i].egilish);
    for (let k = -2; k <= 2; k++) qoy('shinalar', i + k, s * (CHEGARA - .2));
    for (const k of [-5, -3, 3, 5]) qoy('konus', i + k, s * (YOL + 3.7));
    for (const k of [-7, 7]) qoy('bochka', i + k, s * (YOL + 5));
  }
}

// ── Mashina ──
const kop = (v, k) => ({ x: v.x * k, y: v.y * k, z: v.z * k });
const qosh = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
const nuq = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const vek = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const birlik = v => kop(v, 1 / (Math.hypot(v.x, v.y, v.z) || 1));
function bur(q, v) {                                 // vektorni kvaternion bilan burish
  const t = kop(vek(q, v), 2);
  return qosh(qosh(v, t, q.w), vek(q, t));
}

export function jismYasa(m) {
  m.jism = dunyo.createRigidBody(R.RigidBodyDesc.dynamic().setCcdEnabled(true).setCanSleep(false).setAngularDamping(.4)
    .setAdditionalMassProperties(MASSA, { x: 0, y: 0, z: 0 }, { x: 2000, y: 2300, z: 700 }, { x: 0, y: 0, z: 0, w: 1 }));
  dunyo.createCollider(R.ColliderDesc.roundCuboid(.8, .26, 2.02, .16).setTranslation(0, .68 - MARKAZ, 0).setDensity(0).setFriction(.25).setRestitution(.25), m.jism);
  m.osma = [0, 0, 0, 0];                             // har g'ildirakning balandligi (ko'rinish uchun)
  m.gil = m.olchov.oq.flatMap(z => [-1, 1].map(s => ({ x: s * m.olchov.iz, y: m.olchov.gildirak + YOL_BOR - MARKAZ, z })));
}
export function jismQoy(m, x, y, z, yaw, qiyalik) {  // mashinani shu joyga to'xtatib qo'yadi
  const a = Math.atan(qiyalik) / 2, b = yaw / 2;
  m.jism.setRotation({ x: Math.cos(b) * Math.sin(a), y: Math.sin(b) * Math.cos(a), z: -Math.sin(b) * Math.sin(a), w: Math.cos(b) * Math.cos(a) }, true);
  m.jism.setTranslation({ x, y: y + MARKAZ, z }, true);
  m.jism.setLinvel({ x: 0, y: 0, z: 0 }, true);
  m.jism.setAngvel({ x: 0, y: 0, z: 0 }, true);
  m.zarbaVaqti = 0;
  oqi(m);
  m.eski = m.hozir;
}
function oqi(m) {                                    // Rapier hisoblagan joyni o'qiymiz
  const p = m.jism.translation(), q = m.jism.rotation(), v = m.jism.linvel();
  const tepa = bur(q, { x: 0, y: 1, z: 0 }), old = bur(q, { x: 0, y: 0, z: -1 }), t = qosh(p, tepa, -MARKAZ);
  m.eski = m.hozir ?? null;
  m.hozir = { p: t, q: { x: q.x, y: q.y, z: q.z, w: q.w } };
  m.x = t.x; m.y = t.y; m.z = t.z; m.vx = v.x; m.vy = v.y; m.vz = v.z; m.tepa = tepa.y;
  if (Math.hypot(old.x, old.z) > .2) m.yaw = Math.atan2(-old.x, -old.z);
}

// Prujinalar + haydash. haydash(old, yon) yangi tezliklarni va burilish tezligini qaytaradi.
export function mashinaKuch(m, haydash) {
  const j = m.jism, p = j.translation(), q = j.rotation(), tepa = bur(q, { x: 0, y: 1, z: 0 }), past = kop(tepa, -1), r = m.olchov.gildirak;
  let yerda = 0, normal = { x: 0, y: 0, z: 0 };
  m.gil.forEach((g, i) => {
    const joy = qosh(p, bur(q, g)), eng = YOL_BOR + r + CHOKISH;
    const t = dunyo.castRayAndGetNormal(new R.Ray(joy, past), eng, true, R.QueryFilterFlags.EXCLUDE_DYNAMIC, undefined, undefined, j);
    const masofa = t ? t.timeOfImpact : eng;
    m.osma[i] = r + YOL_BOR + r - masofa;
    if (!t || t.normal.y < .3) return;
    yerda++;
    normal = qosh(normal, t.normal);
    const v = j.velocityAtPoint(joy), siqish = eng - masofa;
    const F = PRUJINA * siqish * (1 + Math.max(0, siqish - .25) * 6) - SONDIRISH * nuq(v, tepa);
    if (F > 0) j.applyImpulseAtPoint(kop(tepa, F * QADAM), joy, true);
  });
  m.yerda = yerda / 4;
  let w = j.angvel();
  if (yerda) {
    const n = birlik(normal), oldd = bur(q, { x: 0, y: 0, z: -1 }), f = birlik(qosh(oldd, n, -nuq(oldd, n))), o = vek(f, n), v = j.linvel();
    const old = nuq(v, f), yon = nuq(v, o), h = haydash(old, yon);
    const kuch = qosh(kop(f, h.old - old), o, h.yon - yon);
    // Kuch og'irlik markazidan pastroqqa tushadi: burilganda mashina yonga, tormozda oldinga egiladi
    j.applyImpulseAtPoint(kop(kuch, MASSA * m.yerda), qosh(p, tepa, -.2), true);
    w = j.angvel();
    const tezlash = Math.min(1, (m.zarbaVaqti > 0 ? 2.5 : 16) * QADAM) * m.yerda;                // kuchli zarbadan keyin biroz aylanib ketadi
    j.setAngvel(qosh(w, tepa, (h.burilish - nuq(w, tepa)) * tezlash), true);
  } else {                                           // havoda: g'ildiragi pastga qarab tushsin
    const t = vek(tepa, { x: 0, y: 1, z: 0 });
    j.setAngvel(qosh(kop(w, 1 - 1.2 * QADAM), t, 5 * QADAM), true);
  }
}

export function dunyoQadam(mashinalar) {
  for (const m of mashinalar) m.oldin = m.jism.linvel();
  dunyo.step();
  for (const m of mashinalar) {
    const v = m.jism.linvel(), dx = v.x - m.oldin.x, dz = v.z - m.oldin.z, d = Math.hypot(dx, dz);
    if (d > m.urildi) { m.urildi = d; m.urTomon = [dx / d, dz / d]; }          // tezlik keskin o'zgardi = to'qnashuv
    if (d > 5) m.zarbaVaqti = Math.min(.6, d * .04);
    else m.zarbaVaqti -= QADAM;
    oqi(m);
  }
}

// Bochka portlaydi: atrofdagi hamma narsani itaradi
export function bochkaPortla(b, mashinalar) {
  const c = b.jism.translation();
  b.portladi = true;
  b.jism.setEnabled(false);
  const it = (j, kg, kuch) => {
    const p = j.translation(), d = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z);
    if (d < 11) j.applyImpulse(kop(birlik({ x: p.x - c.x, y: Math.abs(p.y - c.y) + d * .6, z: p.z - c.z }), kg * kuch * (1 - d / 11)), true);
  };
  for (const x of buyumlar) if (x !== b && !x.portladi) it(x.jism, x.jism.mass(), 16);
  for (const m of mashinalar) it(m.jism, MASSA, 7);
  return c;
}
