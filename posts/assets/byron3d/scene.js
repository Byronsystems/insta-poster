// Byron "Business Safety Series" 3D scene. Renders one frame at time T (seconds, from location.hash).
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
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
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

// ---------- scene, sky, lights ----------
const scene = new THREE.Scene();
const cv = document.createElement('canvas'); cv.width = 2; cv.height = 256;
const cx = cv.getContext('2d'); const gr = cx.createLinearGradient(0, 0, 0, 256);
gr.addColorStop(0, '#7fb8e6'); gr.addColorStop(.55, '#cfe6f8'); gr.addColorStop(1, '#eaf4fb');
cx.fillStyle = gr; cx.fillRect(0, 0, 2, 256);
const sky = new THREE.CanvasTexture(cv); sky.colorSpace = THREE.SRGBColorSpace; scene.background = sky;
scene.fog = new THREE.Fog(0xd8eaf7, 16, 55);

const hemi = new THREE.HemisphereLight(0xeaf4ff, 0x5f8a45, 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1dc, 2.7); sun.position.set(5, 9, 7); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun);
const rim = new THREE.DirectionalLight(0xbfe0ff, 1.3); rim.position.set(-6, 5, -6); scene.add(rim);

// Option B time-lapse: days pass (light dims and brightens)
if (between(9.1, 12.2)) {
  const k = 0.5 + 0.5 * Math.cos((T - 9.1) * Math.PI * 2 / 1.0);
  sun.intensity = lerp(0.35, 2.7, k); hemi.intensity = lerp(0.35, 1.15, k);
  scene.background = new THREE.Color().setHSL(.58, .45, lerp(.18, .72, k));
}

