// Floor plan and furniture, in metres. Pure data: shared by the simulation, the
// path-finder, the 3D view and the tests.
// x runs left to right, z from the kitchen/bathroom windows towards the rooms.

export const WALL_H = 2.63;

/** Walkable areas. The doorway strips join the rooms together. */
export const ROOMS = [
  { id: 'kitchen', name: 'Kitchen', x0: -3.48, z0: -2.05, x1: -1.15, z1: 3.64, floor: 'laminate' },
  { id: 'bath', name: 'Bathroom', x0: -1.05, z0: -2.05, x1: 1.05, z1: 2.05, floor: 'tile' },
  { id: 'vestibule', name: 'Vestibule', x0: -1.05, z0: 2.14, x1: 1.05, z1: 2.48, floor: 'tile' },
  { id: 'hall', name: 'Corridor', x0: -1.05, z0: 2.57, x1: 5.04, z1: 3.64, floor: 'laminate' },
  { id: 'living', name: 'Living room', x0: -3.58, z0: 3.74, x1: 0.69, z1: 7.76, floor: 'oak' },
  { id: 'bedroom', name: 'Bedroom', x0: 0.8, z0: 3.74, x1: 5.04, z1: 7.76, floor: 'oak' },
];
export const DOORWAYS = [
  { x0: -1.15, z0: 2.57, x1: -1.05, z1: 3.64, floor: 'laminate' }, // kitchen - corridor
  { x0: -0.48, z0: 2.05, x1: 0.48, z1: 2.14, floor: 'tile' }, // bathroom - vestibule
  { x0: -0.48, z0: 2.48, x1: 0.48, z1: 2.57, floor: 'tile' }, // vestibule - corridor
  { x0: -0.28, z0: 3.64, x1: 0.6, z1: 3.74, floor: 'oak' }, // corridor - living room
  { x0: 1.48, z0: 3.64, x1: 2.36, z1: 3.74, floor: 'oak' }, // corridor - bedroom
];

/**
 * Walls. `out` is the direction facing away from the flat (outer walls only).
 * Holes run along the wall's long axis from `a` to `b`; `open` ones are passable.
 */
const door = (a, b) => ({ a, b, y0: 0, y1: 2.1, open: true });
const win = (a, b, y0, y1) => ({ a, b, y0, y1, window: true });
export const WALLS = [
  { id: 'kitchenW', x0: -3.58, z0: -2.15, x1: -3.48, z1: 3.64, out: [-1, 0] },
  { id: 'kitchenN', x0: -3.58, z0: -2.15, x1: -1.05, z1: -2.05, out: [0, -1], holes: [win(-2.91, -1.79, 0.91, 2.5)] },
  { id: 'kitchenBath', x0: -1.15, z0: -2.05, x1: -1.05, z1: 2.57 },
  { id: 'bathN', x0: -1.05, z0: -2.15, x1: 1.15, z1: -2.05, out: [0, -1], holes: [win(-0.3, 0.42, 0.88, 2.5)] },
  { id: 'bathE', x0: 1.05, z0: -2.05, x1: 1.15, z1: 2.57, out: [1, 0] },
  { id: 'bathS', x0: -1.05, z0: 2.05, x1: 1.05, z1: 2.14, holes: [door(-0.48, 0.48)] },
  { id: 'vestS', x0: -1.05, z0: 2.48, x1: 1.05, z1: 2.57, holes: [door(-0.48, 0.48)] },
  // The front door is a hole in the wall for the eye only: it is never passable.
  { id: 'hallN', x0: 1.15, z0: 2.47, x1: 5.14, z1: 2.57, out: [0, -1], holes: [{ a: 4.1, b: 4.86, y0: 0, y1: 2.1, front: true }] },
  { id: 'east', x0: 5.04, z0: 2.57, x1: 5.14, z1: 7.86, out: [1, 0] },
  { id: 'roomsN', x0: -3.68, z0: 3.64, x1: 5.04, z1: 3.74, holes: [door(-0.28, 0.6), door(1.48, 2.36)] },
  { id: 'livingW', x0: -3.68, z0: 3.74, x1: -3.58, z1: 7.86, out: [-1, 0] },
  { id: 'south', x0: -3.58, z0: 7.76, x1: 5.04, z1: 7.86, out: [0, 1], holes: [win(-2.5, -0.9, 0.95, 2.35), win(2.2, 3.8, 0.95, 2.35)] },
  { id: 'partition', x0: 0.69, z0: 3.74, x1: 0.8, z1: 7.76 },
];

const W = -Math.PI / 2; // facing -x
const E = Math.PI / 2; // facing +x
const S = 0; // facing +z
const N = Math.PI; // facing -z

/**
 * Furniture. box = footprint [x0, z0, x1, z1], h = height for hit-testing,
 * spot = where Modry stands to use it, seats = where he ends up while using it.
 */
