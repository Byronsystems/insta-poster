// Byron "Business Safety Series" module 2 (supplier stock file) 3D scene. Renders one frame at time T (seconds, from location.hash).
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


function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// ---------- office ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdfe8f2);
const hemi = new THREE.HemisphereLight(0xf2f6ff, 0x8a7a66, 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1dc, 2.4); sun.position.set(4, 8, 7); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun);
const rim = new THREE.DirectionalLight(0xbfe0ff, 1.0); rim.position.set(-6, 5, -6); scene.add(rim);
const lamp = new THREE.PointLight(0xffc98a, 0, 0, 2); lamp.position.set(-1.0, 2.2, 1.2); scene.add(lamp);

// option A time-lapse: days pass (light dims and brightens)
let night = 0;
if (between(5.0, 8.4)) night = 0.5 - 0.5 * Math.cos((T - 5.0) * Math.PI * 2 / 1.1);
sun.intensity = lerp(2.4, .15, night); hemi.intensity = lerp(1.1, .25, night); lamp.intensity = 6 * night;
const skyDay = new THREE.Color(0x9fd0f5), skyNight = new THREE.Color(0x0e1a33);

const planks = canvasTex(512, 512, (c, w, h) => {
  for (let i = 0; i < 8; i++) { const g = 150 + rnd() * 30 | 0; c.fillStyle = `rgb(${g + 40},${g + 8},${g - 30})`; c.fillRect(0, i * 64, w, 64); c.fillStyle = 'rgba(60,35,15,.35)'; c.fillRect(0, i * 64, w, 2); c.fillRect(rnd() * w, i * 64, 2, 64); }
});
planks.wrapS = planks.wrapT = THREE.RepeatWrapping; planks.repeat.set(5, 5);
const floor = mesh(new THREE.PlaneGeometry(30, 30), M(0xffffff, { map: planks, roughness: .7 }), scene, [0, 0, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]); floor.castShadow = false;
const wall = M(0xe7edf5, { roughness: .95 });
mesh(new THREE.BoxGeometry(20, 9, .3), wall, scene, [0, 4.5, -3.6]);
mesh(new THREE.BoxGeometry(.3, 9, 12), wall, scene, [-6.5, 4.5, 2]);
// window
mesh(new THREE.BoxGeometry(2.6, 2.2, .1), M(0xffffff, { roughness: .4 }), scene, [-2.6, 3.6, -3.42]);
mesh(new THREE.PlaneGeometry(2.3, 1.9), new THREE.MeshBasicMaterial({ color: skyDay.clone().lerp(skyNight, night) }), scene, [-2.6, 3.6, -3.36]).castShadow = false;
mesh(new THREE.BoxGeometry(.08, 1.9, .06), M(0xffffff), scene, [-2.6, 3.6, -3.33]);
// shelf + plant + framed logo
mesh(new THREE.BoxGeometry(1.8, .08, .4), M(0xb88a5a), scene, [2.6, 3.2, -3.3]);
for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(.14, .45 + rnd() * .15, .3), M([0x2563c9, 0xe0483a, 0x2fbf71, 0xffd23f][i]), scene, [1.95 + i * .18, 3.47, -3.3]);
mesh(new THREE.CylinderGeometry(.22, .16, .4, 24), M(0xd9d2c7), scene, [3.2, 3.44, -3.3]);
for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(.16, 16, 12), M(0x3f9a4f), scene, [3.2 + (rnd() - .5) * .3, 3.8 + rnd() * .2, -3.3 + (rnd() - .5) * .2]);
const plant = new THREE.Group(); plant.position.set(-4.2, 0, -2.2); scene.add(plant);
mesh(new THREE.CylinderGeometry(.35, .28, .7, 24), M(0xc96f45), plant, [0, .35, 0]);
for (let i = 0; i < 9; i++) mesh(new THREE.SphereGeometry(.3, 16, 12), M(0x4a9a52), plant, [(rnd() - .5) * .6, .9 + rnd() * .9, (rnd() - .5) * .5], [.7, 1.3, .7]);