// ---------- ground, grass, hills ----------
const ground = mesh(new THREE.CircleGeometry(60, 64), M(0x67a24f, { roughness: 1 }), scene, [0, 0, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
ground.castShadow = false;
const blade = new THREE.ConeGeometry(.03, .26, 3); blade.translate(0, .13, 0);
const grass = new THREE.InstancedMesh(blade, M(0xffffff, { roughness: 1 }), 7000);
const dm = new THREE.Object3D();
for (let i = 0; i < 7000; i++) {
  const a = rnd() * Math.PI * 2, rad = Math.sqrt(rnd()) * 10;
  dm.position.set(Math.cos(a) * rad, 0, Math.sin(a) * rad);
  dm.rotation.set((rnd() - .5) * .5, rnd() * 3, (rnd() - .5) * .5);
  const s = .6 + rnd(); dm.scale.set(s, s * (0.8 + rnd() * .6), s); dm.updateMatrix(); grass.setMatrixAt(i, dm.matrix);
  grass.setColorAt(i, new THREE.Color().setHSL(.26 + rnd() * .05, .5, .30 + rnd() * .13));
}
grass.receiveShadow = true; scene.add(grass);
mesh(new THREE.SphereGeometry(1, 48, 32), M(0x84b86a, { roughness: 1 }), scene, [-10, -3, -20], [15, 7, 7]);
mesh(new THREE.SphereGeometry(1, 48, 32), M(0x74a95c, { roughness: 1 }), scene, [11, -4, -24], [18, 8, 7]);
mesh(new THREE.SphereGeometry(1, 48, 32), M(0x92c278, { roughness: 1 }), scene, [0, -6, -32], [24, 9, 6]);

// ---------- car ----------
const car = new THREE.Group(); car.position.set(3.1, 0, -2.4); car.rotation.y = -0.55; scene.add(car);
const paint = new THREE.MeshPhysicalMaterial({ color: 0xc62f2f, roughness: .25, metalness: .15, clearcoat: 1, clearcoatRoughness: .08 });
mesh(roundBox(3.4, .75, 1.6, .22), paint, car, [0, .72, 0]);
mesh(roundBox(2.0, .7, 1.45, .25), paint, car, [-.15, 1.35, 0]);
const glass = new THREE.MeshPhysicalMaterial({ color: 0x9fd4ff, roughness: .05, metalness: .1, clearcoat: 1 });
mesh(roundBox(2.02, .5, 1.47, .2), glass, car, [-.15, 1.38, 0], [1, 1, 1.002]);
mesh(roundBox(1.9, .16, 1.38, .07), paint, car, [-.15, 1.67, 0]);
const tyre = M(0x1d1d1f, { roughness: .8 }), hub = M(0xc8ccd2, { metalness: .8, roughness: .3 });
for (const [x, z] of [[-1.05, .78], [1.05, .78], [-1.05, -.78], [1.05, -.78]]) {
  mesh(new THREE.CylinderGeometry(.38, .38, .3, 32), tyre, car, [x, .38, z], [1, 1, 1], [Math.PI / 2, 0, 0]);
  mesh(new THREE.CylinderGeometry(.2, .2, .32, 24), hub, car, [x, .38, z], [1, 1, 1], [Math.PI / 2, 0, 0]);
}
mesh(new THREE.SphereGeometry(.1, 16, 12), M(0xfff6c8, { emissive: 0xfff2a0, emissiveIntensity: .6 }), car, [1.68, .85, .5]);
mesh(new THREE.SphereGeometry(.1, 16, 12), M(0xfff6c8, { emissive: 0xfff2a0, emissiveIntensity: .6 }), car, [1.68, .85, -.5]);

// ---------- bucket ----------
const bucket = new THREE.Group(); bucket.position.set(-1.55, 0, 0.9); scene.add(bucket);
const red = M(0xe0483a, { roughness: .4 });
mesh(new THREE.CylinderGeometry(.44, .34, .62, 40), red, bucket, [0, .31, 0]);
mesh(new THREE.TorusGeometry(.44, .035, 12, 40), red, bucket, [0, .62, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
const water = mesh(new THREE.CircleGeometry(.41, 40), M(0x8fd3ff, { roughness: .05, metalness: .1 }), bucket, [0, .6, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
mesh(new THREE.TorusGeometry(.42, .02, 8, 30, Math.PI), M(0x888c92, { metalness: .7, roughness: .3 }), bucket, [0, .64, 0], [1, 1, 1], [0, 0, 0]);
for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(.07 + rnd() * .05, 12, 10), M(0xffffff, { roughness: .3 }), bucket, [(rnd() - .5) * .5, .63, (rnd() - .5) * .5]);

// ---------- character ----------
const skin = M(0xf3c6a2, { roughness: .6 }), hoodie = M(0x2563c9, { roughness: .75 }), hoodDark = M(0x1b4ea0, { roughness: .75 });
const dark = M(0x2b1a12, { roughness: .5 }), jeans = M(0x3a4a66, { roughness: .8 }), shoe = M(0xf2f2f2, { roughness: .6 });
const guy = new THREE.Group(); scene.add(guy);
for (const s of [-1, 1]) {
  mesh(new THREE.CapsuleGeometry(.19, .7, 8, 16), jeans, guy, [s * .26, .62, 0]);
  mesh(roundBox(.34, .2, .55, .08), shoe, guy, [s * .26, .1, .08]);
}
const torso = new THREE.Group(); torso.position.y = 1.62; guy.add(torso);
mesh(new THREE.CapsuleGeometry(.62, .85, 12, 24), hoodie, torso, [0, 0, 0], [1, 1, .78]);
mesh(new THREE.TorusGeometry(.33, .09, 12, 32), hoodDark, torso, [0, .62, .08], [1, 1, 1], [Math.PI / 2 - .2, 0, 0]);
// chest badge "B"
const bc = document.createElement('canvas'); bc.width = bc.height = 128; const b2 = bc.getContext('2d');
b2.fillStyle = '#ffffff'; b2.beginPath(); b2.arc(64, 64, 60, 0, Math.PI * 2); b2.fill();
b2.fillStyle = '#2563c9'; b2.font = 'bold 86px sans-serif'; b2.textAlign = 'center'; b2.textBaseline = 'middle'; b2.fillText('B', 64, 70);
const btex = new THREE.CanvasTexture(bc); btex.colorSpace = THREE.SRGBColorSpace;
mesh(new THREE.CircleGeometry(.16, 32), new THREE.MeshStandardMaterial({ map: btex, roughness: .6, transparent: true }), torso, [.26, .22, .49], [1, 1, 1], [0, .25, 0]);
mesh(new THREE.CylinderGeometry(.17, .17, .3, 20), skin, guy, [0, 2.32, 0]);

const head = new THREE.Group(); head.position.y = 2.95; guy.add(head);
mesh(new THREE.SphereGeometry(.64, 64, 48), skin, head, [0, 0, 0], [1, .98, .94]);
for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.15, 24, 16), skin, head, [s * .63, -.02, 0], [.6, 1, .9]);
mesh(new THREE.SphereGeometry(.1, 24, 16), skin, head, [0, -.06, .6], [1, .9, 1]);
for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.12, 20, 14), M(0xf2a3a0, { roughness: .7, transparent: true, opacity: .55 }), head, [s * .36, -.16, .48], [1, .6, .4]);
// cap + hair
mesh(new THREE.SphereGeometry(.67, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), hoodie, head, [0, .44, -.02], [1.0, .5, 1.0]);
mesh(new THREE.CylinderGeometry(.5, .5, .05, 40), hoodDark, head, [0, .47, .5], [1, 1, .7], [.18, 0, 0]);
for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.16, 16, 12), dark, head, [s * .56, .3, .05], [.7, 1, 1]);
mesh(new THREE.SphereGeometry(.62, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2.6), dark, head, [0, .2, -.06], [1.03, 1, 1.03]);
// eyes
const eyes = [], lids = [], irises = [];
for (const s of [-1, 1]) {
  const e = new THREE.Group(); e.position.set(s * .23, .1, .5); head.add(e); eyes.push(e);
  mesh(new THREE.SphereGeometry(.2, 32, 24), M(0xffffff, { roughness: .25 }), e, [0, 0, 0], [1, 1.08, .7]);
  const ir = new THREE.Group(); e.add(ir); irises.push(ir);
  mesh(new THREE.SphereGeometry(.11, 32, 24), M(0x2a6fdb, { roughness: .3 }), ir, [0, 0, .1], [1, 1, .45]);
  mesh(new THREE.SphereGeometry(.065, 24, 16), M(0x0b0f1a, { roughness: .2 }), ir, [0, 0, .135], [1, 1, .4]);
  mesh(new THREE.SphereGeometry(.025, 12, 8), M(0xffffff, { emissive: 0xffffff, emissiveIntensity: .8 }), ir, [.035, .04, .16]);
  const lid = mesh(new THREE.SphereGeometry(.215, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2), skin, e, [0, 0, 0], [1, 1.1, .78]);
  lids.push(lid);
}
const brows = [];
for (const s of [-1, 1]) brows.push(mesh(new THREE.CapsuleGeometry(.04, .2, 6, 12), dark, head, [s * .23, .38, .52], [1, 1, 1], [0, 0, Math.PI / 2]));
const mouthSmile = mesh(new THREE.TorusGeometry(.13, .035, 12, 24, Math.PI), M(0x5a1e16), head, [0, -.27, .56], [1, 1, 1], [0, 0, Math.PI]);
const mouthSad = mesh(new THREE.TorusGeometry(.12, .033, 12, 24, Math.PI), M(0x5a1e16), head, [0, -.36, .56], [1, .7, 1], [0, 0, 0]);
const mouthO = mesh(new THREE.SphereGeometry(.1, 24, 16), M(0x4a1410, { roughness: .4 }), head, [0, -.3, .57], [1, 1.3, .45]);
const mouthFlat = mesh(new THREE.CapsuleGeometry(.03, .16, 6, 10), M(0x5a1e16), head, [0, -.28, .58], [1, 1, 1], [0, 0, Math.PI / 2]);
const beard = mesh(new THREE.SphereGeometry(.56, 40, 30, 0, Math.PI * 2, Math.PI / 2 - .1, Math.PI / 2 + .1), M(0x6b3d22, { roughness: .9 }), head, [0, -.05, .06], [1.02, 1.0, 1.0]);
const shades = new THREE.Group(); head.add(shades);
const lens = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0a, roughness: .05, metalness: .5, clearcoat: 1 });
for (const s of [-1, 1]) mesh(roundBox(.4, .24, .06, .08), lens, shades, [s * .24, .1, .66]);
mesh(roundBox(.14, .04, .04, .015), lens, shades, [0, .14, .66]);

