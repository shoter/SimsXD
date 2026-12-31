// Modry: 40, blue shirt, beard going grey, a little belly. Built from capsules and posed
// by blending joint angles. He faces +z; raising a limb forward is a negative x angle.
import * as THREE from 'three';
import { objectById } from './layout.js';

const SHIRTS = ['#2f6bff', '#1b3fa8', '#5aa7f0', '#1f8fc4', '#5a63d6'];
const mat = (color) => new THREE.MeshLambertMaterial({ color });

function part(parent, geometry, material, x, y, z) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}
const joint = (parent, x, y, z) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
/** A capsule hanging down from its joint. */
const limb = (parent, r, len, material) => part(parent, new THREE.CapsuleGeometry(r, len - r, 6, 14), material, 0, -len / 2, 0);

const HIP = 0.92, THIGH = 0.44, UPPER_ARM = 0.28;

export function createModry(scene) {
  const skin = mat('#e2b08d'), shirt = mat(SHIRTS[0]), jeans = mat('#38435c'), shoes = mat('#f1f1ee');
  const hair = mat('#4a3a2e'), grey = mat('#8b8580'), dark = mat('#26221f');

  const root = new THREE.Group();
  const body = joint(root, 0, 0, 0);
  const hips = joint(body, 0, HIP, 0);
  const pelvis = part(hips, new THREE.SphereGeometry(0.155, 20, 14), jeans, 0, 0.02, 0);
  pelvis.scale.set(1.08, 0.8, 0.85);
  const spine = joint(hips, 0, 0.05, 0);
  const chest = part(spine, new THREE.CapsuleGeometry(0.165, 0.26, 8, 20), shirt, 0, 0.25, 0);
  chest.scale.set(1.12, 1, 0.76);
  const belly = part(spine, new THREE.SphereGeometry(0.15, 20, 14), shirt, 0, 0.12, 0.045);
  belly.scale.set(1.12, 0.95, 0.9);
  part(spine, new THREE.CylinderGeometry(0.052, 0.06, 0.12, 14), skin, 0, 0.5, 0);

  const head = joint(spine, 0, 0.54, 0);
  const skull = part(head, new THREE.SphereGeometry(0.118, 24, 18), skin, 0, 0.12, 0);
  skull.scale.set(0.9, 1.12, 0.98);
  const top = part(head, new THREE.SphereGeometry(0.124, 24, 14, 0, Math.PI * 2, 0, 1.35), hair, 0, 0.135, -0.014);
  top.scale.set(0.93, 1.06, 1);
  top.rotation.x = -0.32;
  for (const s of [-1, 1]) {
    part(head, new THREE.BoxGeometry(0.014, 0.07, 0.05), grey, s * 0.103, 0.125, 0.012); // temples
    part(head, new THREE.SphereGeometry(0.024, 10, 8), skin, s * 0.108, 0.105, -0.012);
    part(head, new THREE.SphereGeometry(0.0125, 10, 8), dark, s * 0.04, 0.135, 0.108);
    part(head, new THREE.BoxGeometry(0.042, 0.009, 0.012), hair, s * 0.04, 0.165, 0.11);
  }
  // Beard: the lower half of a slightly larger head.
  const beard = part(head, new THREE.SphereGeometry(0.114, 20, 12, 0.25, Math.PI - 0.5, 1.75, 1.2), hair, 0, 0.118, 0.008);
  beard.scale.set(0.95, 1.18, 1.05);
  part(head, new THREE.SphereGeometry(0.03, 10, 8), grey, 0, 0.018, 0.078);
  part(head, new THREE.SphereGeometry(0.019, 10, 8), skin, 0, 0.105, 0.122);

  const arm = (s) => {
    const shoulder = joint(spine, s * 0.215, 0.4, 0);
    limb(shoulder, 0.055, UPPER_ARM * 0.8, shirt).position.y = -0.09;
    limb(shoulder, 0.043, UPPER_ARM, skin);
    const elbow = joint(shoulder, 0, -UPPER_ARM, 0);
    limb(elbow, 0.039, 0.25, skin);
    part(elbow, new THREE.SphereGeometry(0.05, 12, 10), skin, 0, -0.275, 0);
    const hand = joint(elbow, 0, -0.28, 0.02);
    return { shoulder, elbow, hand };
  };
  const leg = (s) => {
    const hip = joint(hips, s * 0.09, 0, 0);
    limb(hip, 0.078, THIGH, jeans);
    const knee = joint(hip, 0, -THIGH, 0);
    limb(knee, 0.06, 0.41, jeans);
    const shoe = part(knee, new THREE.CapsuleGeometry(0.05, 0.14, 6, 12), shoes, 0, -0.43, 0.05);
    shoe.rotation.x = Math.PI / 2;
    return { hip, knee };
  };
  // Seen from behind his own eyes, +x is his left.
  const L = arm(1), R = arm(-1), LL = leg(1), RL = leg(-1);

  const props = {
    phone: part(R.hand, new THREE.BoxGeometry(0.02, 0.13, 0.065), dark, 0, -0.02, 0.03),
    mug: part(R.hand, new THREE.CylinderGeometry(0.036, 0.032, 0.09, 14), mat('#ffffff'), 0, 0, 0.05),
    fork: part(R.hand, new THREE.BoxGeometry(0.012, 0.16, 0.012), mat('#a9bac2'), 0, -0.05, 0.03),
    spatula: part(R.hand, new THREE.BoxGeometry(0.02, 0.28, 0.05), dark, 0, -0.1, 0.03),
    brush: part(R.hand, new THREE.BoxGeometry(0.012, 0.15, 0.015), mat('#1f8fc4'), 0, -0.03, 0.04),
    book: joint(spine, 0, 0.24, 0.36),
    bag: part(spine, new THREE.BoxGeometry(0.3, 0.34, 0.2), mat('#b98f5f'), 0, 0.2, 0.3),
    mop: joint(root, 0, 0, 0.42),
    plate: joint(root, 0, 0.78, 0.42),
  };
  for (const s of [-1, 1]) {
    const page = part(props.book, new THREE.BoxGeometry(0.15, 0.012, 0.2), mat(s > 0 ? '#1b3fa8' : '#2a50bd'), s * 0.07, 0, 0);
    page.rotation.z = s * 0.3;
  }
  part(props.mop, new THREE.CylinderGeometry(0.013, 0.013, 1.25, 8), mat('#d1b28a'), 0, 0.66, 0);
  part(props.mop, new THREE.CylinderGeometry(0.05, 0.13, 0.1, 14), mat('#d7e3f2'), 0, 0.06, 0);
  part(props.plate, new THREE.CylinderGeometry(0.13, 0.09, 0.02, 24), mat('#ffffff'), 0, 0, 0);
  part(props.plate, new THREE.SphereGeometry(0.07, 14, 8, 0, 6.3, 0, 1.5), mat('#d9692e'), 0, 0.005, 0).scale.y = 0.6;

  const hit = part(root, new THREE.CapsuleGeometry(0.24, 1.3, 4, 10), new THREE.MeshBasicMaterial({ visible: false }), 0, 0.9, 0);
  hit.castShadow = false;
  hit.userData.object = 'self';

  // The marker over his head: his mood as a gem.
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085), new THREE.MeshBasicMaterial({ color: '#2f9e6b' }));
  gem.scale.y = 1.7;
  scene.add(root, gem);

  const pose = {}; // current joint values, eased towards the target
  let clock = 0;
  let ready = false;
  const headPos = new THREE.Vector3();

  return {
    root, hit, gem, headPos,

    /** dt is in real seconds, already multiplied by the game speed (capped). */
    update(sim, dt, moving) {
      clock += dt;
      const step = sim.step;
      const anim = step?.anim ?? (moving ? 'walk' : 'idle');
      const seat = step?.seat ? objectById[step.at].seats[step.seat] : null;
      const [x, z, rot, y = 0] = seat ?? [sim.pos.x, sim.pos.z, sim.heading, 0];

      const target = { x, y, z, ...REST, ...POSES[anim]?.(clock, sim) };
      if (step?.carry === 'bag' || (sim.current?.action.id === 'unpack' && sim.current.index === 1)) {
        Object.assign(target, { la: -0.9, ra: -0.9, le: -0.7, re: -0.7 });
      }
      const k = ready ? 1 - Math.exp(-dt * 9) : 1;
      for (const key in target) pose[key] = pose[key] === undefined ? target[key] : pose[key] + (target[key] - pose[key]) * k;
      if (!seat && moving) { pose.x = x; pose.z = z; }
      const from = pose.rot ?? rot;
      pose.rot = from + Math.atan2(Math.sin(rot - from), Math.cos(rot - from)) * k;
      ready = true;

      root.position.set(pose.x, pose.y, pose.z);
      root.rotation.y = pose.rot;
      body.rotation.x = pose.pitch;
      body.position.y = pose.lift;
      hips.position.y = pose.hip;
      hips.rotation.y = pose.twist;
      spine.rotation.set(pose.lean, 0, pose.sway);
      head.rotation.set(pose.nod, pose.turn, 0);
      L.shoulder.rotation.set(pose.la, 0, pose.lo);
      R.shoulder.rotation.set(pose.ra, 0, -pose.ro);
      L.elbow.rotation.x = pose.le;
      R.elbow.rotation.x = pose.re;
      LL.hip.rotation.x = pose.ll;
      RL.hip.rotation.x = pose.rl;
      LL.knee.rotation.x = pose.lk;
      RL.knee.rotation.x = pose.rk;

      const id = sim.current?.action.id;
      const visible = {
        phone: anim === 'phone', mug: anim === 'drink', fork: anim === 'eat', spatula: anim === 'cook', brush: anim === 'teeth',
        book: anim === 'read', mop: anim === 'mop', plate: anim === 'eat' && !!seat, bag: id === 'unpack' && sim.current.index === 1,
      };
      for (const p in props) props[p].visible = !!visible[p];
      shirt.color.set(SHIRTS[sim.outfit % SHIRTS.length]);

      root.updateMatrixWorld(true);
      head.getWorldPosition(headPos);
      gem.position.set(headPos.x, headPos.y + 0.5 + Math.sin(clock * 2) * 0.02, headPos.z);
      gem.rotation.y = clock;
      hit.position.y = seat ? 0.6 : 0.9;
    },
  };
}

