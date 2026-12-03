// Orion "Workshop Survival Series" 3D scene. Renders one frame at time T (seconds, from location.hash).
import * as THREE from 'three';

const T = parseFloat(location.hash.slice(1) || '0');
const W = 1080, H = 1920;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H); r.setPixelRatio(1);
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
r.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('gl').appendChild(r.domElement);

// ---------- helpers ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const prog = (a, b) => ease((T - a) / (b - a));
const between = (a, b) => T >= a && T < b;
const lerp = (a, b, k) => a + (b - a) * k;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .55 }, o));
function mesh(geo, mat, parent, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.scale.set(...scale); m.rotation.set(...rot);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function roundBox(w, h, d, rad, seg = 5) {
  const s = new THREE.Shape(), x = -w / 2 + rad, y = -h / 2 + rad, ww = w - 2 * rad, hh = h - 2 * rad;
  s.moveTo(x, y); s.lineTo(x + ww, y); s.lineTo(x + ww, y + hh); s.lineTo(x, y + hh); s.lineTo(x, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * rad, bevelEnabled: true, bevelSize: rad, bevelThickness: rad, bevelSegments: seg, curveSegments: 4 });
  g.translate(0, 0, -(d - 2 * rad) / 2); g.computeVertexNormals(); return g;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- timeline flags ----------
const heatOn = prog(15.6, 16.6);                 // heater warmth 0..1
const cold = T < 13.2 ? 1 : 1 - prog(15.8, 17.2); // how cold the scene feels

// ---------- scene & lights ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color().lerpColors(new THREE.Color(0x2a3447), new THREE.Color(0x3a2c24), heatOn);
const hemi = new THREE.HemisphereLight(0xbcd4ff, 0x3a3f4a, 1.0); scene.add(hemi);
hemi.color.lerp(new THREE.Color(0xffd7b0), heatOn);
const key = new THREE.DirectionalLight(0xdfe8ff, 2.2); key.position.set(4, 8, 6); key.castShadow = true;
key.color.lerp(new THREE.Color(0xffe2c4), heatOn);
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; scene.add(key);
const doorLight = new THREE.DirectionalLight(0xcfe3ff, 1.4); doorLight.position.set(3.5, 3, -9); scene.add(doorLight);
const fill = new THREE.DirectionalLight(0x9fb8e0, .6); fill.position.set(-6, 4, 4); scene.add(fill);

// ---------- workshop ----------
const concrete = canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#8a8d92'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const g = 110 + rnd() * 50 | 0; c.fillStyle = `rgba(${g},${g},${g + 4},.35)`; c.fillRect(rnd() * w, rnd() * h, 2, 2); }
  c.strokeStyle = 'rgba(60,60,64,.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 256); c.lineTo(w, 256); c.moveTo(256, 0); c.lineTo(256, h); c.stroke();
  c.fillStyle = 'rgba(40,40,44,.18)'; c.beginPath(); c.ellipse(330, 380, 70, 40, .3, 0, 7); c.fill();
});
concrete.wrapS = concrete.wrapT = THREE.RepeatWrapping; concrete.repeat.set(4, 4);
const floor = mesh(new THREE.PlaneGeometry(30, 30), M(0xffffff, { map: concrete, roughness: .85 }), scene, [0, 0, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
floor.castShadow = false;

const wallMat = M(0x8fa0b4, { roughness: .9 });
const brick = canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#b9c3cf'; c.fillRect(0, 0, w, h);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 9; x++) {
    const g = 180 + rnd() * 30 | 0; c.fillStyle = `rgb(${g},${g + 6},${g + 14})`;
    c.fillRect(x * 64 + (y % 2) * 32 - 32 + 3, y * 32 + 3, 58, 26);
  }
});
brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(3, 1.5);
wallMat.map = brick; wallMat.color.set(0xffffff);
// back wall with a garage-door opening (x 1.2..5.2, y 0..3.6)
mesh(new THREE.BoxGeometry(8.2, 9, .3), wallMat, scene, [-2.9, 4.5, -5]);
mesh(new THREE.BoxGeometry(6, 9, .3), wallMat, scene, [8.2, 4.5, -5]);
mesh(new THREE.BoxGeometry(4.0, 5.4, .3), wallMat, scene, [3.2, 6.3, -5]);
// rolled-up door + frame
mesh(new THREE.CylinderGeometry(.32, .32, 4.3, 24), M(0x6f7782, { metalness: .6, roughness: .4 }), scene, [3.2, 3.85, -4.75], [1, 1, 1], [0, 0, Math.PI / 2]);
const frameMat = M(0xf2b632, { roughness: .5 });
mesh(new THREE.BoxGeometry(.14, 3.6, .14), frameMat, scene, [1.13, 1.8, -4.8]);
mesh(new THREE.BoxGeometry(.14, 3.6, .14), frameMat, scene, [5.27, 1.8, -4.8]);
// side wall
mesh(new THREE.BoxGeometry(.3, 9, 14), wallMat, scene, [-7, 4.5, 2]);
// outside: snowy yard
const outside = mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshBasicMaterial({ color: 0xdfeaf7 }), scene, [3.2, 3, -11]);
outside.castShadow = outside.receiveShadow = false;
mesh(new THREE.PlaneGeometry(14, 7), M(0xf4f8fc, { roughness: 1 }), scene, [3.2, .01, -8.4], [1, 1, 1], [-Math.PI / 2, 0, 0]);
for (const [x, z, s] of [[1.6, -7, .9], [5.4, -9, 1.3], [3, -10, 1.1]]) mesh(new THREE.SphereGeometry(1, 24, 16), M(0xffffff, { roughness: 1 }), scene, [x, 0, z], [s * 1.4, s * .5, s]);
// snow drift by the door
mesh(new THREE.SphereGeometry(1, 24, 16), M(0xffffff, { roughness: 1 }), scene, [2.2, 0, -4.6], [1.1, .22, .5]);
// falling snow
const flake = new THREE.SphereGeometry(.035, 6, 4), flakeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const snow = new THREE.InstancedMesh(flake, flakeMat, 420); const dm = new THREE.Object3D();
for (let i = 0; i < 420; i++) {
  const inside = i > 360, sp = .5 + rnd() * .5, base = rnd() * 4.2;
  const x = inside ? 1.4 + rnd() * 3.5 : 1 + rnd() * 4.6, z = inside ? -4.6 + rnd() * 1.6 : -5.3 - rnd() * 5;
  const y = ((base - T * sp) % 4.2 + 4.2) % 4.2;
  dm.position.set(x + Math.sin(T * 1.3 + i) * .15, y, z); dm.updateMatrix(); snow.setMatrixAt(i, dm.matrix);
}
scene.add(snow);

