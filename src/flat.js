// Builds the flat out of the plan in layout.js. Shapes, positions and colours of the
// kitchen, bathroom and corridor follow the original cutaway model of the flat.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ROOMS, DOORWAYS, WALLS, WALL_H, OBJECTS, solidSpans, alongX } from './layout.js';

const LOW = 0.3; // height of a wall that has been cut away

const lambert = (color, extra) => new THREE.MeshLambertMaterial({ color, ...extra });
export const M = {
  plaster: lambert('#ece8df'), cut: lambert('#1d3f94'), tile: lambert('#dfe7e8'), frame: lambert('#f4f6f5'),
  porcelain: lambert('#f4f6f5'), inner: lambert('#d3e0e3'), metal: lambert('#8fa4ad'), steel: lambert('#a9bac2'),
  black: lambert('#3a464c'), oak: lambert('#b48e5e'), oakLight: lambert('#d1b28a'), darkWood: lambert('#8a6540'),
  chair: lambert('#55626d'), glassDark: lambert('#7ca9b9'), cabinet: lambert('#c5c7c3'), pipe: lambert('#738a96'),
  sofa: lambert('#5f7f74'), sofaLight: lambert('#789a8e'), linen: lambert('#f3f1ec'), duvet: lambert('#3f66c4'),
  rug: lambert('#d8c39a'), rug2: lambert('#b9c6dd'), leaf: lambert('#3f7a4c', { side: THREE.DoubleSide }), pot: lambert('#c4694a'),
  mat: lambert('#4fa3a0'), paper: lambert('#b98f5f'), curtain: lambert('#cfe0f5', { transparent: true, opacity: 0.93, side: THREE.DoubleSide }),
  water: lambert('#8fd0ee', { transparent: true, opacity: 0.75 }), foam: lambert('#ffffff'),
};

export function box(parent, x0, y0, z0, x1, y1, z1, material) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), material);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
function soft(parent, x0, y0, z0, x1, y1, z1, material, r = 0.06) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 3, r), material);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
const UP = new THREE.Vector3(0, 1, 0);
export function cyl(parent, a, b, r, material, r2 = r, seg = 20) {
  const from = new THREE.Vector3(...a), dir = new THREE.Vector3(...b).sub(from);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, dir.length(), seg), material);
  m.position.copy(from).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(UP, dir.normalize());
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Floor textures drawn on a canvas; one repeat covers `size` metres. */
function floorMaterial(kind) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  let size;
  if (kind === 'tile') {
    size = 1.24;
    g.fillStyle = '#a9b6bb';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = ['#8a979e', '#8f9ca3', '#86939a'][(i * 7) % 3];
      g.fillRect((i % 4) * 128 + 2, Math.floor(i / 4) * 128 + 2, 124, 124);
    }
  } else {
    size = 1.52;
    const tones = kind === 'oak' ? ['#cfa878', '#c79f6e', '#d6b184', '#caa474'] : ['#c7bca9', '#bcb09d', '#cbc1af', '#c1b6a3'];
    for (let col = 0; col < 8; col++) {
      for (let row = -1; row < 2; row++) {
        const y = row * 256 + (col % 3) * 85;
        g.fillStyle = tones[(col * 5 + (row + 2) * 3) % 4];
        g.fillRect(col * 64, y, 64, 256);
        g.fillStyle = 'rgb(70 50 30 / 28%)';
        g.fillRect(col * 64, y, 64, 2);
      }
      g.fillRect(col * 64, 0, 2, 512);
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1 / size, 1 / size);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshLambertMaterial({ map });
}

function buildFloors(scene) {
  const materials = { tile: floorMaterial('tile'), laminate: floorMaterial('laminate'), oak: floorMaterial('oak') };
  const floors = [];
  for (const r of [...ROOMS, ...DOORWAYS]) {
    const geo = new THREE.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0).rotateX(-Math.PI / 2);
    geo.translate((r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2);
    // Texture by world position, so boards line up from room to room.
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i));
    const m = new THREE.Mesh(geo, materials[r.floor]);
    m.receiveShadow = true;
    scene.add(m);
    floors.push(m);
  }
  // The slab, its edge inked like every other cut surface. Two parts: the plan is an L.
  box(scene, -3.68, -0.22, -2.15, 1.15, -0.01, 2.47, M.cut);
  box(scene, -3.68, -0.22, 2.47, 5.14, -0.01, 7.86, M.cut);
  return floors;
}

