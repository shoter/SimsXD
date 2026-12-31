import '@fontsource/barlow-semi-condensed/500.css';
import '@fontsource/barlow-semi-condensed/700.css';
import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Sim } from './sim.js';
import { ACTIONS, actionsFor } from './actions.js';
import { objectById, roomAt } from './layout.js';
import { buildFlat, showWalls } from './flat.js';
import { createModry } from './modry.js';
import { createHud } from './hud.js';

const SAVE_KEY = 'simsxd-save-1';
const $ = (id) => document.getElementById(id);

// ---------- State ----------
function load() {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY));
  } catch {
    return null; // storage blocked or damaged save: start fresh
  }
}
function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(sim.snapshot()));
  } catch { /* storage blocked: play without saving */ }
}
let sim = new Sim(load());
let speed = 1;
let wallMode = 'cutaway';
let follow = false;

// ---------- Scene ----------
const canvas = $('view');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (error) {
  const p = document.createElement('p');
  p.className = 'fatal';
  p.textContent = 'This game needs WebGL. Turn on hardware acceleration in your browser and reload.';
  document.body.replaceChildren(p);
  throw error;
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120);
const CENTRE = new THREE.Vector3(0.75, 0, 3.1);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.maxPolarAngle = 1.35;
controls.minDistance = 4;
controls.maxDistance = 64;
controls.screenSpacePanning = false;

function resetCamera() {
  // Fit the flat's width on narrow screens too.
  const distance = Math.min(62, Math.max(24.5, 27 / camera.aspect));
  controls.target.copy(CENTRE);
  camera.position.set(0.55, 1.08, 0.82).normalize().multiplyScalar(distance).add(CENTRE);
}

// The flat stands on a sheet of blueprint paper.
const sheet = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#2a56bd' }));
sheet.position.y = -0.23;
sheet.receiveShadow = true;
const grid = new THREE.GridHelper(80, 80, '#ffffff', '#ffffff');
grid.position.y = -0.225;
grid.material.transparent = true;
grid.material.opacity = 0.13;
scene.add(sheet, grid);

const sky = new THREE.HemisphereLight('#ffffff', '#b9b4c8', 1.6);
const sun = new THREE.DirectionalLight('#fff3dc', 2.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
sun.shadow.normalBias = 0.03;
sun.target.position.copy(CENTRE);
scene.add(sky, sun, sun.target);
const lamps = [[-2.3, 0.4], [0, 0], [2, 3.1], [-1.4, 5.7], [2.9, 5.6]].map(([x, z]) => {
  const l = new THREE.PointLight('#ffcf8a', 0, 7, 1.6);
  l.position.set(x, 2.3, z);
  l.room = roomAt(x, z).id;
  scene.add(l);
  return l;
});

const flat = buildFlat(scene);
const modry = createModry(scene);
const targets = [...flat.targets, modry.hit];

const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: '#2f6bff' }));
outline.visible = false;
const marker = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.18, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2f6bff' }));
marker.visible = false;
scene.add(outline, marker);

// ---------- HUD ----------
const hud = createHud({
  onCancel: (key) => sim.cancel(key),
});
const listen = () => { sim.onMessage = hud.toast; };
listen();

function setSpeed(value) {
  speed = value;
  for (const b of document.querySelectorAll('[data-speed]')) b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === speed));
}
function cycleWalls() {
  wallMode = { cutaway: 'up', up: 'down', down: 'cutaway' }[wallMode];
  $('walls').textContent = `Walls: ${wallMode}`;
}
function toggleFollow() {
  follow = !follow;
  $('follow').setAttribute('aria-pressed', String(follow));
}
const showFreeWill = () => $('freewill').setAttribute('aria-pressed', String(sim.freeWill));

for (const b of document.querySelectorAll('[data-speed]')) b.onclick = () => setSpeed(Number(b.dataset.speed));
$('walls').onclick = cycleWalls;
$('follow').onclick = toggleFollow;
$('freewill').onclick = () => { sim.freeWill = !sim.freeWill; showFreeWill(); };
$('restart').onclick = () => {
  if (!confirm('Start over? Modry forgets everything that happened so far.')) return;
  sim = new Sim();
  listen();
  save();
  showFreeWill();
};
$('self').onclick = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  openMenu('self', r.left, r.top - 8);
};