// workbench + pegboard + tools
const wood = M(0x9a6a3f, { roughness: .7 }), steel = M(0x5b636e, { metalness: .7, roughness: .35 });
mesh(new THREE.BoxGeometry(3.2, .14, 1.1), wood, scene, [-3.6, 1.45, -4.2]);
for (const [x, z] of [[-5.1, -4.65], [-2.1, -4.65], [-5.1, -3.75], [-2.1, -3.75]]) mesh(new THREE.BoxGeometry(.12, 1.45, .12), steel, scene, [x, .72, z]);
mesh(new THREE.BoxGeometry(3.0, .08, .9), wood, scene, [-3.6, .45, -4.2]);
mesh(new THREE.BoxGeometry(3.2, 1.6, .06), M(0xc9a77c, { roughness: .9 }), scene, [-3.6, 2.6, -4.82]);
for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(.08, .55 + rnd() * .3, .05), i % 2 ? M(0xe0483a) : steel, scene, [-4.8 + i * .45, 2.6 + rnd() * .3, -4.75], [1, 1, 1], [0, 0, (rnd() - .5) * .4]);
mesh(new THREE.BoxGeometry(.7, .4, .4), M(0xd23a2e, { roughness: .4 }), scene, [-4.4, 1.72, -4.2]);
mesh(new THREE.CylinderGeometry(.13, .13, .3, 20), M(0x2f7fd0, { roughness: .4 }), scene, [-2.8, 1.67, -4.0]);
// red tool chest
const chest = M(0xc8322a, { roughness: .35, metalness: .2 });
mesh(roundBox(1.3, 1.9, .8, .06), chest, scene, [-6.1, .95, -1.2], [1, 1, 1], [0, Math.PI / 2, 0]);
for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(.04, .05, .9), steel, scene, [-5.68, .35 + i * .33, -1.2]);
// tyre stack
for (let i = 0; i < 3; i++) mesh(new THREE.TorusGeometry(.42, .2, 16, 32), M(0x1d1e21, { roughness: .85 }), scene, [5.6, .2 + i * .4, -2.6], [1, 1, 1], [Math.PI / 2, 0, 0]);
// strip light
mesh(new THREE.BoxGeometry(2.4, .1, .2), M(0xffffff, { emissive: 0xeaf3ff, emissiveIntensity: 1.2 }), scene, [-1, 5.6, -2]);
// spanner on floor (option A)
const spanner = mesh(new THREE.BoxGeometry(.7, .04, .1), steel, scene, [.9, .03, 1.0], [1, 1, 1], [0, .6, 0]);