function buildWalls(scene, glass) {
  const walls = [];
  for (const w of WALLS) {
    const full = new THREE.Group(), low = new THREE.Group();
    const piece = (group, [a, b], y0, y1, mat = M.plaster, inset = 0) => alongX(w)
      ? box(group, a, y0, w.z0 + inset, b, y1, w.z1 - inset, mat)
      : box(group, w.x0 + inset, y0, a, w.x1 - inset, y1, b, mat);
    const span = alongX(w) ? [w.x0, w.x1] : [w.z0, w.z1];

    for (const s of solidSpans(w, () => true)) piece(full, s, 0, WALL_H);
    piece(full, span, WALL_H, WALL_H + 0.015, M.cut);
    for (const s of solidSpans(w, (h) => h.y0 === 0)) {
      piece(low, s, 0, LOW);
      piece(low, s, LOW, LOW + 0.015, M.cut);
    }
    for (const h of w.holes ?? []) {
      const s = [h.a, h.b];
      if (h.y0 > 0) piece(full, s, 0, h.y0);
      piece(full, s, h.y1, WALL_H);
      if (h.window) {
        piece(full, s, h.y0, h.y1, glass, 0.04);
        const mid = (h.a + h.b) / 2;
        for (const at of [h.a + 0.03, mid, h.b - 0.03]) piece(full, [at - 0.03, at + 0.03], h.y0, h.y1, M.frame, 0.02);
        piece(full, s, h.y0, h.y0 + 0.06, M.frame, 0.02);
        piece(full, s, h.y1 - 0.06, h.y1, M.frame, 0.02);
        piece(full, [h.a - 0.05, h.b + 0.05], h.y0 - 0.04, h.y0, M.frame, -0.06);
      }
    }
    scene.add(full, low);
    walls.push({ ...w, full, low });
  }

  // Things that hang on a wall disappear together with it.
  const on = (id) => walls.find((w) => w.id === id).full;
  box(on('bathN'), -1.05, 0, -2.05, -0.3, 1.47, -2.035, M.tile);
  box(on('bathN'), 0.42, 0, -2.05, 1.05, 1.47, -2.035, M.tile);
  box(on('bathN'), -0.3, 0, -2.05, 0.42, 0.82, -2.035, M.tile);
  box(on('bathE'), 1.035, 0, -2.035, 1.05, 1.47, 2.05, M.tile);
  box(on('kitchenBath'), -1.05, 0, -2.035, -1.035, 1.47, 2.05, M.tile);
  box(on('kitchenW'), -3.48, 1.55, 2.4, -3.12, 2.18, 2.91, M.porcelain); // boiler
  cyl(on('kitchenW'), [-3.31, 2.18, 2.65], [-3.31, 2.6, 2.65], 0.075, M.steel);
  box(on('livingW'), -3.58, 1.65, 4.6, -3.55, 2.25, 5.3, M.cut); // a very blue painting
  box(on('livingW'), -3.56, 1.7, 4.65, -3.54, 2.2, 5.25, M.duvet);
  return walls;
}

/** Door leaf and frame. Always visible, always shut. */
function frontDoor(g) {
  box(g, 4.1, 0, 2.48, 4.86, 2.08, 2.55, M.darkWood);
  box(g, 4.18, 0.2, 2.55, 4.78, 0.95, 2.562, M.oak);
  box(g, 4.18, 1.1, 2.55, 4.78, 1.9, 2.562, M.oak);
  cyl(g, [4.2, 1.02, 2.56], [4.2, 1.02, 2.62], 0.02, M.metal);
  cyl(g, [4.2, 1.02, 2.62], [4.32, 1.02, 2.62], 0.015, M.metal);
  cyl(g, [4.48, 1.5, 2.56], [4.48, 1.5, 2.57], 0.02, M.black);
}