// desk + laptop
const deskTop = M(0xf3f1ec, { roughness: .5 }), deskLeg = M(0x2b2f36, { metalness: .5, roughness: .4 });
mesh(roundBox(2.6, .1, 1.0, .04), deskTop, scene, [0, 1.25, 1.0]);
for (const [x, z] of [[-1.2, .6], [1.2, .6], [-1.2, 1.4], [1.2, 1.4]]) mesh(new THREE.BoxGeometry(.07, 1.2, .07), deskLeg, scene, [x, .6, z]);
const lap = new THREE.Group(); lap.position.set(.1, 1.31, 1.05); scene.add(lap);
const alu = M(0xc9ced6, { metalness: .6, roughness: .3 });
mesh(roundBox(.86, .035, .58, .015), alu, lap, [0, 0, 0]);
const lid = new THREE.Group(); lid.position.set(0, .02, -.28); lid.rotation.x = -.3; lap.add(lid);
mesh(roundBox(.86, .56, .03, .015), alu, lid, [0, .28, 0]);
const logoTex = canvasTex(128, 128, (c) => { c.fillStyle = '#2563c9'; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = 'bold 84px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('B', 64, 70); });
mesh(new THREE.CircleGeometry(.09, 32), new THREE.MeshStandardMaterial({ map: logoTex, roughness: .4 }), lid, [0, .3, -.017], [1, 1, 1], [0, Math.PI, 0]);
mesh(new THREE.PlaneGeometry(.78, .48), new THREE.MeshStandardMaterial({ color: 0x9cc8ff, emissive: 0x6aa8ff, emissiveIntensity: .6 }), lid, [0, .28, .017]);
lap.rotation.y = Math.PI; // screen faces the character
// mug
mesh(new THREE.CylinderGeometry(.09, .08, .2, 20), M(0x2563c9), scene, [-.9, 1.4, 1.1]);

// supplier boxes falling in (0.3 - 1.8s)
const cardboard = canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = '#c99a62'; c.fillRect(0, 0, w, h); c.fillStyle = '#b5844d'; c.fillRect(0, 110, w, 36);
  c.fillStyle = '#4a3420'; c.font = 'bold 38px sans-serif'; c.textAlign = 'center'; c.fillText('STOCK', 128, 70); c.font = 'bold 26px sans-serif'; c.fillText('FRAGILE ↑', 128, 210);
});
const boxMat = M(0xffffff, { map: cardboard, roughness: .85 });
const piles = [[-1.75, .45], [-1.8, -.45], [-2.35, .1], [1.75, .4], [1.85, -.5], [2.35, .0], [-2.05, .0], [2.05, 0]];
let bi = 0;
for (const [px, pz] of piles) {
  for (let lvl = 0; lvl < (bi % 3 === 0 ? 3 : 2); lvl++) {
    const s = .62 + (bi * 7 % 5) * .04, delay = .3 + bi * .05 + lvl * .12;
    const k = clamp((T - delay) / .45);
    const yEnd = s / 2 + lvl * s + (px === -2.05 || px === 2.05 ? s * 2 : 0);
    const y = k < 1 ? yEnd + 7 * (1 - k * k) : yEnd;
    if (T > delay) mesh(new THREE.BoxGeometry(s, s, s), boxMat, scene, [px + (lvl % 2) * .05, y, pz], [1, 1, 1], [0, (bi * 1.7 + lvl) % 1.2 - .6, 0]);
  }
  bi++;
}
// paper stack thuds onto the desk
const stackK = clamp((T - 1.0) / .35);
if (T > 1.0) mesh(new THREE.BoxGeometry(.7, .9, .5), M(0xffffff, { roughness: .9 }), scene, [-1.0, 1.75 + (stackK < 1 ? 5 * (1 - stackK * stackK) : 0), .95]);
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
if (T < 0.9) mood = 'flat'; else if (T < 3.3) mood = 'shock';
else if (T < 6.3) mood = 'flat'; else if (T < 8.6) mood = 'sad';
else if (T < 10.2) mood = 'smug'; else if (T < 11.0) mood = 'shock'; else if (T < 13.2) mood = 'sad';
else if (T < 14.7) mood = 'calm'; else if (T < 19.6) mood = 'happy'; else mood = 'smug';