// ---------- heater (Olympus JetHeat-style fan heater) ----------
const heater = new THREE.Group(); scene.add(heater);
const black = new THREE.MeshPhysicalMaterial({ color: 0x1a1b1e, roughness: .35, metalness: .5, clearcoat: .6 });
const yellow = M(0xf5c518, { roughness: .35, metalness: .2 });
const drum = new THREE.Group(); drum.position.y = .62; heater.add(drum);
mesh(new THREE.CylinderGeometry(.42, .42, .78, 48, 1, true), black, drum, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]).material.side = THREE.DoubleSide;
mesh(new THREE.TorusGeometry(.42, .035, 12, 48), black, drum, [0, 0, .39]);
mesh(new THREE.CircleGeometry(.42, 40), black, drum, [0, 0, -.39], [1, 1, 1], [0, Math.PI, 0]);
const coilMat = M(0x2a2a2a, { emissive: 0xff5a1a, emissiveIntensity: 0, roughness: .4 });
for (let i = 0; i < 3; i++) mesh(new THREE.TorusGeometry(.12 + i * .08, .018, 8, 40), coilMat, drum, [0, 0, .2 - i * .04]);
const grille = mesh(new THREE.CircleGeometry(.4, 40), new THREE.MeshStandardMaterial({ color: 0x222222, transparent: true, opacity: .35, roughness: .5 }), drum, [0, 0, .38]);
grille.castShadow = false;
const label = canvasTex(256, 96, (c, w, h) => {
  c.fillStyle = '#2b2b2b'; c.fillRect(0, 0, w, h); c.fillStyle = '#f5c518'; c.font = 'bold 30px sans-serif'; c.fillText('FAN HEATER', 16, 38);
  c.fillStyle = '#ffffff'; c.font = 'bold 26px sans-serif'; c.fillText('JetHeat', 16, 78); c.fillStyle = '#f5c518'; c.fillText('3kW', 150, 78);
});
mesh(new THREE.PlaneGeometry(.38, .15), new THREE.MeshStandardMaterial({ map: label, roughness: .5 }), drum, [.425, .05, 0], [1, 1, 1], [0, Math.PI / 2, 0]);
mesh(new THREE.BoxGeometry(.3, .16, .26), black, heater, [0, 1.1, -.1]);
// yellow tube frame (two side loops + top handle)
for (const s of [-1, 1]) {
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(s * .5, .05, .45), new THREE.Vector3(s * .5, .05, .1), new THREE.Vector3(s * .5, .7, -.05),
    new THREE.Vector3(s * .5, 1.18, .0), new THREE.Vector3(s * .35, 1.25, .05)]);
  mesh(new THREE.TubeGeometry(path, 40, .035, 10), yellow, heater);
  mesh(new THREE.CylinderGeometry(.05, .05, .12, 12), M(0x111111), heater, [s * .5, .05, .45], [1, 1, 1], [Math.PI / 2, 0, 0]);
}
mesh(new THREE.CylinderGeometry(.035, .035, 1.0, 12), yellow, heater, [0, .05, .45], [1, 1, 1], [0, 0, Math.PI / 2]);
mesh(new THREE.CylinderGeometry(.035, .035, .7, 12), yellow, heater, [0, 1.25, .05], [1, 1, 1], [0, 0, Math.PI / 2]);
mesh(new THREE.CylinderGeometry(.06, .06, .34, 16), M(0x111111, { roughness: .8 }), heater, [0, 1.25, .05], [1, 1, 1], [0, 0, Math.PI / 2]);
// placement: drops in at 14.8, lands 15.25, faces the character
const HX = 1.75, HZ = .55;
heater.position.set(HX, 0, HZ); heater.rotation.y = Math.atan2(-HX, -HZ);
heater.visible = T >= 14.8 && T < 22.5;
if (between(14.8, 15.5)) {
  const k = clamp((T - 14.8) / .45);
  heater.position.y = k < 1 ? 6 * (1 - k * k) : Math.abs(Math.sin((T - 15.25) * 14)) * .12 * (1 - (T - 15.25) / .25);
}
coilMat.emissiveIntensity = 3.2 * heatOn * (0.92 + .08 * Math.sin(T * 9));
if (heatOn > 0) {
  const pl = new THREE.PointLight(0xff8a3d, 18 * heatOn, 0, 2); pl.position.set(HX - .6, .8, HZ - .2); scene.add(pl);
  const glow = new THREE.PointLight(0xffa45c, 6 * heatOn, 0, 2); glow.position.set(0, 2.4, 1.6); scene.add(glow);
  // heat waves travelling to the character
  for (let i = 0; i < 4; i++) {
    const k = ((T * .7 + i / 4) % 1);
    const w = mesh(new THREE.TorusGeometry(.25 + k * .5, .025, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: .55 * (1 - k) * heatOn }), scene,
      [lerp(HX - .35, .3, k), .7 + k * 1.2, lerp(HZ - .1, .2, k)], [1, 1, 1], [0, heater.rotation.y, 0]);
    w.castShadow = false;
  }
}