// arms
const arms = [];
for (const s of [-1, 1]) {
  const a = new THREE.Group(); a.position.set(s * .66, 2.05, 0); guy.add(a); arms.push(a);
  mesh(new THREE.CapsuleGeometry(.15, .72, 8, 16), hoodie, a, [0, -.48, 0]);
  mesh(new THREE.SphereGeometry(.17, 24, 16), skin, a, [0, -.98, 0]);
}
const [armL, armR] = arms;
// phone
const phone = new THREE.Group();
mesh(roundBox(.34, .62, .06, .05), M(0x111216, { roughness: .3, metalness: .4 }), phone);
const screenMat = new THREE.MeshStandardMaterial({ color: 0x2ca7e7, emissive: 0x2ca7e7, emissiveIntensity: .8 });
mesh(new THREE.PlaneGeometry(.28, .54), screenMat, phone, [0, 0, .032]);
const ping = mesh(new THREE.SphereGeometry(.05, 16, 12), M(0xe5484d, { emissive: 0xe5484d, emissiveIntensity: .7 }), phone, [.15, .28, .05]);

// ---------- poses & expressions over time ----------
let mood = 'flat';
if (T < 3) mood = 'shock'; else if (T < 4.5) mood = 'worried'; else if (T < 6.6) mood = 'shock';
else if (T < 10.6) mood = 'flat'; else if (T < 13.1) mood = 'sad'; else if (T < 14.7) mood = 'calm';
else if (T < 19.6) mood = 'happy'; else mood = 'smug';