export const OBJECTS = [
  { id: 'fridge', name: 'Fridge', box: [-3.44, -1.75, -2.82, -1.13], h: 1.76, spot: [-2.5, -1.28, W] },
  { id: 'counterN', name: 'Cabinet', box: [-2.89, -2.03, -1.7, -1.51], h: 0.89 },
  { id: 'ksink', name: 'Kitchen sink', box: [-1.71, -2.0, -1.15, -0.9], h: 0.95, spot: [-1.97, -1.28, E] },
  { id: 'stove', name: 'Stove', box: [-1.71, -0.9, -1.15, 0.2], h: 0.93, spot: [-1.97, -0.34, E] },
  { id: 'counterE', name: 'Counter', box: [-1.71, 0.2, -1.15, 0.99], h: 0.89 },
  { id: 'coffee', name: 'Coffee machine', box: [-3.46, -1.07, -2.89, 0.62], h: 1.2, spot: [-2.62, -0.2, W] },
  { id: 'table', name: 'Dining table', box: [-3.44, 2.2, -2.8, 3.41], h: 0.77 },
  { id: 'chair', name: 'Dining chair', box: [-2.77, 2.27, -2.32, 2.68], h: 0.85, spot: [-2.05, 2.47, W], seats: { sit: [-2.52, 2.47, W] } },
  { id: 'chair2', name: 'Dining chair', box: [-2.77, 2.93, -2.32, 3.34], h: 0.85 },

  { id: 'tub', name: 'Bathtub', box: [-1.05, -1.83, -0.27, -0.09], h: 0.6, spot: [0.0, -0.75, W], seats: { bath: [-0.655, -1.35, S], shower: [-0.655, -1.2, N, 0.25] } },
  { id: 'bsink', name: 'Washbasin', box: [-1.05, 0.12, -0.33, 0.88], h: 1.0, spot: [-0.05, 0.5, W] },
  { id: 'washer', name: 'Washing machine', box: [-1.05, 0.95, -0.31, 1.66], h: 0.86, spot: [0.0, 1.3, W] },
  { id: 'toilet', name: 'Toilet', box: [0.55, -1.56, 1.0, -0.84], h: 0.85, spot: [0.7, -0.58, S], seats: { sit: [0.77, -1.13, S] } },
  { id: 'shaft', name: 'Riser shaft', box: [0.55, -2.05, 1.05, -1.56], h: 0.6 },

  { id: 'door', name: 'Front door', box: [4.1, 2.45, 4.86, 2.6], h: 2.1, spot: [4.48, 2.86, N] },

  { id: 'tv', name: 'TV', box: [-3.56, 4.95, -3.12, 6.55], h: 1.35, spot: [-2.85, 5.75, W] },
  { id: 'sofa', name: 'Sofa', box: [-1.35, 4.75, -0.42, 6.75], h: 0.85, spot: [-1.6, 5.75, W], seats: { sit: [-0.98, 5.75, W], nap: [-0.95, 6.62, S] } },
  { id: 'ctable', name: 'Coffee table', box: [-2.4, 5.35, -1.98, 6.15], h: 0.38 },
  { id: 'desk', name: 'Computer', box: [-3.4, 7.12, -1.95, 7.74], h: 1.25 },
  { id: 'deskchair', name: 'Desk chair', box: [-2.92, 6.68, -2.42, 7.12], h: 0.95, spot: [-2.15, 6.8, W], seats: { sit: [-2.67, 6.92, S] } },
  { id: 'shelf', name: 'Bookshelf', box: [0.35, 4.9, 0.69, 6.3], h: 1.9, spot: [0.08, 5.6, E] },
  { id: 'plant', name: 'Monstera', box: [-3.5, 3.82, -3.0, 4.32], h: 1.3, spot: [-2.75, 4.12, W] },

  { id: 'bed', name: 'Bed', box: [2.95, 5.0, 5.02, 6.6], h: 0.75, spot: [3.6, 4.72, S], seats: { sleep: [3.13, 5.42, W, 0.62] } },
  { id: 'nightstand', name: 'Nightstand', box: [4.58, 4.5, 5.02, 4.94], h: 0.5 },
  { id: 'wardrobe', name: 'Wardrobe', box: [0.8, 5.3, 1.4, 7.1], h: 2.05, spot: [1.7, 6.2, W] },
  { id: 'mat', name: 'Exercise mat', box: [2.0, 6.95, 3.95, 7.6], h: 0.05, flat: true, spot: [2.2, 7.27, E], seats: { pushup: [2.12, 7.27, E] } },
];

export const objectById = Object.fromEntries(OBJECTS.map((o) => [o.id, o]));

/** Solid stretches of every wall as [x0, z0, x1, z1]. */
export function wallSolids() {
  const out = [];
  for (const w of WALLS) for (const [a, b] of solidSpans(w, (h) => h.open)) {
    out.push(alongX(w) ? [a, w.z0, b, w.z1] : [w.x0, a, w.x1, b]);
  }
  return out;
}

export const alongX = (w) => w.x1 - w.x0 > w.z1 - w.z0;

/** Parts of the wall's long axis not covered by the holes that match `isGap`. */
export function solidSpans(w, isGap) {
  let from = alongX(w) ? w.x0 : w.z0;
  const end = alongX(w) ? w.x1 : w.z1;
  const spans = [];
  for (const h of (w.holes ?? []).filter(isGap)) {
    if (h.a > from) spans.push([from, h.a]);
    from = h.b;
  }
  if (end > from) spans.push([from, end]);
  return spans;
}

export function roomAt(x, z) {
  return ROOMS.find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
}
