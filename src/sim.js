// Game rules. Knows nothing about rendering: the view reads its state every frame.
import { objectById, ROOMS } from './layout.js';
import { ACTIONS, GROCERY_PORTIONS } from './actions.js';
import { findPath, isWalkable } from './nav.js';

export const NEEDS = ['hunger', 'energy', 'bladder', 'hygiene', 'fun', 'social'];
/** Points lost per game hour. */
const DECAY = { hunger: 6, energy: 5.4, bladder: 10, hygiene: 4, fun: 6, social: 3.2 };
const WALK_SPEED = 1.35; // metres per game minute, which is one second at normal speed
const DELIVERY_MINUTES = 40;
const MAX_STEP = 0.1;
const MAX_QUEUE = 6;

const clamp = (v) => Math.max(0, Math.min(100, v));
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export class Sim {
  constructor(saved) {
    this.time = 8 * 60; // minutes since midnight of day 1
    this.needs = { hunger: 62, energy: 88, bladder: 55, hygiene: 66, fun: 58, social: 64 };
    this.money = 150;
    this.food = 5;
    this.outfit = 0;
    this.pos = { x: 2.6, z: 4.6 };
    this.heading = 0;
    this.freeWill = true;
    this.puddle = null;
    this.bag = false;
    this.deliveryAt = null;
    if (saved) Object.assign(this, saved);

    this.queue = [];
    this.current = null;
    this.path = [];
    this.idleFor = 0;
    this.thought = null;
    this.nextId = 1;
    this.onMessage = () => {};
  }

  /** The part of the state worth keeping between visits. */
  snapshot() {
    const { time, needs, money, food, outfit, pos, heading, freeWill, puddle, bag, deliveryAt } = this;
    return { time, needs, money, food, outfit, pos, heading, freeWill, puddle, bag, deliveryAt };
  }

  get day() { return Math.floor(this.time / 1440) + 1; }
  get hour() { return (this.time % 1440) / 60; }
  get mood() {
    const v = Object.values(this.needs);
    return 0.55 * (v.reduce((a, b) => a + b, 0) / v.length) + 0.45 * Math.min(...v);
  }
  get step() {
    return this.current?.phase === 'do' ? this.current.action.steps[this.current.index] : null;
  }

  /** Why an action cannot be done right now, or null if it can. */
  blocked(action) {
    if (action.food > this.food) return this.food ? 'Not enough food' : 'No food left';
    if (action.price > this.money) return 'Not enough money';
    if (action.minEnergy > this.needs.energy) return 'Too tired';
    if (action.id === 'order' && (this.deliveryAt !== null || this.bag)) return 'Already ordered';
    if (action.needs && !this[action.needs]) return 'Nothing there yet';
    return null;
  }

  enqueue(id, { auto = false, target = null } = {}) {
    const action = ACTIONS[id];
    if (!auto) {
      // The player always outranks his own ideas.
      this.queue = this.queue.filter((q) => !q.auto);
      if (this.current?.auto && this.current.action.id !== 'passout') this.#finish();
      if (this.queue.length >= MAX_QUEUE) {
        this.onMessage('One thing at a time. The queue is full.');
        return;
      }
    }
    this.queue.push({ key: this.nextId++, action, auto, target });
  }

  cancel(key) {
    if (this.current && this.current.key === key) {
      if (this.current.action.id !== 'passout') this.#finish();
    } else this.queue = this.queue.filter((q) => q.key !== key);
  }

  think(text, minutes = 6) {
    this.thought = { text, until: this.time + minutes };
  }

  /** Advance by a number of game minutes. */
  advance(minutes) {
    while (minutes > 1e-9) {
      const dt = Math.min(MAX_STEP, minutes);
      this.#tick(dt);
      minutes -= dt;
    }
  }

  #tick(dt) {
    this.time += dt;
    if (this.thought && this.time > this.thought.until) this.thought = null;
    this.#decay(dt);
    this.#emergencies();
    if (this.deliveryAt !== null && this.time >= this.deliveryAt) {
      this.deliveryAt = null;
      this.bag = true;
      this.onMessage('Doorbell! The groceries are at the door.');
      this.enqueue('unpack', { auto: true });
    }

    if (!this.current && this.queue.length) this.#start(this.queue.shift());
    if (this.current) {
      this.idleFor = 0;
      if (this.current.phase === 'walk') this.#walk(dt);
      else this.#perform(dt);
    } else {
      this.idleFor += dt;
      if (this.freeWill && this.idleFor > 6) {
        this.idleFor = 0;
        this.#decide();
      }
    }
  }

  #decay(dt) {
    const asleep = ['sleep', 'nap', 'floor'].includes(this.step?.anim);
    for (const n of NEEDS) {
      if (asleep && n === 'energy') continue;
      this.needs[n] = clamp(this.needs[n] - (DECAY[n] / 60) * dt * (asleep ? 0.35 : 1));
    }
  }

  #emergencies() {
    if (this.needs.bladder <= 0 && this.step?.anim !== 'toilet') {
      this.needs.bladder = 100;
      this.needs.hygiene = clamp(this.needs.hygiene - 50);
      this.needs.fun = clamp(this.needs.fun - 15);
      this.puddle = { ...this.pos };
      this.#finish();
      this.think('Oh no…', 15);
      this.onMessage('Modry did not make it to the toilet.');
      this.enqueue('mop', { auto: true });
    }
    if (this.needs.energy <= 0 && !['passout', 'sleep', 'nap'].includes(this.current?.action.id)) {
      this.#finish();
      this.queue = [];
      this.onMessage('Modry passed out from exhaustion.');
      this.#start({ key: this.nextId++, action: ACTIONS.passout, auto: true });
    }
  }

  #start(item) {
    const reason = this.blocked(item.action);
    if (reason) {
      this.think(`${reason}!`);
      if (!item.auto) this.onMessage(`${item.action.label}: ${reason.toLowerCase()}.`);
      return;
    }
    this.food -= item.action.food ?? 0;
    this.current = { ...item, index: -1, elapsed: 0, phase: 'walk' };
    this.#nextStep();
  }

  #nextStep() {
    const c = this.current;
    c.index++;
    c.elapsed = 0;
    const step = c.action.steps[c.index];
    const isGoto = c.action.id === 'goto';
    if (!step && !(isGoto && c.index === 0)) {
      const done = c.action;
      this.#finish();
      this.#effect(done.effect);
      return;
    }
    let target = null;
    if (isGoto) target = c.target;
    else if (step.at === 'puddle') target = this.puddle;
    else if (step.at) {
      const [x, z, rot] = objectById[step.at].spot;
      target = { x, z, rot };
    }
    c.arriveHeading = target?.rot;
    this.path = target ? findPath(this.pos, target) ?? [] : [];
    c.phase = 'walk';
    if (!this.path.length) this.#arrive();
  }

  #walk(dt) {
    let left = WALK_SPEED * dt * (this.needs.hunger <= 0 || this.needs.energy < 8 ? 0.6 : 1);
    while (left > 0 && this.path.length) {
      const p = this.path[0];
      const dx = p.x - this.pos.x, dz = p.z - this.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 1e-4) this.heading = Math.atan2(dx, dz);
      if (d <= left) {
        this.pos = { x: p.x, z: p.z };
        this.path.shift();
        left -= d;
      } else {
        this.pos = { x: this.pos.x + (dx / d) * left, z: this.pos.z + (dz / d) * left };
        left = 0;
      }
    }
    if (!this.path.length) this.#arrive();
  }

  #arrive() {
    const c = this.current;
    if (c.action.id === 'goto') return this.#nextStep();
    if (c.arriveHeading !== undefined) this.heading = c.arriveHeading;
    c.phase = 'do';
  }

  #perform(dt) {
    const c = this.current;
    const step = c.action.steps[c.index];
    c.elapsed += dt;
    for (const [need, total] of Object.entries(step.gain ?? {})) {
      this.needs[need] = clamp(this.needs[need] + (total / step.min) * dt);
    }
    if (step.pay) this.money += step.pay * dt;
    if (c.elapsed >= step.min || (step.until && this.needs[step.until] >= 99.9)) this.#nextStep();
  }

  #finish() {
    this.current = null;
    this.path = [];
  }

  #effect(effect) {
    if (effect === 'outfit') this.outfit++;
    if (effect === 'mop') this.puddle = null;
    if (effect === 'locked') this.think(pick(['Nope. I live here now.', 'It is cold out there.', 'Outside is overrated.']), 10);
    if (effect === 'order') {
      this.money -= ACTIONS.order.price;
      this.deliveryAt = this.time + DELIVERY_MINUTES;
      this.onMessage('Groceries ordered. They will be here in 40 minutes.');
    }
    if (effect === 'unpack') {
      this.bag = false;
      this.food += GROCERY_PORTIONS;
      this.onMessage(`The fridge is stocked: ${this.food} portions.`);
    }
  }

  /** Free will: pick something sensible when he has nothing to do. */
  #decide() {
    const n = this.needs;
    const night = this.hour >= 22 || this.hour < 6;
    const canOrder = !this.blocked(ACTIONS.order);
    const go = (id, thought) => {
      if (thought) this.think(thought);
      this.enqueue(id, { auto: true });
    };

    if (n.bladder < 35) return go('toilet', 'Gotta go.');
    if (this.puddle) return go('mop');
    if (this.bag) return go('unpack');
    if (n.energy < 18) return go('sleep', 'So tired…');
    if (n.hunger < 45) {
      if (this.food >= 2) return go('cook', 'I could eat.');
      if (this.food >= 1) return go('snack', 'I could eat.');
      if (canOrder) return go('order', 'The fridge is empty.');
      if (this.deliveryAt === null) return go('work', 'Food costs money.');
    }
    if (n.hygiene < 35) return go('shower', 'I smell.');
    if (night && n.energy < 70) return go(n.bladder < 60 ? 'toilet' : 'sleep');
    if (this.food < 2 && canOrder) return go('order');
    if (n.fun < 40) return go(pick(['tv', 'game', 'read']), 'Bored.');
    if (n.social < 40) return go(pick(['call', 'chat']), 'Who is around?');
    if (!night && this.money < 200 && n.energy > 40 && n.fun > 45) return go('work');
    if (Math.random() < 0.35) return go(pick(['coffee', 'plant', 'read', 'tv', 'dance', 'pushups', 'teeth']));
    this.#wander();
  }

  #wander() {
    for (let i = 0; i < 20; i++) {
      const r = pick(ROOMS);
      const target = { x: r.x0 + Math.random() * (r.x1 - r.x0), z: r.z0 + Math.random() * (r.z1 - r.z0) };
      if (isWalkable(target.x, target.z)) return this.enqueue('goto', { auto: true, target });
    }
  }
}