const browRot = { shock: .35, worried: .3, flat: 0, sad: -.35, calm: -.1, happy: .1, smug: -.15 }[mood];
const browY = { shock: .46, worried: .42, flat: .38, sad: .36, calm: .36, happy: .4, smug: .36 }[mood];
brows[0].rotation.z = Math.PI / 2 - browRot; brows[1].rotation.z = Math.PI / 2 + browRot;
brows.forEach(b => b.position.y = browY);
mouthSmile.visible = ['calm', 'happy', 'smug'].includes(mood);
mouthSad.visible = mood === 'sad'; mouthO.visible = mood === 'shock';
mouthFlat.visible = mood === 'flat' || mood === 'worried';
if (mood === 'smug') { mouthSmile.rotation.z = Math.PI - .25; mouthSmile.position.x = .04; }
// eyelids: 0 = open, 1 = closed
let lid = 0;
if (mood === 'sad') lid = .55; if (mood === 'calm') lid = 1; if (mood === 'smug') lid = .25;
const blinkPhase = (T % 3.3); if (blinkPhase > 3.15 && mood !== 'calm') lid = 1;
lids.forEach(l => { l.visible = lid > 0.02; l.rotation.x = lerp(-1.75, -0.05, lid); });
const eyeScale = mood === 'shock' ? 1.15 : 1;
eyes.forEach(e => e.scale.setScalar(eyeScale));
irises.forEach(i => i.scale.setScalar(1));
// look direction
let lookX = 0, lookY = 0;
if (between(3.6, 6.6)) { lookX = -.03; lookY = -.03; }
irises.forEach(i => i.position.set(lookX, lookY, 0));
// beard grows on "day 5"
const bk = prog(10.4, 11.6); beard.visible = bk > 0.01 && T < 13.1; beard.scale.set(1.02 * bk + .001, bk + .001, bk + .001);
if (beard.visible) mouthFlat.visible = mouthSad.visible = false;
shades.visible = T >= 19.6; shades.position.y = T >= 19.6 ? lerp(1.2, 0, prog(19.6, 20.1)) : 0;

// body idle + reactions
const breathe = Math.sin(T * 2.4) * .012; torso.scale.y = 1 + breathe;
head.rotation.z = Math.sin(T * 1.3) * .04; head.rotation.x = 0;
if (mood === 'sad') { head.rotation.x = .25 * prog(10.6, 11.4); head.position.y = 2.95 - .05 * prog(10.6, 11.4); }
if (mood === 'shock') { guy.position.x = Math.sin(T * 60) * .012; }
if (mood === 'smug' || mood === 'happy') { guy.position.y = Math.abs(Math.sin(T * 4.2)) * .04; head.rotation.z = Math.sin(T * 2.1) * .08; }
armL.rotation.set(0, 0, -.12); armR.rotation.set(0, 0, .12);