const REST = {
  pitch: 0, lift: 0, hip: HIP, twist: 0, lean: 0, sway: 0, nod: 0, turn: 0,
  la: 0, ra: 0, lo: 0.1, ro: 0.1, le: -0.15, re: -0.15, ll: 0, rl: 0, lk: 0.03, rk: 0.03,
};
const SIT = { hip: 0.55, ll: -1.5, rl: -1.5, lk: 1.45, rk: 1.45 };
const LYING = { pitch: -Math.PI / 2, lift: 0.12, lo: 0.12, ro: 0.12 };
const { sin, cos, abs, max } = Math;

/** Target joint angles by animation; t is time in seconds. */
const POSES = {
  idle: (t) => ({ lean: sin(t * 1.6) * 0.012, turn: sin(t * 0.5) * 0.35, le: -0.2, re: -0.2 }),
  walk: (t) => {
    const p = t * 7.4;
    return {
      ll: sin(p) * 0.52, rl: -sin(p) * 0.52, lk: max(0, cos(p)) * 0.8, rk: max(0, -cos(p)) * 0.8,
      la: -sin(p) * 0.45, ra: sin(p) * 0.45, le: -0.35, re: -0.35, hip: HIP - 0.015 + abs(cos(p)) * 0.02, lean: 0.05,
    };
  },
  use: (t) => ({ la: -0.95 + sin(t * 5) * 0.12, ra: -0.95 - sin(t * 5) * 0.12, le: -0.6, re: -0.6, lean: 0.14, nod: 0.25 }),
  cook: (t) => ({ ra: -0.75 + sin(t * 6) * 0.12, re: -0.8, ro: 0.1 + cos(t * 6) * 0.1, la: -0.15, le: -1.1, lo: 0.45, nod: 0.35 }),
  eat: (t, sim) => {
    const bite = max(0, sin(t * 2.6));
    const seated = !!sim.step?.seat;
    return { ...(seated ? SIT : {}), lean: 0.12, nod: 0.2, ra: -0.75 - bite * 0.45, re: -0.95 - bite * 1.15, ro: -0.12, la: -0.75, le: -0.8 };
  },
  drink: (t) => { const sip = max(0, sin(t * 1.3)); return { ra: -0.6 - sip * 0.7, re: -1.3 - sip * 0.85, ro: -0.1, nod: -sip * 0.2, la: 0.05 }; },
  teeth: (t) => ({ ra: -1.15, re: -2.0 + sin(t * 16) * 0.1, ro: 0.1 + sin(t * 16) * 0.06, lean: 0.12, nod: 0.1 }),
  toilet: (t) => ({ ...SIT, hip: 0.57, lean: 0.35, la: -0.75, ra: -0.75, le: -0.8, re: -0.8, nod: 0.15 + sin(t) * 0.06 }),
  shower: (t) => ({ ra: -2.5, re: -1.5 + sin(t * 8) * 0.25, la: -2.5, le: -1.5 - sin(t * 8) * 0.25, nod: -0.1, turn: sin(t * 1.5) * 0.3 }),
  bath: (t) => ({ hip: 0.33, ll: -1.5, rl: -1.5, lk: 0.1, rk: 0.1, lean: -0.38, la: -0.5, ra: -0.5, lo: 0.3, ro: 0.3, le: -0.6, re: -0.6, nod: 0.1 + sin(t * 0.8) * 0.04 }),
  tv: (t) => ({ ...SIT, hip: 0.52, ll: -1.42, rl: -1.42, lk: 1.15, rk: 1.15, lean: -0.18, la: -0.35, ra: -0.35, le: -0.65, re: -0.65, nod: 0.12 + sin(t * 0.7) * 0.03 }),
  read: (t) => ({ ...SIT, hip: 0.52, lk: 1.3, rk: 1.3, lean: -0.1, la: -0.65, ra: -0.65, le: -0.95, re: -0.95, lo: -0.12, ro: -0.12, nod: 0.38, turn: sin(t * 0.9) * 0.08 }),
  type: (t) => ({ ...SIT, hip: 0.59, la: -0.6 + sin(t * 13) * 0.02, ra: -0.6 + sin(t * 15) * 0.02, le: -0.95 + sin(t * 17) * 0.05, re: -0.95 + sin(t * 14) * 0.05, lean: 0.06, nod: 0.05 }),
  game: (t) => ({ ...SIT, hip: 0.59, la: -0.6, ra: -0.6, le: -0.95 + sin(t * 19) * 0.05, re: -0.95, ro: 0.15 + sin(t * 5) * 0.08, lean: 0.24, nod: -0.12, sway: sin(t * 1.7) * 0.06 }),
  phone: (t) => ({ ra: -0.75, re: -2.3, ro: 0.35, la: -0.3 + sin(t * 2.3) * 0.25, le: -0.9 + sin(t * 3.1) * 0.3, turn: sin(t * 0.8) * 0.3, sway: sin(t * 1.1) * 0.04 }),
  dance: (t) => {
    const b = t * 6;
    return {
      hip: HIP - 0.06 + abs(sin(b)) * 0.05, twist: sin(b / 2) * 0.45, sway: sin(b) * 0.16, nod: abs(sin(b)) * 0.2,
      la: -1.9 + sin(b) * 0.8, ra: -1.9 - sin(b) * 0.8, le: -1.0, re: -1.0, lo: 0.4, ro: 0.4,
      ll: -0.3 - sin(b) * 0.2, rl: -0.3 + sin(b) * 0.2, lk: 0.55, rk: 0.55,
    };
  },
  pushup: (t) => {
    const down = (1 - cos(t * 3)) / 2;
    return { pitch: 1.24 + down * 0.17, lift: 0.1, la: -1.3 + down * 1.0, ra: -1.3 + down * 1.0, le: -down * 1.7, re: -down * 1.7, lo: 0.2, ro: 0.2, nod: -0.4 };
  },
  mop: (t) => ({ la: -0.8 + sin(t * 4) * 0.2, ra: -1.1 + sin(t * 4) * 0.2, le: -0.6, re: -0.5, lo: -0.15, ro: -0.15, lean: 0.2, nod: 0.3 }),
  sleep: (t) => ({ ...LYING, lift: 0.02 + sin(t * 1.2) * 0.006, nod: 0.12, le: 0, re: 0, lo: 0.04, ro: 0.04 }),
  nap: (t) => ({ ...LYING, lift: 0.56 + sin(t * 1.2) * 0.006, hip: 0.76, nod: 0.3, ll: -0.7, rl: -0.7, lk: 1.4, rk: 1.4, la: -0.35, ra: -0.35, le: -0.55, re: -0.55, lo: -0.3, ro: -0.3 }),
  floor: (t) => ({ ...LYING, lift: 0.13, lo: 1.0, ro: 0.7, turn: 0.6, lk: 0.2 + sin(t) * 0.01 }),
};
