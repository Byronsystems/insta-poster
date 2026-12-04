// Orion "Workshop Survival Series" module 3 (big cold unit / Arcotherm FIRE radiant heater) 3D scene. Renders one frame at time T (seconds, from location.hash).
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


// pallet racking on the right
const rackMat = M(0xe86a1c, { roughness: .5 }), rackBlue = M(0x2b5fa8, { roughness: .5 });
for (const x of [6.2, 9.0]) for (const z of [-4.2, -2.8]) mesh(new THREE.BoxGeometry(.12, 4.6, .12), rackBlue, scene, [x, 2.3, z]);
for (const y of [.15, 1.6, 3.05]) for (const z of [-4.2, -2.8]) mesh(new THREE.BoxGeometry(2.9, .14, .1), rackMat, scene, [7.6, y + .5, z]);
for (const y of [.65, 2.1, 3.55]) for (let i = 0; i < 3; i++) {
  mesh(new THREE.BoxGeometry(.8, .12, 1.2), M(0xb8864f), scene, [6.75 + i * .9, y + .06, -3.5]);
  mesh(new THREE.BoxGeometry(.75, .5 + (i % 2) * .25, 1.0), M(0xc99a62, { roughness: .85 }), scene, [6.75 + i * .9, y + .4 + (i % 2) * .12, -3.5]);
}