function openMenu(objectId, x, y) {
  const title = { self: 'Modry', puddle: 'Puddle' }[objectId] ?? objectById[objectId].name;
  const items = actionsFor(objectId).map((a) => ({
    label: a.label,
    blocked: sim.blocked(a),
    run: () => sim.enqueue(a.id),
  }));
  if (items.length) hud.openMenu(title, items, x, y);
}

// ---------- Pointer and keyboard ----------
const ray = new THREE.Raycaster();
function pickAt(e) {
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
  const hits = ray.intersectObjects(targets, false).filter((h) => h.object.userData.object !== 'puddle' || sim.puddle);
  // Prefer something usable over a table or cabinet that happens to be in front of it.
  const hit = hits.find((h) => actionsFor(h.object.userData.object).length);
  if (hit) return { id: hit.object.userData.object, mesh: hit.object };
  if (hits.length) return null;
  const floor = ray.intersectObjects(flat.floors, false)[0];
  return floor ? { point: floor.point } : null;
}

let down = null;
canvas.addEventListener('pointerdown', (e) => {
  hud.closeMenu();
  down = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY } : null;
});
canvas.addEventListener('pointerup', (e) => {
  if (!down || !e.isPrimary || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
  down = null;
  const p = pickAt(e);
  if (p?.id) openMenu(p.id, e.clientX, e.clientY);
  else if (p?.point) sim.enqueue('goto', { target: { x: p.point.x, z: p.point.z } });
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || e.buttons) return hover(null);
  hover(pickAt(e), e);
});
canvas.addEventListener('pointerleave', () => hover(null));

function hover(p, e) {
  canvas.style.cursor = p ? 'pointer' : 'grab';
  outline.visible = !!p?.id && p.id !== 'self' && p.id !== 'puddle';
  if (outline.visible) {
    outline.position.copy(p.mesh.position);
    const { width, height, depth } = p.mesh.geometry.parameters;
    outline.scale.set(width + 0.03, height + 0.03, depth + 0.03);
  }
  hud.tip(p?.id ? { self: 'Modry', puddle: 'Puddle' }[p.id] ?? objectById[p.id].name : null, e);
}

const held = new Set();
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') hud.closeMenu();
  if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return; // let it press the button
  if (e.code === 'Space') { e.preventDefault(); setSpeed(speed ? 0 : 1); }
  else if (e.key === '1') setSpeed(1);
  else if (e.key === '2') setSpeed(4);
  else if (e.key === '3') setSpeed(20);
  else if (e.code === 'KeyV' && !e.repeat) cycleWalls();
  else if (e.code === 'KeyF' && !e.repeat) toggleFollow();
  else held.add(e.code);
});
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => held.clear());

// ---------- Frame ----------
const view = new THREE.Vector3(), side = new THREE.Vector3(), pan = new THREE.Vector3();
function moveCamera(dt) {
  camera.getWorldDirection(view).setY(0).normalize();
  side.set(-view.z, 0, view.x);
  pan.set(0, 0, 0);
  const key = (...codes) => codes.some((c) => held.has(c));
  if (key('KeyW', 'ArrowUp')) pan.add(view);
  if (key('KeyS', 'ArrowDown')) pan.sub(view);
  if (key('KeyD', 'ArrowRight')) pan.add(side);
  if (key('KeyA', 'ArrowLeft')) pan.sub(side);
  pan.multiplyScalar(dt * 6);
  if (follow) pan.set(modry.root.position.x, 0, modry.root.position.z).sub(controls.target).multiplyScalar(1 - Math.exp(-dt * 4));
  // Keep the flat in view however far the player drags.
  const t = controls.target.clone().add(pan);
  t.set(THREE.MathUtils.clamp(t.x, -3.5, 5), 0, THREE.MathUtils.clamp(t.z, -2, 7.8)).sub(controls.target);
  controls.target.add(t);
  camera.position.add(t);
  controls.update();
}

