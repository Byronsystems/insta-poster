// Orion "Workshop Survival Series" module 2 (flat tyre / ABAC compressor) 3D scene. Renders one frame at time T (seconds, from location.hash).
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
const heatOn = .35; // mild, neutral workshop light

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


// ---------- car with a flat tyre ----------
const car = new THREE.Group(); car.position.set(-1.8, 0, -1.6); car.rotation.y = -1.2; scene.add(car);
const paint = new THREE.MeshPhysicalMaterial({ color: 0x2f6fd6, roughness: .25, metalness: .15, clearcoat: 1, clearcoatRoughness: .08 });
const body2 = new THREE.Group(); car.add(body2);
mesh(roundBox(3.4, .75, 1.6, .22), paint, body2, [0, .72, 0]);
mesh(roundBox(2.0, .7, 1.45, .25), paint, body2, [-.15, 1.35, 0]);
const glass = new THREE.MeshPhysicalMaterial({ color: 0x9fd4ff, roughness: .05, metalness: .1, clearcoat: 1 });
mesh(roundBox(2.02, .5, 1.47, .2), glass, body2, [-.15, 1.38, 0], [1, 1, 1.002]);
mesh(roundBox(1.9, .16, 1.38, .07), paint, body2, [-.15, 1.67, 0]);
mesh(new THREE.SphereGeometry(.1, 16, 12), M(0xfff6c8, { emissive: 0xfff2a0, emissiveIntensity: .6 }), body2, [1.68, .85, .5]);
mesh(new THREE.SphereGeometry(.1, 16, 12), M(0xfff6c8, { emissive: 0xfff2a0, emissiveIntensity: .6 }), body2, [1.68, .85, -.5]);
const tyreM = M(0x1d1d1f, { roughness: .8 }), hubM = M(0xc8ccd2, { metalness: .8, roughness: .3 });
let flatTyre, flatHub;
for (const [x, z] of [[-1.05, .78], [1.05, .78], [-1.05, -.78], [1.05, -.78]]) {
  const t = mesh(new THREE.CylinderGeometry(.38, .38, .3, 32), tyreM, car, [x, .38, z], [1, 1, 1], [Math.PI / 2, 0, 0]);
  const h = mesh(new THREE.CylinderGeometry(.2, .2, .32, 24), hubM, car, [x, .38, z], [1, 1, 1], [Math.PI / 2, 0, 0]);
  if (x > 0 && z < 0) { flatTyre = t; flatHub = h; }
}
// inflation: 0 = flat, 1 = full
let infl = 0;
if (between(8.6, 13.2)) infl = .15 * prog(9.0, 12.4);
if (T >= 13.2) infl = .15 + .85 * prog(15.9, 16.6);
const sq = lerp(.55, 1, infl);
flatTyre.scale.set(lerp(1.15, 1, infl), 1, sq); flatTyre.position.y = .38 * sq; flatHub.position.y = .38 * lerp(.78, 1, infl);
body2.rotation.x = -.05 * (1 - infl); body2.rotation.z = -.04 * (1 - infl); body2.position.y = -.08 * (1 - infl);
if (between(16.5, 17.2)) body2.position.y += Math.abs(Math.sin((T - 16.5) * 13)) * .07 * (1 - (T - 16.5) / .7);
car.updateMatrixWorld(true);
const valve = car.localToWorld(new THREE.Vector3(1.05, .38 * sq, -.78 - .17));