// ---------- character (mechanic) ----------
const skinBase = new THREE.Color(0xf3c6a2), skinCold = new THREE.Color(0xa9c3e6);
const skin = M(0xf3c6a2, { roughness: .6 });
const jacket = M(0x24324a, { roughness: .75 }), jacketDark = M(0x1a2436, { roughness: .75 }), hivis = M(0xff9f1c, { roughness: .5, emissive: 0x552200, emissiveIntensity: .2 });
const dark = M(0x2b1a12, { roughness: .5 }), trousers = M(0x2e3440, { roughness: .8 }), boot = M(0x3b2a1e, { roughness: .6 });
const beanieMat = M(0xc0392b, { roughness: .9 });
const guy = new THREE.Group(); scene.add(guy);
const legs = [];
for (const s of [-1, 1]) {
  const l = new THREE.Group(); l.position.set(s * .26, 1.0, 0); guy.add(l); legs.push(l);
  mesh(new THREE.CapsuleGeometry(.19, .7, 8, 16), trousers, l, [0, -.38, 0]);
  mesh(roundBox(.36, .22, .56, .08), boot, l, [0, -.9, .08]);
}
const torso = new THREE.Group(); torso.position.y = 1.62; guy.add(torso);
const body = mesh(new THREE.CapsuleGeometry(.62, .85, 12, 24), jacket, torso, [0, 0, 0], [1, 1, .78]);
mesh(new THREE.TorusGeometry(.33, .09, 12, 32), jacketDark, torso, [0, .62, .08], [1, 1, 1], [Math.PI / 2 - .2, 0, 0]);
for (const y of [-.1, .2]) mesh(new THREE.CylinderGeometry(.625, .625, .08, 40, 1, true), hivis, torso, [0, y, 0], [1, 1, .785]);
// puffer coat layers (option A)
const puffer = new THREE.Group(); torso.add(puffer);
const pufMat = M(0x4f6b3a, { roughness: .6 });
mesh(new THREE.CapsuleGeometry(.66, .85, 12, 24), pufMat, puffer, [0, 0, 0], [1, 1, .8]);
for (const y of [-.45, -.15, .15, .45]) mesh(new THREE.TorusGeometry(.66, .07, 10, 40), pufMat, puffer, [0, y, 0], [1, 1, .8], [Math.PI / 2, 0, 0]);
const scarf = mesh(new THREE.TorusGeometry(.3, .13, 14, 32), M(0xe8d24a, { roughness: .9 }), guy, [0, 2.33, .05], [1, 1, 1], [Math.PI / 2 - .15, 0, 0]);
mesh(new THREE.CylinderGeometry(.17, .17, .3, 20), skin, guy, [0, 2.32, 0]);