// ---------- props ----------
// crate + kettle (option A)
const kettleGrp = new THREE.Group(); scene.add(kettleGrp); kettleGrp.visible = between(3.3, 8.6);
mesh(new THREE.BoxGeometry(.7, .7, .7), M(0xb8864f, { roughness: .8 }), kettleGrp, [0, .35, .55]);
const kettleMat = new THREE.MeshPhysicalMaterial({ color: 0xd8dde3, metalness: .8, roughness: .2, clearcoat: .6 });
mesh(new THREE.CylinderGeometry(.16, .2, .32, 32), kettleMat, kettleGrp, [0, .86, .55]);
mesh(new THREE.SphereGeometry(.16, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), kettleMat, kettleGrp, [0, 1.02, .55]);
mesh(new THREE.TorusGeometry(.12, .025, 10, 24, Math.PI), M(0x222222), kettleGrp, [0, 1.1, .55]);
mesh(new THREE.CylinderGeometry(.03, .05, .22, 12), kettleMat, kettleGrp, [.2, .95, .55], [1, 1, 1], [0, 0, -1.0]);
const kLight = mesh(new THREE.SphereGeometry(.025, 10, 8), M(0x333333, { emissive: 0xff3b1f, emissiveIntensity: T < 6.0 ? 2 : 0 }), kettleGrp, [0, .78, .72]);
if (between(3.3, 6.1)) for (let i = 0; i < 4; i++) {
  const k = ((T * .9 + i / 4) % 1);
  const st = mesh(new THREE.SphereGeometry(.09, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .55 * (1 - k), depthWrite: false }), kettleGrp,
    [.3 + k * .25 + Math.sin(k * 6 + i) * .05, 1.05 + k * 1.1, .55], [1 + k * 2, 1 + k * 2, 1 + k * 2]);
  st.castShadow = false;
}
// tiny fan heater (option B)
const tiny = new THREE.Group(); scene.add(tiny); tiny.visible = between(8.6, 13.2);
tiny.position.set(0, 0, 1.1); tiny.scale.setScalar(.38);
mesh(new THREE.CylinderGeometry(.42, .42, .78, 32), M(0x1a1b1e, { metalness: .5, roughness: .35 }), tiny, [0, .62, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
mesh(new THREE.CircleGeometry(.36, 32), M(0x2a2a2a, { emissive: 0xff5a1a, emissiveIntensity: 1.6 }), tiny, [0, .62, .4]);
for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(.4, .035, 8, 24, Math.PI), M(0xf5c518), tiny, [s * .5, .5, 0], [1, 1, 1], [0, Math.PI / 2, 0]);
if (tiny.visible) { const tl = new THREE.PointLight(0xff8a3d, 1.2, 0, 2); tl.position.set(0, .4, 1.4); scene.add(tl); }

// Arcotherm FIRE-style radiant heater (correct method)
const fire = new THREE.Group(); scene.add(fire);
const redPaint = new THREE.MeshPhysicalMaterial({ color: 0xc8231f, roughness: .3, metalness: .3, clearcoat: .7 });
const darkM = M(0x1b1c1f, { roughness: .5 });
mesh(roundBox(.75, .95, 1.1, .06), redPaint, fire, [0, .95, -.1]);
mesh(roundBox(.62, .3, .7, .08), darkM, fire, [0, .42, -.15]);
for (const s of [-1, 1]) {
  mesh(new THREE.CylinderGeometry(.26, .26, .1, 32), darkM, fire, [s * .43, .26, -.35], [1, 1, 1], [0, 0, Math.PI / 2]);
  mesh(new THREE.CylinderGeometry(.12, .12, .11, 20), M(0x9aa0a8, { metalness: .6 }), fire, [s * .43, .26, -.35], [1, 1, 1], [0, 0, Math.PI / 2]);
}
const hpath2 = new THREE.CatmullRomCurve3([new THREE.Vector3(-.35, 1.4, -.65), new THREE.Vector3(-.35, 1.55, -1.1), new THREE.Vector3(0, 1.6, -1.2), new THREE.Vector3(.35, 1.55, -1.1), new THREE.Vector3(.35, 1.4, -.65)]);
mesh(new THREE.TubeGeometry(hpath2, 40, .03, 8), darkM, fire);
// radiant head: drum + big round grille, glowing behind
const headG = new THREE.Group(); headG.position.set(0, 1.25, .55); headG.rotation.x = -.12; fire.add(headG);
mesh(new THREE.CylinderGeometry(.42, .5, .45, 40, 1, true), darkM, headG, [0, 0, -.1], [1, 1, 1], [Math.PI / 2, 0, 0]).material.side = THREE.DoubleSide;
const glowMat = M(0x3a1a10, { emissive: 0xff4a12, emissiveIntensity: 0, roughness: .6 });
mesh(new THREE.CircleGeometry(.5, 40), glowMat, headG, [0, 0, .08]);
const grilleTex = canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(200,205,212,1)'; c.lineWidth = 3; for (let i = 0; i < w; i += 14) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } });
mesh(new THREE.CircleGeometry(.5, 40), new THREE.MeshStandardMaterial({ map: grilleTex, transparent: true, metalness: .6, roughness: .3 }), headG, [0, 0, .13]);
mesh(new THREE.TorusGeometry(.5, .04, 10, 48), M(0xbfc4ca, { metalness: .7, roughness: .3 }), headG, [0, 0, .13]);
mesh(new THREE.BoxGeometry(.6, .06, .05), M(0xbfc4ca, { metalness: .7 }), headG, [0, 0, .17]);
const fLabel = canvasTex(256, 96, (c) => { c.fillStyle = '#c8231f'; c.fillRect(0, 0, 256, 96); c.fillStyle = '#fff'; c.font = 'italic bold 56px sans-serif'; c.fillText('FIRE 45', 18, 66); });
for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(.5, .19), new THREE.MeshStandardMaterial({ map: fLabel, roughness: .4 }), fire, [s * .38, 1.2, -.2], [1, 1, 1], [0, s * Math.PI / 2, 0]);
const FX = 2.5, FZ = 1.3;
fire.position.set(FX, 0, FZ); fire.rotation.y = -Math.PI / 2 - .35;
fire.visible = T >= 14.8 && T < 22.5;
if (between(14.8, 15.5)) {
  const k = clamp((T - 14.8) / .45);
  fire.position.y = k < 1 ? 6 * (1 - k * k) : Math.abs(Math.sin((T - 15.25) * 14)) * .12 * (1 - (T - 15.25) / .25);
}
glowMat.emissiveIntensity = 2.8 * heatOn * (.92 + .08 * Math.sin(T * 7));
if (heatOn > 0 && fire.visible) {
  const pl = new THREE.PointLight(0xff7a33, 26 * heatOn, 0, 2); pl.position.set(FX - 1.0, 1.4, FZ - .3); scene.add(pl);
  const glow = new THREE.PointLight(0xffa45c, 8 * heatOn, 0, 2); glow.position.set(0, 2.6, 2.0); scene.add(glow);
  for (let i = 0; i < 5; i++) {
    const k = ((T * .6 + i / 5) % 1);
    const w = mesh(new THREE.TorusGeometry(.4 + k * 1.1, .03, 8, 48), new THREE.MeshBasicMaterial({ color: 0xff7a33, transparent: true, opacity: .5 * (1 - k) * heatOn }), scene,
      [lerp(FX - .5, -.4, k), 1.2 + k * .5, lerp(FZ - .2, .2, k)], [1, 1, 1], [0, fire.rotation.y + Math.PI / 2, 0]);
    w.castShadow = false;
  }
}
// deckchair (correct method payoff)
const chair = new THREE.Group(); scene.add(chair); chair.visible = false;
chair.position.set(0, 0, .15);
const stripes = canvasTex(256, 256, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = ['#e5484d', '#ffffff', '#2f7fd0', '#ffffff'][i % 4]; c.fillRect(i * 32, 0, 32, 256); } });
const wood2 = M(0xb88a5a, { roughness: .7 });
mesh(new THREE.PlaneGeometry(.9, 1.5), new THREE.MeshStandardMaterial({ map: stripes, side: THREE.DoubleSide, roughness: .8 }), chair, [0, .75, -.15], [1, 1, 1], [-.95, 0, 0]).castShadow = false;
for (const s of [-1, 1]) {
  mesh(new THREE.BoxGeometry(.05, .05, 1.7), wood2, chair, [s * .47, .78, -.15], [1, 1, 1], [-.95 + Math.PI / 2, 0, 0]);
  mesh(new THREE.BoxGeometry(.05, .05, 1.0), wood2, chair, [s * .47, .4, .25], [1, 1, 1], [.75, 0, 0]);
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

// ---------- poses & expressions ----------
let mood = 'cold';
if (between(3.3, 6.1)) mood = 'bliss'; else if (between(6.1, 8.6)) mood = 'sad';
else if (between(8.6, 13.2)) mood = 'cold';
else if (between(13.2, 14.8)) mood = 'calm'; else if (between(14.8, 15.6)) mood = 'shock';
else if (between(15.6, 16.3)) mood = 'cold'; else if (between(16.3, 19.6)) mood = 'bliss';
else if (T >= 19.6) mood = 'smug';

let blue = .4;
if (between(3.3, 6.1)) blue = .15; if (between(6.1, 8.6)) blue = lerp(.15, .5, prog(6.1, 7.5));
if (between(8.6, 13.2)) blue = .6;
if (T >= 13.2) blue = .55 * (1 - prog(15.8, 17.0));
skin.color.copy(skinBase).lerp(skinCold, blue);
nose.material.color.set(0xf0b392).lerp(new THREE.Color(0xe56a6a), T < 15.8 ? .7 : .7 * (1 - prog(15.8, 17)));
frost.visible = false; icicle.visible = false; puffer.visible = false; scarf.visible = false;

const browRot = { cold: .3, sad: -.35, calm: -.1, shock: .35, bliss: -.05, smug: -.15 }[mood];
const browY = { cold: .34, sad: .32, calm: .32, shock: .38, bliss: .33, smug: .32 }[mood];
brows[0].rotation.z = Math.PI / 2 - browRot; brows[1].rotation.z = Math.PI / 2 + browRot;
brows.forEach(b => b.position.y = browY);
const chatter = mood === 'cold' && Math.floor(T * 12) % 2 === 0;
teeth.visible = mood === 'cold'; teeth.scale.y = chatter ? .55 : 1;
mouthSmile.visible = ['calm', 'bliss', 'smug'].includes(mood);
mouthO.visible = mood === 'shock';
mouthFlat.visible = false;
if (mood === 'sad') { mouthSmile.visible = true; mouthSmile.rotation.z = 0; mouthSmile.position.y = -.36; mouthSmile.scale.set(.9, .7, 1); }
if (mood === 'smug') { mouthSmile.rotation.z = Math.PI - .25; mouthSmile.position.x = .04; }
if (mood === 'bliss') mouthSmile.scale.set(1.2, 1.2, 1);
let lid = 0;
if (mood === 'calm') lid = 1; if (mood === 'bliss') lid = .85; if (mood === 'smug') lid = .25; if (mood === 'cold') lid = .2; if (mood === 'sad') lid = .55;
if ((T % 3.1) > 2.95 && !['calm', 'bliss'].includes(mood)) lid = 1;
lids.forEach(l => { l.visible = lid > 0.02; l.rotation.x = lerp(-1.75, -0.05, lid); });
eyes.forEach(e => e.scale.setScalar(mood === 'shock' ? 1.15 : 1));
const shadesOn = T >= 16.6;
shades.visible = shadesOn; shades.position.y = shadesOn ? lerp(1.2, 0, prog(16.6, 17.0)) : 0;

const breathe = Math.sin(T * 2.4) * .012; torso.scale.y = 1 + breathe;
head.rotation.z = Math.sin(T * 1.3) * .04;
const shiver = mood === 'cold' ? 1 : 0;
armL.rotation.set(-.35, 0, -.05); armR.rotation.set(-.35, 0, .05);
if (mood === 'bliss' || mood === 'smug') { head.rotation.z = Math.sin(T * 2.1) * .08; }
if (mood === 'sad') head.rotation.x = .15 * prog(6.1, 6.6);
if (between(3.3, 6.1)) { armL.rotation.set(-1.1, -.3, -.1); armR.rotation.set(-1.1, .3, .1); }   // warming hands at the kettle
if (T >= 19.6) { const k = prog(19.6, 20.2); armR.rotation.set(-1.2 * k, 0, .12 + .6 * k); armR.rotation.z += Math.sin(T * 6) * .08 * k; }

// breath while cold
if (mood === 'cold' || mood === 'calm' || mood === 'sad') {
  for (let i = 0; i < 2; i++) {
    const k = ((T + i * .8) % 1.6) / 1.6;
    mesh(new THREE.SphereGeometry(.1, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .45 * (1 - k) * (k > .05 ? 1 : k / .05), depthWrite: false }), head,
      [Math.sin(k * 5) * .05, -.3 + k * .25, .65 + k * .7], [1 + k * 2.2, 1 + k * 1.6, 1 + k * 2.2]).castShadow = false;
  }
}