function cabinetRun(g, x0, x1, z0, z1, front) {
  box(g, x0, 0.05, z0, x1, 0.84, z1, M.oak);
  box(g, x0 - 0.018, 0.84, z0, x1 + 0.018, 0.89, z1, M.oakLight);
  if (!front) return;
  const n = Math.max(1, Math.round((z1 - z0) / 0.55)), step = (z1 - z0) / n;
  const x = front < 0 ? x0 : x1;
  for (let i = 0; i < n; i++) {
    const a = z0 + i * step + 0.02, b = z0 + (i + 1) * step - 0.02;
    const [p, q] = front < 0 ? [x - 0.013, x] : [x, x + 0.013];
    box(g, p, 0.1, a, q, 0.8, b, M.oakLight);
    const [r, s] = front < 0 ? [p - 0.025, p] : [q, q + 0.025];
    box(g, r, 0.69, (a + b) / 2 - 0.11, s, 0.715, (a + b) / 2 + 0.11, M.black);
  }
}

function diningChair(g, z) {
  soft(g, -2.75, 0.42, z - 0.2, -2.35, 0.48, z + 0.2, M.chair, 0.025);
  soft(g, -2.38, 0.5, z - 0.19, -2.33, 0.86, z + 0.19, M.chair, 0.02);
  for (const x of [-2.71, -2.38]) for (const dz of [-0.16, 0.16]) box(g, x - 0.018, 0, z + dz - 0.018, x + 0.018, 0.43, z + dz + 0.018, M.oak);
}

const screen = () => new THREE.MeshBasicMaterial({ color: '#10161a' });