// ---------- ABAC-style compressor ----------
const LABEL_U = parseFloat(new URLSearchParams(location.search).get('u') || '380');
const comp = new THREE.Group(); scene.add(comp);
const abacBlue = new THREE.MeshPhysicalMaterial({ color: 0x1f5fd1, roughness: .3, metalness: .2, clearcoat: .8 });
const cBlack = M(0x18191c, { roughness: .45 });
const tankLabel = canvasTex(1024, 512, (c, w, h) => {
  c.fillStyle = '#1f5fd1'; c.fillRect(0, 0, w, h);
  c.save(); c.translate(LABEL_U, h / 2); c.rotate(Math.PI / 2); c.fillStyle = '#ffffff';
  for (let i = 0; i < 6; i++) c.fillRect(-200 + i * 14, -40, 7, 70);
  c.font = 'italic 900 104px sans-serif'; c.textAlign = 'left'; c.fillText('ABAC', -100, 28);
  c.font = 'bold 50px sans-serif'; c.fillText('24', 190, 10); c.restore();
});
const tank = mesh(new THREE.CylinderGeometry(.34, .34, 1.0, 40), new THREE.MeshPhysicalMaterial({ map: tankLabel, roughness: .3, metalness: .2, clearcoat: .8 }), comp, [0, .52, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
tank.rotation.order = 'ZYX'; tank.rotation.set(0, Math.PI / 2, Math.PI / 2);
for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.34, 32, 16), abacBlue, comp, [s * .5, .52, 0], [.35, 1, 1]);
mesh(roundBox(.78, .48, .55, .14), cBlack, comp, [-.08, 1.08, 0]);
mesh(new THREE.CylinderGeometry(.11, .11, .06, 24), M(0x2a2b30), comp, [-.3, 1.2, .28], [1, 1, 1], [Math.PI / 2, 0, 0]);
mesh(roundBox(.18, .26, .2, .03), cBlack, comp, [.42, 1.0, .05]);
for (const x of [.36, .52]) {
  mesh(new THREE.CylinderGeometry(.07, .07, .05, 24), M(0xd9dde2, { metalness: .7, roughness: .3 }), comp, [x, .86, .22], [1, 1, 1], [Math.PI / 2, 0, 0]);
  mesh(new THREE.CircleGeometry(.055, 24), M(0xffffff, { roughness: .3 }), comp, [x, .86, .25]);
}
mesh(new THREE.CylinderGeometry(.06, .06, .08, 16), M(0xe0302a, { roughness: .4 }), comp, [.45, 1.2, .1]);
const hpath = new THREE.CatmullRomCurve3([new THREE.Vector3(.5, .7, 0), new THREE.Vector3(.78, 1.0, 0), new THREE.Vector3(.95, 1.55, 0)]);
mesh(new THREE.TubeGeometry(hpath, 30, .035, 10), abacBlue, comp);
for (const s of [-1, 1]) {
  mesh(new THREE.CylinderGeometry(.17, .17, .1, 28), cBlack, comp, [-.35, .17, s * .3], [1, 1, 1], [Math.PI / 2, 0, 0]);
  mesh(new THREE.CylinderGeometry(.07, .07, .11, 16), M(0x9aa0a8, { metalness: .6 }), comp, [-.35, .17, s * .3], [1, 1, 1], [Math.PI / 2, 0, 0]);
}
mesh(new THREE.CylinderGeometry(.03, .03, .3, 10), abacBlue, comp, [.4, .17, 0]);
const CX = 2.0, CZ = -.7;
comp.position.set(CX, 0, CZ); comp.rotation.y = -.35;
comp.visible = T >= 14.8 && T < 22.5;
if (between(14.8, 15.5)) {
  const k = clamp((T - 14.8) / .45);
  comp.position.y = k < 1 ? 6 * (1 - k * k) : Math.abs(Math.sin((T - 15.25) * 14)) * .12 * (1 - (T - 15.25) / .25);
}
// air hose from compressor to the tyre
if (T >= 15.5 && T < 22.5) {
  const k = prog(15.5, 15.9);
  comp.updateMatrixWorld(true);
  const out = comp.localToWorld(new THREE.Vector3(.52, .86, .26));
  const pts = [out, new THREE.Vector3(out.x - .3, .05, out.z + .5), new THREE.Vector3(.6, .04, -.6), new THREE.Vector3(valve.x + .4, .05, valve.z + .2), valve.clone()];
  const curve = new THREE.CatmullRomCurve3(pts);
  const n = Math.max(2, Math.floor(60 * k));
  const sub = new THREE.CatmullRomCurve3(curve.getPoints(60).slice(0, n + 1));
  mesh(new THREE.TubeGeometry(sub, 60, .03, 8), M(0xf5c518, { roughness: .5 }), scene);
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

// foot pump (option B)
const pump = new THREE.Group(); scene.add(pump); pump.visible = between(8.6, 13.2);
mesh(roundBox(.5, .12, .3, .04), M(0xe0302a, { roughness: .4 }), pump, [0, .06, 0]);
const pedal = mesh(roundBox(.42, .06, .26, .03), M(0x222222), pump, [0, .2, 0]);
pump.position.set(-.05, 0, 1.1);
if (pump.visible) {
  const pp = [new THREE.Vector3(-.3, .08, 1.1), new THREE.Vector3(-.7, .04, .4), new THREE.Vector3(valve.x + .3, .05, valve.z + .2), valve.clone()];
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pp), 40, .025, 8), M(0x222222), scene);
}

// ---------- poses & expressions ----------
guy.position.set(.6, 0, .4); guy.rotation.order = 'YXZ'; guy.rotation.y = -.3;
let mood = 'flat';
if (T < 3) mood = 'worried';
else if (between(3.0, 5.4)) mood = 'puff'; else if (between(5.4, 5.8)) mood = 'dizzy';
else if (between(5.8, 8.6)) mood = 'out';
else if (between(8.6, 11.0)) mood = 'flat'; else if (between(11.0, 13.2)) mood = 'sad';
else if (between(13.2, 14.8)) mood = 'calm'; else if (between(14.8, 15.6)) mood = 'shock';
else if (between(15.6, 19.6)) mood = 'happy'; else mood = 'smug';