// ---------- the team: place main guy, then clone two coworkers ----------
let P;   // [x, z, rotY] for main, coworker 1, coworker 2
if (T < 3.3) P = [[0, 0, 0], [-1.6, -.3, .15], [1.6, -.3, -.15]];
else if (T < 8.6) P = [[0, -.35, 0], [-.95, .55, 1.25], [.95, .55, -1.25]];          // huddle round the kettle
else if (T < 13.2) P = [[0, 0, 0], [-.85, .05, .1], [.85, .05, -.1]];               // crammed round the tiny heater
else P = [[-.2, 0, -.25], [-1.3, -.5, .2], [.8, -1.1, -.4]];
const sitting = false;
guy.position.set(P[0][0] + Math.sin(T * 55) * .015 * shiver, 0, P[0][1]); guy.rotation.y = P[0][2];
if (sitting) {
  const k = prog(16.6, 16.9);
  guy.position.y = -.42 * k; guy.position.z = P[0][1] + .1 * k;
  legs.forEach(l => l.rotation.x = -1.35 * k);
  torso.rotation.x = -.35 * k; head.rotation.x = -.15 * k;
  armL.rotation.set(-.2, 0, -.5 * k); armR.rotation.set(-.2, 0, .5 * k);
  chair.position.set(P[0][0], 0, P[0][1] - .35); chair.rotation.y = P[0][2] + Math.PI;
}
guy.updateMatrixWorld(true);
const coBeanies = [M(0x2f9e5b, { roughness: .9 }), M(0xf2b632, { roughness: .9 })];
const coJackets = [M(0x5a3d2b, { roughness: .75 }), M(0x3c4a5c, { roughness: .75 })];
for (let c = 1; c <= 2; c++) {
  if (sitting && c === 1) { legs.forEach(l => l.rotation.x = 0); torso.rotation.x = 0; head.rotation.x = 0; }
  const co = guy.clone(true);
  co.traverse(o => { if (o.material === beanieMat) o.material = coBeanies[c - 1]; if (o.material === jacket) o.material = coJackets[c - 1]; });
  co.position.set(P[c][0] + Math.sin(T * 50 + c) * .015 * shiver, 0, P[c][1]); co.rotation.set(0, P[c][2], 0);
  if (mood === 'bliss' || mood === 'smug') co.position.y = Math.abs(Math.sin(T * 4.2 + c * 1.3)) * .05;
  if (T >= 16.6 && T < 19.6) {   // coworkers wave and dance in the heat
    const arm = co.children.filter(o => o.isGroup && Math.abs(o.position.y - 2.05) < .01);
    arm.forEach((a, j) => a.rotation.set(0, 0, (j ? 1 : -1) * (2.3 + Math.sin(T * 6 + c) * .3)));
  }
  scene.add(co);
}

