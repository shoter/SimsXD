import test from 'node:test';
import assert from 'node:assert/strict';
import { OBJECTS, ROOMS, DOORWAYS, objectById } from '../src/layout.js';
import { ACTIONS } from '../src/actions.js';
import { findPath, isWalkable } from '../src/nav.js';
import { Sim, NEEDS } from '../src/sim.js';

const inFlat = ({ x, z }) =>
  [...ROOMS, ...DOORWAYS].some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);

test('every usable object can be reached from the start', () => {
  for (const o of OBJECTS.filter((o) => o.spot)) {
    const [x, z] = o.spot;
    assert.ok(isWalkable(x, z), `${o.id}: the spot is blocked`);
    const path = findPath(new Sim().pos, { x, z });
    assert.ok(path, `${o.id}: no path`);
    assert.ok(Math.hypot(path.at(-1).x - x, path.at(-1).z - z) < 0.01, `${o.id}: stops short`);
  }
});

test('every room can be reached and nothing outside can', () => {
  const from = new Sim().pos;
  for (const r of ROOMS) assert.ok(findPath(from, { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 }), r.id);
  // Beyond the front door, beyond a window, far away.
  for (const target of [{ x: 4.48, z: 1 }, { x: -2, z: -4 }, { x: 60, z: 60 }]) {
    assert.ok(findPath(from, target).every(inFlat));
  }
});

test('actions refer to things that exist', () => {
  for (const a of Object.values(ACTIONS)) {
    for (const s of a.steps) {
      if (!s.at || s.at === 'puddle') continue;
      assert.ok(objectById[s.at]?.spot, `${a.id}: ${s.at}`);
      if (s.seat) assert.ok(objectById[s.at].seats?.[s.seat], `${a.id}: ${s.at}.${s.seat}`);
    }
  }
});

test('cooking feeds him and uses up food', () => {
  const sim = new Sim();
  sim.freeWill = false;
  sim.needs.hunger = 10;
  sim.enqueue('cook');
  sim.advance(90);
  assert.equal(sim.food, 3);
  assert.ok(sim.needs.hunger > 75);
  assert.equal(sim.current, null);
});

test('without food he cannot cook, and groceries fix that', () => {
  const sim = new Sim();
  sim.freeWill = false;
  sim.food = 0;
  sim.enqueue('cook');
  sim.advance(1);
  assert.equal(sim.current, null);
  sim.enqueue('order');
  sim.advance(90);
  assert.equal(sim.food, 8);
  assert.equal(sim.money, 90);
});

test('trying to leave gets him nowhere', () => {
  const sim = new Sim();
  sim.freeWill = false;
  sim.enqueue('leave');
  sim.advance(12);
  assert.ok(sim.thought);
  assert.ok(inFlat(sim.pos));
});

test('neglect ends in a puddle, then he cleans it up', () => {
  const sim = new Sim();
  sim.freeWill = false;
  sim.needs.bladder = 0.5;
  sim.advance(5);
  assert.ok(sim.puddle);
  sim.advance(20);
  assert.equal(sim.puddle, null);
});

test('left alone for two weeks he copes and never leaves the flat', () => {
  const sim = new Sim();
  const messages = [];
  sim.onMessage = (m) => messages.push(m);
  const low = Object.fromEntries(NEEDS.map((n) => [n, 100]));
  for (let t = 0; t < 14 * 1440; t += 5) {
    sim.advance(5);
    assert.ok(inFlat(sim.pos), `outside at ${JSON.stringify(sim.pos)}`);
    for (const n of NEEDS) low[n] = Math.min(low[n], sim.needs[n]);
  }
  for (const n of NEEDS) assert.ok(low[n] > 0, `${n} hit zero`);
  assert.ok(sim.money >= 0);
  assert.ok(!messages.some((m) => m.includes('passed out')));
});