const red = new THREE.Color(0xf07a6a);
skin.color.copy(skinBase);
if (mood === 'puff') skin.color.lerp(red, prog(3.6, 5.2) * .7);
if (mood === 'dizzy' || mood === 'out') skin.color.lerp(new THREE.Color(0xc9d9b0), .45);
nose.material.color.set(0xf0b392);
icicle.visible = false; frost.visible = false; puffer.visible = false; scarf.visible = false;

const browRot = { worried: .3, puff: -.25, dizzy: .3, out: 0, flat: 0, sad: -.35, calm: -.1, shock: .35, happy: .1, smug: -.15 }[mood];
const browY = { worried: .35, puff: .31, dizzy: .35, out: .33, flat: .33, sad: .32, calm: .32, shock: .38, happy: .35, smug: .32 }[mood];
brows[0].rotation.z = Math.PI / 2 - browRot; brows[1].rotation.z = Math.PI / 2 + browRot;
brows.forEach(b => b.position.y = browY);
teeth.visible = false;
mouthSmile.visible = ['calm', 'happy', 'smug'].includes(mood);
mouthO.visible = mood === 'shock' || mood === 'dizzy' || mood === 'out';
mouthFlat.visible = mood === 'flat' || mood === 'worried';
if (mood === 'puff') { mouthO.visible = true; mouthO.scale.set(.45, .45, .45); }
if (mood === 'sad') { mouthSmile.visible = true; mouthSmile.rotation.z = 0; mouthSmile.position.y = -.36; mouthSmile.scale.set(.9, .7, 1); }
if (mood === 'smug') { mouthSmile.rotation.z = Math.PI - .25; mouthSmile.position.x = .04; }
// cheeks puff up while blowing
const puffK = mood === 'puff' ? prog(3.3, 4.0) * (1 + .06 * Math.sin(T * 10)) : 0;
head.children.forEach(c => { if (c.material === cheekMat) c.scale.set(1 + puffK * 1.6, .6 + puffK * 1.1, .4 + puffK * 1.4); });
head.scale.set(1 + puffK * .1, 1, 1);
let lid = 0;
if (mood === 'calm') lid = 1; if (mood === 'sad') lid = .6; if (mood === 'smug') lid = .25; if (mood === 'out') lid = 1; if (mood === 'puff') lid = .35 * puffK;
if ((T % 3.1) > 2.95 && !['calm', 'out', 'puff'].includes(mood)) lid = 1;
lids.forEach(l => { l.visible = lid > 0.02; l.rotation.x = lerp(-1.75, -0.05, lid); });
eyes.forEach(e => e.scale.setScalar(mood === 'shock' || mood === 'dizzy' ? 1.15 : 1));
// dizzy spinning eyes
if (mood === 'dizzy') irises.forEach((ir, j) => ir.position.set(Math.cos(T * 18 + j * 3) * .05, Math.sin(T * 18 + j * 3) * .05, 0));
shades.visible = T >= 19.6; shades.position.y = T >= 19.6 ? lerp(1.2, 0, prog(19.6, 20.1)) : 0;

const breathe = Math.sin(T * 2.4) * .012; torso.scale.y = 1 + breathe;
head.rotation.z = Math.sin(T * 1.3) * .04;
armL.rotation.set(0, 0, -.12); armR.rotation.set(0, 0, .12);
if (mood === 'happy' || mood === 'smug') { guy.position.y = Math.abs(Math.sin(T * 4.2)) * .04; head.rotation.z = Math.sin(T * 2.1) * .08; }
if (mood === 'worried') { head.rotation.y = -.35; }

