// ───────────── FILM USLUBLARI: tayyor kadr ustiga oxirgi ishlov ─────────────
// G'oyasi Lemo-Opuscar uslublar to'plamidan, shader'lar shu o'yin uchun noldan yozilgan.
import * as THREE from 'three';
import { render, olchamOzgarsa, sifat } from './sahna.js';

const kadr = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const mat = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { kadr: { value: kadr.texture }, o: { value: new THREE.Vector2() }, vaqt: { value: 0 }, uslub: { value: 0 }, shula: { value: 1 }, parda: { value: 0 }, tez: { value: 0 }, chaqnash: { value: 0 } },
  vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D kadr; uniform vec2 o; uniform float vaqt, parda, tez, chaqnash, shula; uniform int uslub;
    float sh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float yo(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
    vec3 aces(vec3 x){ x *= .95; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    vec3 nur(vec2 p){                                  // yorqin joylar atrofidagi shu'la
      if (shula < .5) return vec3(0.); vec3 b = vec3(0.); for (float l = 3.; l < 7.; l++) b += max(textureLod(kadr, p, l).rgb - 1., 0.); return min(b * .16, vec3(1.5));
    }
    vec3 ol(vec2 p){ return srgb(aces(texture2D(kadr, p).rgb + nur(p))); }
    float qirra(vec2 p, float k){                      // narsalar chegarasi
      vec2 d = k / o; float a = yo(ol(p - d)), b = yo(ol(p + d)), c = yo(ol(p + vec2(d.x, -d.y))), e = yo(ol(p + vec2(-d.x, d.y))); return length(vec2(a - b, c - e));
    }
    void main(){
      vec2 p = u; float shov = sh(u * o + fract(vaqt) * 91.);
      vec3 c;
      if (uslub == 6) {                                // PIKSEL
        vec2 b = o / floor(o.y / 200.); vec2 k = floor(p * b); c = ol((k + .5) / b);
        float d = mod(k.x + k.y, 2.) * .5 - .25; c = floor(c * 9. + .5 + d) / 9.;
      } else {
        c = ol(p);
        if (tez > .01) { vec2 q = (p - .5) * tez * .05; for (float i = 1.; i < 6.; i++) c += ol(p - q * i / 5. * smoothstep(.1, .7, length(p - .5))); c /= 6.; }   // nitroda tezlik chiziqlari
      }
      float l = yo(c), v = length((u - .5) * vec2(1.15, 1.)), soya = smoothstep(.35, .85, v);
      if (uslub == 0) { c *= 1. - soya * .28; }
      else if (uslub == 1) {                           // KINO: ko'kimtir soya, iliq yorug'lik, donador plyonka
        c = mix(vec3(l), c, .88); c += mix(vec3(-.025, .012, .045), vec3(.06, .015, -.05), smoothstep(.15, .75, l));
        c = mix(c, c * c * (3. - 2. * c), .55); c += (shov - .5) * .05; c *= 1. - soya * .5;
      } else if (uslub == 2) {                         // ANIME: tekis ranglar, qora kontur
        float b = floor(l * 5. + .5) / 5.; c = mix(vec3(l), c, 1.45) * mix(1., (b + .06) / (l + .06), .75);
        c = mix(c, vec3(.07, .04, .12), smoothstep(.16, .34, qirra(p, 1.1)));
        c += vec3(.05, .01, .06);
      } else if (uslub == 3) {                         // ESKI KINO: oq-qora, chiziq va dog'lar, titroq
        float t = floor(vaqt * 16.), y = yo(ol(p + vec2(0., (sh(vec2(t, 3.)) - .5) * .004)));
        y = smoothstep(.04, .92, y) * (.9 + .16 * sh(vec2(t, 1.))) + (shov - .5) * .16;
        for (float i = 0.; i < 3.; i++) { float x = sh(vec2(floor(vaqt * 5.) + i, 7.)); y += step(abs(u.x - x), .0007) * .35 * step(.45, sh(vec2(t, i))); }
        vec2 g = floor(u * vec2(46., 26.)); vec2 f = fract(u * vec2(46., 26.)) - .5; y -= step(.9992, sh(g + t)) * step(length(f), .35);
        c = mix(vec3(.05, .04, .03), vec3(1., .95, .84), clamp(y, 0., 1.)) * (1. - soya * .85);
      } else if (uslub == 4) {                         // TERMO: issiqlik kamerasi
        float t = pow(l, .85); c = t < .25 ? mix(vec3(.02, 0., .12), vec3(.32, 0., .55), t * 4.) : t < .5 ? mix(vec3(.32, 0., .55), vec3(.9, .15, .25), t * 4. - 1.) : t < .75 ? mix(vec3(.9, .15, .25), vec3(1., .7, .1), t * 4. - 2.) : mix(vec3(1., .7, .1), vec3(1., 1., .92), t * 4. - 3.);
        c *= .94 + .06 * sin(u.y * o.y * 1.6); c += (shov - .5) * .04;
      } else if (uslub == 5) {                         // CHIZMA: ko'k qog'ozdagi oq chiziqlar
        vec2 g = abs(fract(u * o / 46.) - .5); float tor = step(.478, max(g.x, g.y));
        c = vec3(.05, .19, .42) + l * vec3(.05, .1, .16) + tor * .05; c = mix(c, vec3(.9, .96, 1.), smoothstep(.12, .3, qirra(p, 1.))); c += (shov - .5) * .03;
      }
      c = mix(c, vec3(1.), chaqnash);
      float q = parda * .11; c *= smoothstep(0., .002, u.y - q) * smoothstep(0., .002, 1. - q - u.y);     // kino hoshiyasi
      gl_FragColor = vec4(c, 1.);
    }`,
});
const ekran = new THREE.Scene(), kam = new THREE.Camera(), tor = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
tor.frustumCulled = false;
ekran.add(tor);
const b = new THREE.Vector2();
olchamOzgarsa(daraja => {
  render.getSize(b);
  const s = daraja ? 0 : 4, past = daraja === 2;
  kadr.dispose();
  kadr.samples = s;
  kadr.texture.generateMipmaps = !past; kadr.texture.minFilter = past ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
  mat.uniforms.shula.value = past ? 0 : 1;
  kadr.setSize(b.x, b.y);
  mat.uniforms.o.value.copy(b);
});
// Sahnani kadrning (x, eni) qismiga chizadi: ikki kishida ekran ikkiga bo'linadi
// Past sifatda, TABIIY uslubda oraliq kadrsiz to'g'ridan-to'g'ri ekranga chizamiz
export const togridan = uslub => sifat === 2 && uslub === 0;
export function kadrgaChiz(sahna, kamera, x, eni, uslub) {
  if (togridan(uslub)) {
    render.setRenderTarget(null);
    render.setViewport(x, 0, eni, b.y); render.setScissor(x, 0, eni, b.y); render.setScissorTest(true);
    render.render(sahna, kamera);
    return;
  }
  kadr.viewport.set(x, 0, eni, b.y); kadr.scissor.set(x, 0, eni, b.y); kadr.scissorTest = true;
  render.setRenderTarget(kadr);
  render.render(sahna, kamera);
}
export function ekranga({ uslub, parda, tez, chaqnash }, dt) {
  if (togridan(uslub)) return;
  const q = mat.uniforms;
  q.vaqt.value = (q.vaqt.value + dt) % 100;
  q.uslub.value = uslub; q.chaqnash.value = chaqnash; q.tez.value = tez;
  q.parda.value += (parda - q.parda.value) * Math.min(1, dt * 5);
  render.setRenderTarget(null);
  render.setScissorTest(false);
  render.setViewport(0, 0, b.x, b.y);
  render.shadowMap.autoUpdate = false;
  render.render(ekran, kam);
  render.shadowMap.autoUpdate = true;
}