const head = new THREE.Group(); head.position.y = 2.95; guy.add(head);
mesh(new THREE.SphereGeometry(.64, 64, 48), skin, head, [0, 0, 0], [1, .98, .94]);
for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.15, 24, 16), skin, head, [s * .63, -.02, 0], [.6, 1, .9]);
const nose = mesh(new THREE.SphereGeometry(.1, 24, 16), M(0xf0b392, { roughness: .6 }), head, [0, -.06, .6], [1, .9, 1]);
const cheekMat = M(0xf2a3a0, { roughness: .7, transparent: true, opacity: .55 });
for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.12, 20, 14), cheekMat, head, [s * .36, -.16, .48], [1, .6, .4]);
// beanie with cuff and bobble
mesh(new THREE.SphereGeometry(.67, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), beanieMat, head, [0, .48, -.02], [1.0, .7, 1.0]);
mesh(new THREE.TorusGeometry(.62, .1, 14, 48), beanieMat, head, [0, .5, -.02], [.97, .97, 1], [Math.PI / 2 - .08, 0, 0]);
const pom = mesh(new THREE.SphereGeometry(.17, 20, 14), M(0xffffff, { roughness: 1 }), head, [0, 1.0, -.04]);
for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.14, 16, 12), dark, head, [s * .57, .16, .02], [.7, 1, 1]);
// frost shell
const frostMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, transparent: true, opacity: 0, depthWrite: false });
const frost = mesh(new THREE.SphereGeometry(.69, 40, 30, 0, Math.PI * 2, 0, Math.PI / 1.7), frostMat, head, [0, .12, 0], [1, 1, .97]);
frost.castShadow = false;
const icicle = mesh(new THREE.ConeGeometry(.045, .3, 12), new THREE.MeshPhysicalMaterial({ color: 0xcdeeff, roughness: .05, clearcoat: 1, transparent: true, opacity: .85 }), head, [0, -.28, .64], [1, 1, 1], [Math.PI, 0, 0]);
// eyes
const eyes = [], lids = [], irises = [];
for (const s of [-1, 1]) {
  const e = new THREE.Group(); e.position.set(s * .23, .07, .5); head.add(e); eyes.push(e);
  mesh(new THREE.SphereGeometry(.2, 32, 24), M(0xffffff, { roughness: .25 }), e, [0, 0, 0], [1, 1.08, .7]);
  const ir = new THREE.Group(); e.add(ir); irises.push(ir);
  mesh(new THREE.SphereGeometry(.11, 32, 24), M(0x3b8a4a, { roughness: .3 }), ir, [0, 0, .1], [1, 1, .45]);
  mesh(new THREE.SphereGeometry(.065, 24, 16), M(0x0b0f1a, { roughness: .2 }), ir, [0, 0, .135], [1, 1, .4]);
  mesh(new THREE.SphereGeometry(.025, 12, 8), M(0xffffff, { emissive: 0xffffff, emissiveIntensity: .8 }), ir, [.035, .04, .16]);
  lids.push(mesh(new THREE.SphereGeometry(.215, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2), skin, e, [0, 0, 0], [1, 1.1, .78]));
}
const brows = [];
for (const s of [-1, 1]) brows.push(mesh(new THREE.CapsuleGeometry(.04, .2, 6, 12), dark, head, [s * .23, .34, .53], [1, 1, 1], [0, 0, Math.PI / 2]));
const mouthMat = M(0x5a1e16);
const mouthSmile = mesh(new THREE.TorusGeometry(.13, .035, 12, 24, Math.PI), mouthMat, head, [0, -.27, .56], [1, 1, 1], [0, 0, Math.PI]);
const mouthO = mesh(new THREE.SphereGeometry(.1, 24, 16), M(0x4a1410, { roughness: .4 }), head, [0, -.3, .57], [1, 1.3, .45]);
const mouthFlat = mesh(new THREE.CapsuleGeometry(.03, .16, 6, 10), mouthMat, head, [0, -.28, .58], [1, 1, 1], [0, 0, Math.PI / 2]);
const teeth = mesh(roundBox(.22, .08, .05, .02), M(0xffffff, { roughness: .3 }), head, [0, -.29, .585]);
const mustache = mesh(new THREE.CapsuleGeometry(.05, .2, 6, 12), dark, head, [0, -.17, .6], [1, 1, .7], [0, 0, Math.PI / 2]);
const shades = new THREE.Group(); head.add(shades);
const lens = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0a, roughness: .05, metalness: .5, clearcoat: 1 });
for (const s of [-1, 1]) mesh(roundBox(.4, .24, .06, .08), lens, shades, [s * .24, .07, .66]);
mesh(roundBox(.14, .04, .04, .015), lens, shades, [0, .11, .66]);
// arms
const arms = [], armMeshes = [];
for (const s of [-1, 1]) {
  const a = new THREE.Group(); a.position.set(s * .66, 2.05, 0); guy.add(a); arms.push(a);
  armMeshes.push(mesh(new THREE.CapsuleGeometry(.15, .72, 8, 16), jacket, a, [0, -.48, 0]));
  mesh(new THREE.SphereGeometry(.17, 24, 16), M(0x2e2e2e, { roughness: .8 }), a, [0, -.98, 0]); // gloves
}
const [armL, armR] = arms;
// ice block (option B)
const ice = mesh(roundBox(2.2, 3.9, 1.8, .14), new THREE.MeshPhysicalMaterial({ color: 0xcfeeff, roughness: .08, clearcoat: 1, transparent: true, opacity: .42, depthWrite: false }), scene, [0, 1.95, 0]);
ice.castShadow = false;