// phone: held in front (0-4.5), falls into bucket (4.5-5.5), to ear (14.8-19.6)
let phoneOn = false;
if (T < 4.5) {
  armR.rotation.set(-1.15, .1, .35); phoneOn = true;
  armR.add(phone); phone.position.set(-.02, -1.12, .12); phone.rotation.set(1.3, 0, -.25);
  if (T < 3) phone.rotation.z += Math.sin(T * 70) * .06;            // buzzing
  if (T > 3.9) phone.rotation.x += (T - 3.9) * 1.2;                 // slipping
} else if (T < 6.6) {
  armR.rotation.set(-.9 * (1 - prog(4.5, 5)), 0, .2);
  const k = clamp((T - 4.5) / 0.95);
  if (k < 1) {
    scene.add(phone); phoneOn = true;
    const p0 = new THREE.Vector3(.75, 1.95, .95), p1 = new THREE.Vector3(-1.55, .55, .9);
    phone.position.set(lerp(p0.x, p1.x, k), lerp(p0.y, p1.y, k) + Math.sin(k * Math.PI) * 1.1, lerp(p0.z, p1.z, k));
    phone.rotation.set(1.3 + k * 6, k * 2, k * 3);
  }
} else if (between(14.8, 19.6)) {
  const k = prog(14.8, 15.4);
  armR.rotation.set(-.4 * k, 0, .12 + 2.35 * k); phoneOn = true;
  armR.add(phone); phone.position.set(.12, -1.05, .05); phone.rotation.set(0, -1.35, Math.PI / 2 - .3);
  screenMat.color.set(0x2fbf71); screenMat.emissive.set(0x2fbf71);
} else if (T >= 19.6) {
  const k = prog(19.6, 20.2); armR.rotation.set(-1.3 * k, 0, .12 + .5 * k);         // thumbs up-ish wave
  armR.rotation.z += Math.sin(T * 6) * .08 * k;
}
phone.visible = phoneOn; ping.visible = T < 4.5;
if (T > 14.7 && T < 14.8) phone.visible = false;

// splash at landing
if (between(5.4, 6.3)) {
  const k = (T - 5.4) / .9;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, v = .6 + (i % 3) * .25;
    mesh(new THREE.SphereGeometry(.06 * (1 - k * .5), 10, 8), M(0x9fdcff, { roughness: .1, transparent: true, opacity: 1 - k }), scene,
      [-1.55 + Math.cos(a) * v * k, .62 + 2.2 * k - 3.2 * k * k, .9 + Math.sin(a) * v * k]);
  }
  water.material.color.set(0xbfe8ff);
}

// ---------- camera ----------
const keys = [
  [0, [.2, 2.9, 4.6], [0, 2.6, 0]],
  [2.8, [.05, 2.85, 4.0], [0, 2.65, 0]],
  [3.3, [-.4, 2.4, 8.4], [-.4, 1.6, 0]],
  [6.4, [-.6, 2.3, 7.8], [-.5, 1.6, 0]],
  [8.6, [0, 2.6, 5.8], [0, 2.3, 0]],
  [12.9, [0, 2.7, 4.5], [0, 2.5, 0]],
  [13.2, [.5, 2.7, 6.3], [0, 2.3, 0]],
  [17.0, [.2, 2.8, 5.0], [0, 2.5, 0]],
  [19.6, [.8, 1.8, 6.2], [0, 2.3, 0]],
  [22.5, [.4, 2.0, 5.2], [0, 2.4, 0]],
];
let i = 0; while (i < keys.length - 1 && T >= keys[i + 1][0]) i++;
const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
const hardCut = [3.3, 8.6, 13.2, 19.6].includes(b[0]);
const kk = (b === a || hardCut) ? 0 : ease((T - a[0]) / (b[0] - a[0]));
const cam = new THREE.PerspectiveCamera(34, W / H, .1, 120);
cam.position.set(...a[1].map((v, j) => lerp(v, b[1][j], kk)));
const tgt = new THREE.Vector3(...a[2].map((v, j) => lerp(v, b[2][j], kk)));
cam.lookAt(tgt);

r.render(scene, cam);
document.title = 'rendered';