const BUILD = {
  fridge(g) {
    box(g, -3.44, 0.02, -1.75, -2.87, 1.76, -1.13, M.steel);
    box(g, -2.87, 0.03, -1.74, -2.85, 1.1, -1.14, M.metal);
    box(g, -2.87, 1.12, -1.74, -2.85, 1.75, -1.14, M.metal);
    box(g, -2.84, 0.6, -1.68, -2.82, 1.05, -1.65, M.black);
    box(g, -2.84, 1.17, -1.68, -2.82, 1.45, -1.65, M.black);
  },
  counterN(g) { cabinetRun(g, -2.84, -1.72, -2.03, -1.51); },
  ksink(g) {
    cabinetRun(g, -1.69, -1.15, -2.0, -0.9, -1);
    box(g, -1.62, 0.89, -1.58, -1.22, 0.9, -1.0, M.metal);
    box(g, -1.57, 0.9, -1.53, -1.27, 0.903, -1.05, M.black);
    cyl(g, [-1.2, 0.89, -1.29], [-1.2, 1.12, -1.29], 0.016, M.metal);
    cyl(g, [-1.2, 1.12, -1.29], [-1.4, 1.1, -1.29], 0.014, M.metal);
  },
  stove(g, fx) {
    cabinetRun(g, -1.69, -1.15, -0.9, 0.2, -1);
    box(g, -1.66, 0.89, -0.63, -1.2, 0.905, -0.05, M.black);
    for (const x of [-1.54, -1.32]) for (const z of [-0.49, -0.19]) cyl(g, [x, 0.905, z], [x, 0.912, z], 0.08, M.chair);
    fx.pan = new THREE.Group();
    cyl(fx.pan, [-1.54, 0.915, -0.49], [-1.54, 0.96, -0.49], 0.1, M.black, 0.12);
    cyl(fx.pan, [-1.54, 0.955, -0.49], [-1.54, 0.965, -0.49], 0.1, lambert('#d9692e'));
    cyl(fx.pan, [-1.65, 0.945, -0.49], [-1.86, 0.97, -0.44], 0.014, M.black);
    g.add(fx.pan);
  },
  counterE(g) {
    cabinetRun(g, -1.69, -1.15, 0.2, 0.99, -1);
    box(g, -1.6, 0.89, 0.38, -1.3, 0.905, 0.62, M.oak);
    cyl(g, [-1.28, 0.89, 0.8], [-1.28, 1.04, 0.8], 0.05, M.duvet);
  },
  coffee(g) {
    cabinetRun(g, -3.46, -2.92, -1.07, 0.62, 1);
    box(g, -3.38, 0.89, -0.35, -3.08, 1.2, -0.08, M.black);
    box(g, -3.08, 1.08, -0.33, -2.98, 1.19, -0.1, M.metal);
    cyl(g, [-3.02, 0.89, -0.21], [-3.02, 0.98, -0.21], 0.035, M.porcelain);
    soft(g, -3.4, 0.89, 0.2, -3.15, 1.06, 0.5, M.steel, 0.03);
  },
  table(g) {
    box(g, -3.43, 0.72, 2.2, -2.8, 0.77, 3.41, M.oakLight);
    for (const x of [-3.38, -2.87]) for (const z of [2.26, 3.35]) box(g, x - 0.025, 0, z - 0.025, x + 0.025, 0.72, z + 0.025, M.black);
    cyl(g, [-3.2, 0.77, 2.95], [-3.2, 0.83, 2.95], 0.08, M.porcelain, 0.14);
    for (const [x, z] of [[-3.24, 2.93], [-3.15, 2.98], [-3.2, 3.01]]) {
      const apple = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), M.pot);
      apple.position.set(x, 0.86, z);
      g.add(apple);
    }
  },
  chair(g) { diningChair(g, 2.47); },
  chair2(g) { diningChair(g, 3.13); },

  tub(g, fx) {
    // A shell of four sides and a bottom reads as a tub and keeps the inside open.
    box(g, -0.99, 0.08, -1.78, -0.32, 0.22, -0.14, M.porcelain);
    soft(g, -1.03, 0.06, -1.83, -0.94, 0.59, -0.09, M.porcelain, 0.04);
    soft(g, -0.37, 0.06, -1.83, -0.28, 0.59, -0.09, M.porcelain, 0.04);
    soft(g, -1.03, 0.06, -1.83, -0.28, 0.59, -1.74, M.porcelain, 0.04);
    soft(g, -1.03, 0.06, -0.18, -0.28, 0.59, -0.09, M.porcelain, 0.04);
    cyl(g, [-1.02, 0.6, -1.34], [-1.02, 2.12, -1.34], 0.014, M.metal);
    cyl(g, [-1.02, 2.12, -1.34], [-0.74, 2.12, -1.34], 0.014, M.metal);
    cyl(g, [-0.74, 2.12, -1.34], [-0.74, 2.07, -1.34], 0.02, M.metal, 0.09);
    cyl(g, [-1.02, 0.83, -1.41], [-1.02, 0.83, -1.27], 0.03, M.metal);

    fx.bath = new THREE.Group();
    box(fx.bath, -0.95, 0.4, -1.75, -0.36, 0.45, -0.17, M.water);
    for (let i = 0; i < 70; i++) {
      const s = 0.05 + ((i * 37) % 10) * 0.007;
      const b = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6), M.foam);
      b.position.set(-0.89 + ((i * 53) % 48) / 100, 0.46 + ((i * 29) % 10) * 0.009, -1.7 + ((i * 71) % 148) / 100);
      fx.bath.add(b);
    }
    fx.shower = new THREE.Group();
    const rail = 2.0;
    const folds = new THREE.PlaneGeometry(1.7, rail - 0.35, 60, 1);
    const p = folds.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 34) * 0.022);
    folds.computeVertexNormals();
    const side = new THREE.Mesh(folds, M.curtain);
    side.rotation.y = Math.PI / 2;
    side.position.set(-0.27, 0.35 + (rail - 0.35) / 2, -0.96);
    const end = new THREE.Mesh(folds, M.curtain);
    end.scale.x = 0.44;
    end.position.set(-0.655, side.position.y, -0.12);
    fx.shower.add(side, end);
    cyl(fx.shower, [-0.27, rail, -1.82], [-0.27, rail, -0.12], 0.012, M.metal);
    cyl(fx.shower, [-1.03, rail, -0.12], [-0.27, rail, -0.12], 0.012, M.metal);
    fx.drops = [];
    for (let i = 0; i < 40; i++) {
      const d = box(fx.shower, -0.003, -0.04, -0.003, 0.003, 0.04, 0.003, M.water);
      d.castShadow = false;
      d.position.set(-0.74 + (((i * 31) % 20) - 10) * 0.013, 0, -1.34 + (((i * 17) % 20) - 10) * 0.013);
      fx.drops.push(d);
    }
    g.add(fx.bath, fx.shower);
  },
  bsink(g) {
    soft(g, -0.98, 0.05, 0.15, -0.35, 0.76, 0.85, M.cabinet, 0.03);
    soft(g, -1.0, 0.76, 0.13, -0.33, 0.84, 0.87, M.porcelain, 0.03);
    box(g, -0.84, 0.84, 0.28, -0.42, 0.845, 0.72, M.inner);
    cyl(g, [-0.92, 0.84, 0.5], [-0.92, 0.99, 0.5], 0.02, M.metal);
    cyl(g, [-0.92, 0.98, 0.5], [-0.77, 0.96, 0.5], 0.016, M.metal);
    cyl(g, [-0.92, 0.84, 0.74], [-0.92, 0.93, 0.74], 0.03, M.duvet);
  },
  washer(g) {
    soft(g, -1.0, 0.01, 0.98, -0.34, 0.86, 1.64, M.porcelain, 0.02);
    cyl(g, [-0.35, 0.42, 1.31], [-0.32, 0.42, 1.31], 0.22, M.black, 0.22, 32);
    cyl(g, [-0.33, 0.42, 1.31], [-0.31, 0.42, 1.31], 0.16, M.glassDark, 0.16, 32);
    box(g, -0.345, 0.72, 1.02, -0.335, 0.82, 1.6, M.inner);
  },
  toilet(g) {
    cyl(g, [0.77, 0, -1.13], [0.77, 0.3, -1.13], 0.13, M.porcelain, 0.12);
    const bowl = cyl(g, [0.77, 0.26, -1.13], [0.77, 0.45, -1.13], 0.13, M.porcelain, 0.2, 28);
    bowl.scale.z = 1.35;
    const seat = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.035, 10, 32), M.porcelain);
    seat.rotation.x = Math.PI / 2;
    seat.scale.set(1, 1.35, 1);
    seat.position.set(0.77, 0.46, -1.13);
    const water = cyl(g, [0.77, 0.44, -1.13], [0.77, 0.452, -1.13], 0.13, M.inner);
    water.scale.z = 1.35;
    g.add(seat);
    soft(g, 0.57, 0.4, -1.55, 0.97, 0.84, -1.37, M.porcelain, 0.03);
    cyl(g, [0.77, 0.84, -1.46], [0.77, 0.855, -1.46], 0.03, M.metal);
  },
  shaft(g) {
    cyl(g, [0.68, 0, -1.88], [0.68, WALL_H, -1.88], 0.04, M.glassDark);
    cyl(g, [0.88, 0, -1.87], [0.88, WALL_H, -1.87], 0.075, M.pipe);
    box(g, 0.55, 0, -2.05, 0.58, 0.55, -1.57, M.tile);
    box(g, 0.55, 0, -1.6, 1.05, 0.55, -1.57, M.tile);
  },
  door: frontDoor,

  tv(g, fx) {
    box(g, -3.54, 0.08, 4.97, -3.14, 0.45, 6.53, M.oak);
    for (let i = 0; i < 3; i++) box(g, -3.14, 0.11, 5.0 + i * 0.51, -3.125, 0.42, 5.48 + i * 0.51, M.oakLight);
    box(g, -3.4, 0.45, 5.5, -3.2, 0.47, 6.0, M.black);
    box(g, -3.33, 0.46, 5.7, -3.28, 0.6, 5.8, M.black);
    box(g, -3.34, 0.56, 5.1, -3.28, 1.36, 6.4, M.black);
    fx.tv = box(g, -3.28, 0.59, 5.13, -3.275, 1.33, 6.37, screen());
  },
  sofa(g) {
    soft(g, -1.32, 0.1, 4.77, -0.44, 0.34, 6.73, M.sofa, 0.05);
    soft(g, -1.33, 0.3, 4.98, -0.66, 0.44, 5.75, M.sofaLight, 0.05);
    soft(g, -1.33, 0.3, 5.75, -0.66, 0.44, 6.52, M.sofaLight, 0.05);
    soft(g, -0.7, 0.3, 4.77, -0.43, 0.84, 6.73, M.sofa, 0.09);
    soft(g, -1.33, 0.1, 4.76, -0.44, 0.6, 4.98, M.sofa, 0.08);
    soft(g, -1.33, 0.1, 6.52, -0.44, 0.6, 6.74, M.sofa, 0.08);
    const cushion = soft(g, -0.86, 0.44, 5.02, -0.7, 0.78, 5.36, M.duvet, 0.07);
    cushion.rotation.z = -0.2;
  },
  ctable(g) {
    box(g, -2.4, 0.33, 5.35, -1.98, 0.38, 6.15, M.oakLight);
    for (const x of [-2.36, -2.02]) for (const z of [5.39, 6.11]) box(g, x - 0.02, 0, z - 0.02, x + 0.02, 0.33, z + 0.02, M.black);
    box(g, -2.28, 0.38, 5.5, -2.1, 0.41, 5.75, M.duvet);
  },
  desk(g, fx) {
    box(g, -3.4, 0.71, 7.12, -1.95, 0.75, 7.74, M.oakLight);
    for (const x of [-3.36, -1.99]) box(g, x - 0.02, 0, 7.15, x + 0.02, 0.71, 7.71, M.black);
    box(g, -2.78, 0.75, 7.52, -2.56, 0.765, 7.68, M.black);
    box(g, -2.7, 0.76, 7.6, -2.64, 0.92, 7.63, M.black);
    box(g, -3.0, 0.88, 7.56, -2.34, 1.27, 7.6, M.black);
    fx.monitor = box(g, -2.98, 0.9, 7.555, -2.36, 1.25, 7.56, screen());
    box(g, -2.85, 0.75, 7.24, -2.5, 0.765, 7.36, M.chair);
    box(g, -2.42, 0.75, 7.26, -2.36, 0.77, 7.35, M.chair);
    box(g, -3.32, 0.75, 7.3, -3.14, 1.15, 7.7, M.black); // the PC
  },
  deskchair(g) {
    soft(g, -2.9, 0.42, 6.7, -2.44, 0.5, 7.12, M.duvet, 0.03);
    soft(g, -2.87, 0.55, 6.66, -2.47, 1.0, 6.72, M.duvet, 0.025);
    cyl(g, [-2.67, 0.08, 6.91], [-2.67, 0.43, 6.91], 0.03, M.black);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      cyl(g, [-2.67, 0.09, 6.91], [-2.67 + Math.cos(a) * 0.23, 0.04, 6.91 + Math.sin(a) * 0.23], 0.02, M.black);
    }
  },
  shelf(g) {
    box(g, 0.66, 0, 4.9, 0.69, 1.9, 6.3, M.oak);
    for (const z of [4.9, 6.27]) box(g, 0.36, 0, z, 0.69, 1.9, z + 0.03, M.oak);
    const colours = ['#2f5fd0', '#c4694a', '#e0b64c', '#3f7a4c', '#ece8df', '#6d4b7a', '#1d3f94', '#7ca9b9'].map((c) => lambert(c));
    for (let row = 0; row < 5; row++) {
      const y = 0.05 + row * 0.45;
      box(g, 0.36, y, 4.93, 0.66, y + 0.03, 6.27, M.oak);
      if (row === 4) break;
      let z = 4.95;
      for (let i = row * 7; z < 6.1 - ((row * 3) % 4) * 0.12; i++) {
        const t = 0.03 + ((i * 13) % 5) * 0.008;
        box(g, 0.44, y + 0.03, z, 0.63, y + 0.24 + ((i * 11) % 6) * 0.02, z + t, colours[(i * 5) % 8]);
        z += t + 0.003;
      }
    }
  },
  plant(g) {
    cyl(g, [-3.25, 0, 4.07], [-3.25, 0.36, 4.07], 0.14, M.pot, 0.19);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4, h = 0.6 + (i % 5) * 0.16, r = 0.13 + (i % 3) * 0.05;
      const top = [-3.25 + Math.cos(a) * r, h, 4.07 + Math.sin(a) * r];
      cyl(g, [-3.25, 0.32, 4.07], top, 0.01, M.leaf, 0.007, 6);
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.13, 10), M.leaf);
      leaf.position.set(...top);
      leaf.rotation.set(-1.0, 0, 0);
      leaf.rotation.y = a;
      leaf.scale.y = 1.3;
      leaf.castShadow = true;
      g.add(leaf);
    }
  },

  bed(g, fx) {
    box(g, 2.97, 0.12, 5.02, 4.96, 0.32, 6.58, M.oak);
    box(g, 4.95, 0, 5.0, 5.02, 1.0, 6.6, M.oak);
    for (const x of [3.03, 4.85]) for (const z of [5.08, 6.52]) box(g, x - 0.04, 0, z - 0.04, x + 0.04, 0.13, z + 0.04, M.darkWood);
    soft(g, 2.98, 0.3, 5.04, 4.95, 0.52, 6.56, M.linen, 0.06);
    for (const z of [5.1, 5.85]) soft(g, 4.5, 0.49, z, 4.92, 0.62, z + 0.65, M.linen, 0.055);
    fx.duvetFlat = soft(g, 2.96, 0.38, 5.02, 4.42, 0.57, 6.58, M.duvet, 0.05);
    fx.duvetUsed = new THREE.Group();
    soft(fx.duvetUsed, 2.96, 0.38, 5.02, 4.42, 0.6, 6.58, M.duvet, 0.05);
    soft(fx.duvetUsed, 3.0, 0.42, 5.12, 4.46, 0.82, 5.74, M.duvet, 0.16);
    g.add(fx.duvetUsed);
  },
  nightstand(g) {
    box(g, 4.6, 0.08, 4.52, 5.0, 0.48, 4.92, M.oak);
    box(g, 4.63, 0.28, 4.92, 4.97, 0.45, 4.93, M.oakLight);
    cyl(g, [4.8, 0.48, 4.7], [4.8, 0.66, 4.7], 0.015, M.metal);
    cyl(g, [4.8, 0.62, 4.7], [4.8, 0.8, 4.7], 0.12, M.linen, 0.08);
  },
  wardrobe(g) {
    box(g, 0.82, 0.04, 5.3, 1.38, 2.05, 7.1, M.cabinet);
    for (let i = 0; i < 3; i++) {
      box(g, 1.38, 0.08, 5.32 + i * 0.6, 1.395, 2.02, 5.88 + i * 0.6, M.frame);
      box(g, 1.395, 0.95, 5.78 + i * 0.6, 1.42, 1.2, 5.8 + i * 0.6, M.metal);
    }
  },
  mat(g) { soft(g, 2.0, 0.005, 6.95, 3.95, 0.03, 7.6, M.mat, 0.01); },
};