// ---------- poses & expressions ----------
let mood = 'cold';
if (between(3.0, 5.6)) mood = 'worried'; else if (between(5.6, 8.6)) mood = 'shock';
else if (between(8.6, 11.3)) mood = 'cold'; else if (between(11.3, 13.2)) mood = 'frozen';
else if (between(13.2, 14.8)) mood = 'calm'; else if (between(14.8, 15.6)) mood = 'shock';
else if (between(15.6, 16.2)) mood = 'cold'; else if (between(16.2, 19.6)) mood = 'bliss';
else if (T >= 19.6) mood = 'smug';

// skin colour: cold blue, deepening in option B, back to normal with the heater
let blue = .35;
if (between(8.6, 13.2)) blue = lerp(.35, 1, prog(8.8, 11.3));
if (T >= 13.2) blue = .6 * (1 - prog(15.8, 17.2));
skin.color.copy(skinBase).lerp(skinCold, blue);
nose.material.color.set(0xf0b392).lerp(new THREE.Color(0xe56a6a), T < 15.8 ? .7 : .7 * (1 - prog(15.8, 17))); // red nose in the cold
frostMat.opacity = between(8.6, 13.2) ? .55 * prog(9.6, 11.3) : 0;
frost.visible = frostMat.opacity > .01;
icicle.visible = between(9.8, 13.2); icicle.scale.y = prog(9.8, 11.0) + .01;