const dayLight = new THREE.Color('#fff3dc'), dusk = new THREE.Color('#ff9d5c'), nightSky = new THREE.Color('#5d74c4'), white = new THREE.Color('#ffffff');
const glassDay = new THREE.Color('#bfe0f5'), glassNight = new THREE.Color('#16234f');
function updateLight() {
  const h = sim.hour;
  // 0 at night, 1 in daytime, with soft sunrise (5-7) and sunset (19-21).
  const daylight = THREE.MathUtils.smoothstep(h, 5, 7) * (1 - THREE.MathUtils.smoothstep(h, 19, 21));
  const angle = THREE.MathUtils.clamp((h - 5) / 16, 0, 1) * Math.PI;
  sun.position.set(CENTRE.x + Math.cos(angle) * 9, 7 + Math.sin(angle) * 7, CENTRE.z + 7);
  sun.intensity = 2.2 * daylight;
  sun.color.lerpColors(dusk, dayLight, Math.min(1, Math.sin(angle) * 1.8));
  sky.intensity = 0.55 + 1.05 * daylight;
  sky.color.lerpColors(nightSky, white, daylight);
  flat.glass.color.lerpColors(glassNight, glassDay, daylight);
  scene.background = sheet.material.color.clone().multiplyScalar(0.35 + 0.6 * daylight);
  // At night only the room he is in is lit, and none while he sleeps.
  const room = roomAt(modry.root.position.x, modry.root.position.z)?.id;
  const dark = ['sleep', 'nap'].includes(sim.step?.anim);
  for (const l of lamps) {
    const on = !dark && (l.room === room || (room === 'vestibule' && l.room === 'hall'));
    l.intensity += ((on ? 11 * (1 - daylight) : 0) - l.intensity) * 0.12;
  }
}

function updateEffects(t) {
  const { fx } = flat, anim = sim.step?.anim;
  fx.pan.visible = anim === 'cook';
  fx.bath.visible = anim === 'bath';
  fx.shower.visible = anim === 'shower';
  if (fx.shower.visible) fx.drops.forEach((d, i) => { d.position.y = 2.05 - ((t * 2.6 + i * 0.137) % 1.8); });
  fx.duvetUsed.visible = anim === 'sleep';
  fx.duvetFlat.visible = anim !== 'sleep';
  fx.bag.visible = sim.bag && !(sim.current?.action.id === 'unpack' && sim.current.index === 1);
  fx.puddle.visible = !!sim.puddle;
  if (sim.puddle) fx.puddle.position.set(sim.puddle.x, 0.017, sim.puddle.z);
  const flicker = (mesh, on, hue) => {
    if (on) mesh.material.color.setHSL((hue + Math.floor(t * 0.7) * 0.17) % 1, 0.5, 0.5 + 0.08 * Math.sin(t * 9));
    else mesh.material.color.set('#10161a');
  };
  flicker(fx.tv, anim === 'tv', 0.55);
  if (anim === 'type') fx.monitor.material.color.set('#dfe9ff');
  else flicker(fx.monitor, anim === 'game', 0.3);

  const goal = sim.current?.phase === 'walk' && sim.path.at(-1);
  marker.visible = !!goal && !sim.current.auto;
  if (goal) marker.position.set(goal.x, 0.02, goal.z);
}

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
resetCamera();
setSpeed(1);
showFreeWill();

let last = performance.now();
let elapsed = 0;
function frame(now) {
  const real = Math.min(0.1, (now - last) / 1000); // a hidden tab does not fast-forward
  last = now;
  const before = sim.pos;
  sim.advance(real * speed);
  const moving = sim.current?.phase === 'walk' && sim.pos !== before;
  // Animate at most four times faster: beyond that limbs only blur.
  const animated = real * Math.min(speed, 4);
  elapsed += animated;
  modry.update(sim, animated, moving);
  moveCamera(real);
  camera.getWorldDirection(view);
  showWalls(flat.walls, wallMode, view.negate());
  updateLight();
  updateEffects(elapsed);
  renderer.render(scene, camera);
  hud.update(sim, modry, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

setInterval(save, 5000);
addEventListener('pagehide', save);

// Handy in the browser console and for automated checks.
window.simsxd = { get sim() { return sim; }, ACTIONS, camera, controls, modry, setSpeed };