const browRot = { shock: .35, flat: 0, sad: -.35, calm: -.1, happy: .1, smug: -.15 }[mood];
const browY = { shock: .46, flat: .38, sad: .36, calm: .36, happy: .4, smug: .36 }[mood];
brows[0].rotation.z = Math.PI / 2 - browRot; brows[1].rotation.z = Math.PI / 2 + browRot;
brows.forEach(b => b.position.y = browY);
mouthSmile.visible = ['calm', 'happy', 'smug'].includes(mood);
mouthSad.visible = mood === 'sad'; mouthO.visible = mood === 'shock';
mouthFlat.visible = mood === 'flat';
if (mood === 'smug') { mouthSmile.rotation.z = Math.PI - .25; mouthSmile.position.x = .04; }
let lid2 = 0;
if (mood === 'sad') lid2 = .55; if (mood === 'calm') lid2 = 1; if (mood === 'smug') lid2 = .25;
if ((T % 3.3) > 3.15 && mood !== 'calm') lid2 = 1;
lids.forEach(l => { l.visible = lid2 > 0.02; l.rotation.x = lerp(-1.75, -0.05, lid2); });
eyes.forEach(e => e.scale.setScalar(mood === 'shock' ? 1.15 : 1));
let lookY = 0; if (between(3.3, 10.2)) lookY = -.045;
irises.forEach(i => i.position.set(0, lookY, 0));
// beard grows during the hand-listing time-lapse
const bk = prog(6.0, 7.8); beard.visible = bk > 0.01 && T < 8.6; beard.scale.set(1.02 * bk + .001, bk + .001, bk + .001);
if (beard.visible) mouthFlat.visible = mouthSad.visible = false;
shades.visible = T >= 19.6; shades.position.y = T >= 19.6 ? lerp(1.2, 0, prog(19.6, 20.1)) : 0;

const breathe = Math.sin(T * 2.4) * .012; torso.scale.y = 1 + breathe;
head.rotation.z = Math.sin(T * 1.3) * .04; head.rotation.x = 0;
if (mood === 'sad') { head.rotation.x = .1; }
if (mood === 'shock') guy.position.x = Math.sin(T * 60) * .012;
if (mood === 'happy' || mood === 'smug') { guy.position.y = Math.abs(Math.sin(T * 4.2)) * .04; head.rotation.z = Math.sin(T * 2.1) * .08; }
armL.rotation.set(0, 0, -.12); armR.rotation.set(0, 0, .12);
if (T < 3.3 && T > 1.2) { armL.rotation.set(0, 0, -.9); armR.rotation.set(0, 0, .9); }   // hands up in shock
// typing (option A slow and tired, option B quick copy-paste)
if (between(3.3, 10.2)) {
  const sp = T < 8.6 ? 14 : 26;
  armL.rotation.set(-1.15 + Math.sin(T * sp) * .05, 0, -.15); armR.rotation.set(-1.15 + Math.sin(T * sp + 1.6) * .05, 0, .15);
  if (mood === 'sad') { armL.rotation.x = -1.0; armR.rotation.x = -1.0; }
}
// phone: to ear when calling for backup
let phoneOn = false;
if (between(14.8, 19.6)) {
  const k = prog(14.8, 15.4);
  armR.rotation.set(-.4 * k, 0, .12 + 2.35 * k); phoneOn = true;
  armR.add(phone); phone.position.set(.12, -1.05, .05); phone.rotation.set(0, -1.35, Math.PI / 2 - .3);
  screenMat.color.set(0x2fbf71); screenMat.emissive.set(0x2fbf71);
} else if (T >= 19.6) {
  const k = prog(19.6, 20.2); armR.rotation.set(-1.3 * k, 0, .12 + .5 * k); armR.rotation.z += Math.sin(T * 6) * .08 * k;
}
phone.visible = phoneOn; ping.visible = false;

// ---------- camera ----------
const keys = [
  [0, [0, 3.2, 10.4], [0, 2.0, 0], 42],
  [3.0, [0, 3.2, 9.6], [0, 2.05, 0], 42],
  [3.3, [-.9, 3.0, 7.2], [-.1, 2.5, .3]],
  [8.4, [-.7, 3.0, 6.4], [-.1, 2.55, .3]],
  [8.6, [1.1, 3.0, 7.2], [0, 2.5, .2]],
  [12.9, [.8, 3.0, 6.5], [0, 2.55, .2]],
  [13.2, [0, 3.0, 7.4], [0, 2.55, 0]],
  [17.0, [0, 3.0, 6.6], [0, 2.6, 0]],
  [19.6, [.8, 2.4, 6.8], [0, 2.55, 0]],
  [22.5, [.4, 2.5, 6.0], [0, 2.65, 0]],
];
let i = 0; while (i < keys.length - 1 && T >= keys[i + 1][0]) i++;
const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
const hardCut = [3.3, 8.6, 13.2, 19.6].includes(b[0]);
const kk = (b === a || hardCut) ? 0 : ease((T - a[0]) / (b[0] - a[0]));
const cam = new THREE.PerspectiveCamera(lerp(a[3] || 34, b[3] || 34, kk), W / H, .1, 120);
cam.position.set(...a[1].map((v, j) => lerp(v, b[1][j], kk)));
cam.lookAt(new THREE.Vector3(...a[2].map((v, j) => lerp(v, b[2][j], kk))));

r.render(scene, cam);
document.title = 'rendered';