export function buildFlat(scene) {
  const glass = new THREE.MeshBasicMaterial({ color: '#bfe0f5', transparent: true, opacity: 0.55 });
  const floors = buildFloors(scene);
  const walls = buildWalls(scene, glass);
  const fx = {};
  const targets = [];
  const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });

  for (const o of OBJECTS) {
    const g = new THREE.Group();
    BUILD[o.id](g, fx);
    scene.add(g);
    const [x0, z0, x1, z1] = o.box;
    const hit = box(scene, x0, 0, z0, x1, o.h, z1, hitMaterial);
    hit.castShadow = hit.receiveShadow = false;
    hit.userData.object = o.id;
    targets.push(hit);
  }

  // Rugs are decoration only.
  box(scene, -2.95, 0.001, 4.85, -1.15, 0.014, 6.65, M.rug);
  box(scene, 2.3, 0.001, 4.35, 4.3, 0.014, 6.2, M.rug2);

  // Things that come and go.
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.32, 28), lambert('#e3c94f', { transparent: true, opacity: 0.8 }));
  puddle.rotation.x = -Math.PI / 2;
  puddle.scale.y = 0.75;
  puddle.position.y = 0.017;
  puddle.userData.object = 'puddle';
  scene.add(puddle);
  targets.push(puddle);
  fx.puddle = puddle;

  fx.bag = new THREE.Group();
  box(fx.bag, 4.62, 0, 2.66, 4.88, 0.36, 2.84, M.paper);
  cyl(fx.bag, [4.7, 0.3, 2.75], [4.67, 0.52, 2.73], 0.025, M.oakLight);
  cyl(fx.bag, [4.8, 0.3, 2.75], [4.83, 0.46, 2.76], 0.05, M.leaf);
  fx.bag.visible = false;
  scene.add(fx.bag);

  return { floors, walls, fx, targets, glass };
}

/** mode: 'cutaway' lowers whatever blocks the view, 'up' and 'down' treat all walls alike. */
export function showWalls(walls, mode, cameraDir) {
  for (const w of walls) {
    const facesAway = !!w.out && w.out[0] * cameraDir.x + w.out[1] * cameraDir.z < -0.12;
    const full = mode === 'up' || (mode === 'cutaway' && facesAway);
    w.full.visible = full;
    w.low.visible = !full;
  }
}