// ---------- camera ----------
const keys = [
  [0, [0, 2.9, 9.8], [0, 1.95, -.2], 40],
  [3.0, [0, 2.9, 9.0], [0, 2.0, -.2], 40],
  [3.3, [.4, 3.5, 8.4], [0, 2.0, .1]],
  [8.4, [.3, 3.4, 7.6], [0, 2.05, .1]],
  [8.6, [0, 2.7, 7.6], [0, 1.9, .3]],
  [10.2, [0, 2.7, 7.2], [0, 1.9, .3]],
  [12.9, [.4, 7.5, 17.5], [0, 1.6, -.5], 44],
  [13.2, [1.2, 2.9, 11.0], [.6, 1.9, -.3], 40],
  [17.0, [1.1, 2.8, 10.2], [.6, 1.8, -.3], 40],
  [19.6, [.8, 2.2, 7.4], [.2, 2.1, 0]],
  [22.5, [.6, 2.4, 6.4], [.2, 2.3, 0]],
];
let i = 0; while (i < keys.length - 1 && T >= keys[i + 1][0]) i++;
const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
const hardCut = [3.3, 8.6, 13.2, 19.6].includes(b[0]);
const kk = (b === a || hardCut) ? 0 : ease((T - a[0]) / (b[0] - a[0]));
const cam = new THREE.PerspectiveCamera(lerp(a[3] || 34, b[3] || 34, kk), W / H, .1, 160);
cam.position.set(...a[1].map((v, j) => lerp(v, b[1][j], kk)));
cam.lookAt(new THREE.Vector3(...a[2].map((v, j) => lerp(v, b[2][j], kk))));

r.render(scene, cam);
document.title = 'rendered';
