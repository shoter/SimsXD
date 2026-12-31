// Grid A* over the flat. A cell is walkable only inside a room or doorway, so there
// is no path to anywhere outside the flat.
import { ROOMS, DOORWAYS, OBJECTS, wallSolids } from './layout.js';

const CELL = 0.08;
const RADIUS = 0.17;
const X0 = -3.6, Z0 = -2.1, X1 = 5.1, Z1 = 7.8;
const COLS = Math.ceil((X1 - X0) / CELL);
const ROWS = Math.ceil((Z1 - Z0) / CELL);

const areas = [...ROOMS, ...DOORWAYS];
const solids = [...wallSolids(), ...OBJECTS.filter((o) => !o.flat).map((o) => o.box)];

export function isWalkable(x, z) {
  if (!areas.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1)) return false;
  return !solids.some(([x0, z0, x1, z1]) => {
    const dx = Math.max(x0 - x, 0, x - x1);
    const dz = Math.max(z0 - z, 0, z - z1);
    return Math.hypot(dx, dz) < RADIUS;
  });
}

const cx = (i) => X0 + ((i % COLS) + 0.5) * CELL;
const cz = (i) => Z0 + (Math.floor(i / COLS) + 0.5) * CELL;
const free = new Uint8Array(COLS * ROWS);
for (let i = 0; i < free.length; i++) free[i] = isWalkable(cx(i), cz(i)) ? 1 : 0;

function nearestFree(x, z) {
  let best = -1, bestD = Infinity;
  for (let i = 0; i < free.length; i++) {
    if (!free[i]) continue;
    const d = (cx(i) - x) ** 2 + (cz(i) - z) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

function clearLine(a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (CELL / 2));
  for (let i = 1; i < n; i++) {
    if (!isWalkable(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false;
  }
  return true;
}

const NEIGHBOURS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Way-points from one place to the closest walkable place to the target, or null. */
export function findPath(from, to) {
  const start = nearestFree(from.x, from.z);
  const goal = nearestFree(to.x, to.z);
  const cost = new Float32Array(free.length).fill(Infinity);
  const parent = new Int32Array(free.length).fill(-1);
  const h = (i) => Math.hypot(cx(i) - cx(goal), cz(i) - cz(goal)) / CELL;
  const heap = [];
  const push = (f, i) => {
    let k = heap.push([f, i]) - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (heap[p][0] <= heap[k][0]) break;
      [heap[p], heap[k]] = [heap[k], heap[p]];
      k = p;
    }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let k = 0; ;) {
        let m = k;
        for (const c of [2 * k + 1, 2 * k + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]];
        k = m;
      }
    }
    return top[1];
  };

  cost[start] = 0;
  push(h(start), start);
  const closed = new Uint8Array(free.length);
  while (heap.length) {
    const cur = pop();
    if (cur === goal) break;
    if (closed[cur]) continue;
    closed[cur] = 1;
    const col = cur % COLS, row = (cur - col) / COLS;
    for (const [dc, dr] of NEIGHBOURS) {
      const c = col + dc, r = row + dr;
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
      const next = r * COLS + c;
      if (!free[next]) continue;
      if (dc && dr && (!free[row * COLS + c] || !free[r * COLS + col])) continue; // no corner cutting
      const g = cost[cur] + (dc && dr ? Math.SQRT2 : 1);
      if (g < cost[next]) {
        cost[next] = g;
        parent[next] = cur;
        push(g + h(next), next);
      }
    }
  }
  if (cost[goal] === Infinity) return null;

  const cells = [];
  for (let i = goal; i !== -1; i = parent[i]) cells.unshift({ x: cx(i), z: cz(i) });
  if (isWalkable(to.x, to.z)) cells.push({ x: to.x, z: to.z });

  // Pull the string tight so he walks in straight lines, not along grid cells.
  const path = [];
  let at = { x: from.x, z: from.z };
  for (let i = 0; i < cells.length;) {
    let j = cells.length - 1;
    while (j > i && !clearLine(at, cells[j])) j--;
    path.push(cells[j]);
    at = cells[j];
    i = j + 1;
  }
  return path;
}