const browRot = { cold: .3, worried: .3, shock: .35, frozen: .35, calm: -.1, bliss: -.05, smug: -.15 }[mood];
const browY = { cold: .34, worried: .35, shock: .38, frozen: .38, calm: .32, bliss: .33, smug: .32 }[mood];
brows[0].rotation.z = Math.PI / 2 - browRot; brows[1].rotation.z = Math.PI / 2 + browRot;
brows.forEach(b => b.position.y = browY);
const chatter = (mood === 'cold' || mood === 'worried') && Math.floor(T * 12) % 2 === 0;
teeth.visible = mood === 'cold' || mood === 'worried' || mood === 'frozen';
teeth.scale.y = chatter ? .55 : 1;
mouthSmile.visible = ['calm', 'bliss', 'smug'].includes(mood);
mouthO.visible = mood === 'shock';
mouthFlat.visible = false;
if (mood === 'smug') { mouthSmile.rotation.z = Math.PI - .25; mouthSmile.position.x = .04; }
if (mood === 'bliss') mouthSmile.scale.set(1.2, 1.2, 1);
let lid = 0;
if (mood === 'calm') lid = 1; if (mood === 'bliss') lid = .85; if (mood === 'smug') lid = .25; if (mood === 'cold') lid = .2;
if ((T % 3.1) > 2.95 && !['calm', 'frozen', 'bliss'].includes(mood)) lid = 1;
lids.forEach(l => { l.visible = lid > 0.02; l.rotation.x = lerp(-1.75, -0.05, lid); });
eyes.forEach(e => e.scale.setScalar(mood === 'shock' || mood === 'frozen' ? 1.15 : 1));
shades.visible = T >= 19.6; shades.position.y = T >= 19.6 ? lerp(1.2, 0, prog(19.6, 20.1)) : 0;

// body idle + shiver
const breathe = Math.sin(T * 2.4) * .012; torso.scale.y = 1 + breathe;
head.rotation.z = Math.sin(T * 1.3) * .04;
const shiver = (mood === 'cold' || mood === 'worried') ? 1 : (mood === 'calm' ? .4 : 0);
guy.position.x = Math.sin(T * 55) * .015 * shiver;
armL.rotation.set(-.35, 0, -.05); armR.rotation.set(-.35, 0, .05);   // hugging himself
if (mood === 'smug' || mood === 'bliss') { guy.position.y = Math.abs(Math.sin(T * 4.2)) * .03; head.rotation.z = Math.sin(T * 2.1) * .08; }

// option A: layers pile on, arms stick out, he topples over
puffer.visible = scarf.visible = between(3.3, 8.6);
if (puffer.visible) {
  const lvl = (T >= 4.4 ? 3 : T >= 4.0 ? 2 : T >= 3.6 ? 1 : 0) + 0;
  const pop = 1 + .08 * Math.max(0, 1 - ((T - [3.3, 3.6, 4.0, 4.4][lvl]) / .15));
  const sx = [1.0, 1.18, 1.36, 1.55][lvl] * pop;
  puffer.scale.set(sx, 1 + (sx - 1) * .3, sx);
  scarf.scale.setScalar(1 + (sx - 1) * .6);
  const out = [.3, .55, .8, 1.05][lvl];
  armL.rotation.set(0, 0, -out); armR.rotation.set(0, 0, out);
  arms.forEach((a, j) => a.position.x = (j ? 1 : -1) * .66 * sx);
  armMeshes.forEach(m => m.scale.set(1 + (sx - 1) * .8, 1, 1 + (sx - 1) * .8));
  // tries to bend for the spanner, then tips over sideways
  const bend = Math.sin(clamp((T - 4.8) / .8) * Math.PI) * .18;
  guy.rotation.x = bend;
  const fall = prog(5.7, 6.3);
  guy.rotation.z = fall * Math.PI / 2 * 1.0;
  guy.position.y = fall * .95 + (T > 6.3 ? Math.abs(Math.sin((T - 6.3) * 12)) * .06 * Math.max(0, 1 - (T - 6.3) / .4) : 0);
  if (T > 6.3) legs.forEach((l, j) => l.rotation.x = Math.sin(T * 9 + j * Math.PI) * .35);  // legs flailing
}
spanner.visible = T < 8.6;