// option A: hose to the mouth, blowing, then faints backwards
if (between(3.0, 8.6)) {
  armR.rotation.set(-2.0, 0, -.55);
  if (mood === 'dizzy' || mood === 'out') head.rotation.z = Math.sin(T * 7) * .18;
  const fall = prog(5.7, 6.25);
  guy.rotation.x = -fall * Math.PI / 2; guy.position.y = fall * .62;
  if (fall > .1) armR.rotation.set(-2.6 * (1 - fall) - .2, 0, .4);
  if (fall > .1) armL.rotation.set(-.2, 0, -.6);
  guy.updateMatrixWorld(true);
  if (T < 5.75) {
    const mouth = head.localToWorld(new THREE.Vector3(0, -.3, .66));
    const hp = [valve.clone(), new THREE.Vector3(valve.x + .5, .04, valve.z + .4), new THREE.Vector3(mouth.x - .2, .6, mouth.z + .4), new THREE.Vector3(mouth.x - .05, mouth.y - .3, mouth.z + .15), mouth];
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp), 50, .03, 8), M(0x222222), scene);
  }
  // stars circling his head once he's out
  if (T > 6.2) for (let i = 0; i < 4; i++) {
    const a = T * 4 + i * Math.PI / 2, hpw = head.localToWorld(new THREE.Vector3(0, 0, 0));
    const st = mesh(new THREE.OctahedronGeometry(.11), M(0xffd23f, { emissive: 0xffb000, emissiveIntensity: .6 }), scene, [hpw.x + Math.cos(a) * .7, hpw.y + .7 + Math.sin(a * 2) * .05, hpw.z + Math.sin(a) * .45], [1, 1, 1], [a, a, 0]);
    st.castShadow = false;
  }
}
// option B: pumping with the left foot, getting tired
if (pump.visible) {
  const rate = T < 11 ? 9 : 4.5;
  const p = (Math.sin(T * rate) + 1) / 2;
  legs[0].rotation.x = -.55 * p; legs[0].position.y = 1.0 + .12 * p;
  pedal.position.y = .2 - .1 * (1 - p);
  armL.rotation.set(0, 0, -.7); armR.rotation.set(0, 0, .7);   // hands on hips
  if (mood === 'sad') { head.rotation.x = .25 * prog(11, 11.6); torso.rotation.x = .12 * prog(11, 11.6); }
  // sweat drops
  for (let i = 0; i < 3; i++) {
    const k = ((T * 1.2 + i / 3) % 1);
    const d = mesh(new THREE.SphereGeometry(.05, 12, 8), new THREE.MeshPhysicalMaterial({ color: 0x9fd8ff, roughness: .05, clearcoat: 1, transparent: true, opacity: .9 * (1 - k) }), head,
      [(i - 1) * .45, .3 - k * .9, .45], [1, 1.4, 1]);
    d.castShadow = false;
  }
}
// correct method: celebrate
if (T >= 16.6 && T < 19.6) { const k = prog(16.6, 17.0); armR.rotation.set(0, 0, .12 + 2.4 * k); armL.rotation.set(0, 0, -.12 - 2.4 * k); }
if (T >= 19.6) { const k = prog(19.6, 20.2); armR.rotation.set(-1.2 * k, 0, .12 + .6 * k); armR.rotation.z += Math.sin(T * 6) * .08 * k; }
if (between(13.2, 16.6)) head.rotation.y = .25 * prog(15.3, 15.8);   // glances at the compressor

// ---------- camera ----------
const keys = [
  [0, [2.1, 1.5, -2.5], [-.8, .45, -.95], 40],
  [1.5, [1.8, 1.35, -2.35], [-.8, .42, -.95], 40],
  [1.6, [-0.30, 2.8, 10.4], [-0.70, 1.7, -.8], 40],
  [3.0, [-0.30, 2.8, 9.6], [-0.70, 1.75, -.8], 40],
  [3.3, [1.20, 3.0, 6.6], [0.30, 2.75, .2]],
  [5.6, [1.20, 3.0, 6.2], [0.30, 2.75, .2]],
  [5.8, [1.60, 3.8, 6.4], [1.00, .9, -1.2], 40],
  [8.4, [1.60, 3.6, 6.0], [1.00, .9, -1.2], 40],
  [8.6, [0.70, 2.6, 8.6], [0.30, 2.1, 0]],
  [12.9, [0.70, 2.6, 7.8], [0.40, 2.2, 0]],
  [13.2, [1.60, 2.8, 10.2], [0.90, 1.8, -.6], 40],
  [17.0, [1.50, 2.8, 9.4], [0.90, 1.9, -.6], 40],
  [19.6, [0.90, 2.2, 7.2], [0.60, 2.6, .2]],
  [22.5, [0.70, 2.4, 6.2], [0.60, 2.7, .2]],
];
let i = 0; while (i < keys.length - 1 && T >= keys[i + 1][0]) i++;
const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
const hardCut = [1.6, 3.3, 5.8, 8.6, 13.2, 19.6].includes(b[0]);
const kk = (b === a || hardCut) ? 0 : ease((T - a[0]) / (b[0] - a[0]));
const cam = new THREE.PerspectiveCamera(lerp(a[3] || 34, b[3] || 34, hardCut ? 0 : kk), W / H, .1, 120);
cam.position.set(...a[1].map((v, j) => lerp(v, b[1][j], kk)));
cam.lookAt(new THREE.Vector3(...a[2].map((v, j) => lerp(v, b[2][j], kk))));

r.render(scene, cam);
document.title = 'rendered';