// option B: stands stiff, freezes into an ice block
ice.visible = between(11.3, 13.2);
if (ice.visible) { const k = clamp((T - 11.3) / .25); ice.scale.set(k, k, k); }
if (mood === 'frozen') { guy.position.x = 0; head.rotation.z = 0; }

// correct method: hands out towards the heater
if (T >= 16.0 && T < 19.6) {
  const k = prog(16.0, 16.6);
  armR.rotation.set(-1.25 * k, -.5 * k, .1); armL.rotation.set(-1.25 * k, -.3 * k, -.1);
  guy.rotation.y = .45 * k;
}
if (T >= 19.6) { const k = prog(19.6, 20.2); armR.rotation.set(-1.2 * k, 0, .12 + .6 * k); armR.rotation.z += Math.sin(T * 6) * .08 * k; }

// breath puffs while cold
if (mood === 'cold' || mood === 'worried' || mood === 'calm' || (mood === 'shock' && T < 15.6)) {
  for (let i = 0; i < 2; i++) {
    const k = ((T + i * .8) % 1.6) / 1.6;
    const p = mesh(new THREE.SphereGeometry(.1, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .45 * (1 - k) * (k > .05 ? 1 : k / .05), depthWrite: false }), head,
      [Math.sin(k * 5) * .05, -.3 + k * .25, .65 + k * .7], [1 + k * 2.2, 1 + k * 1.6, 1 + k * 2.2]);
    p.castShadow = false;
  }
}

// ---------- camera ----------
const keys = [
  [0, [.3, 3.0, 6.6], [0, 2.7, 0]],
  [3.0, [.1, 3.0, 5.8], [0, 2.75, 0]],
  [3.3, [-.4, 2.7, 9.6], [-.4, 1.9, 0]],
  [5.7, [-.5, 2.6, 9.8], [-.5, 1.8, 0]],
  [6.3, [-1.5, 2.5, 11], [-1.5, 1.4, 0]],
  [8.4, [-1.6, 2.4, 10.6], [-1.6, 1.4, 0]],
  [8.6, [0, 2.9, 7.0], [0, 2.7, 0]],
  [12.9, [0, 3.0, 6.0], [0, 2.75, 0]],
  [13.2, [1.6, 2.6, 9.6], [.9, 1.9, 0]],
  [17.0, [1.4, 2.6, 8.4], [.8, 2.0, 0]],
  [19.6, [.6, 2.1, 7.0], [.1, 2.6, 0]],
  [22.5, [.3, 2.3, 6.0], [0, 2.7, 0]],
];
let i = 0; while (i < keys.length - 1 && T >= keys[i + 1][0]) i++;
const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
const hardCut = [3.3, 8.6, 13.2, 19.6].includes(b[0]);
const kk = (b === a || hardCut) ? 0 : ease((T - a[0]) / (b[0] - a[0]));
const cam = new THREE.PerspectiveCamera(34, W / H, .1, 120);
cam.position.set(...a[1].map((v, j) => lerp(v, b[1][j], kk)));
cam.lookAt(new THREE.Vector3(...a[2].map((v, j) => lerp(v, b[2][j], kk))));

r.render(scene, cam);
document.title = 'rendered';
