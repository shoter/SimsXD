// The paper cards over the scene: needs, clock, queue, menu, bubble and messages.
import * as THREE from 'three';
import { NEEDS } from './sim.js';

const $ = (id) => document.getElementById(id);
const el = (tag, className, text) => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
};
const setText = (e, text) => { if (e.textContent !== text) e.textContent = text; };
const level = (v) => (v < 22 ? 'bad' : v < 48 ? 'mid' : 'good');
const COLOURS = { good: '#2f9e6b', mid: '#d99a1c', bad: '#d5433b' };
const moodWord = (m) => (m > 78 ? 'happy' : m > 60 ? 'content' : m > 45 ? 'fine' : m > 28 ? 'grumpy' : 'miserable');

export function createHud({ onCancel }) {
  const bars = {};
  for (const n of NEEDS) {
    const row = el('div', 'need', n[0].toUpperCase() + n.slice(1));
    const bar = el('div', 'bar');
    bar.setAttribute('role', 'meter');
    bar.setAttribute('aria-label', n);
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', '100');
    const fill = el('i');
    bar.append(fill);
    row.append(bar);
    $('needs').append(row);
    bars[n] = { bar, fill };
  }

  const menu = $('menu'), tip = $('tip'), bubble = $('bubble'), queue = $('queue');
  let queueKey = '';
  let returnFocus = null;
  const point = new THREE.Vector3();

  function closeMenu() {
    if (menu.hidden) return;
    menu.hidden = true;
    returnFocus?.focus?.();
    returnFocus = null;
  }

  return {
    closeMenu,

    openMenu(title, items, x, y) {
      tip.hidden = true;
      returnFocus = document.activeElement === document.body ? null : document.activeElement;
      menu.replaceChildren(el('h2', '', title));
      for (const item of items) {
        const b = el('button', '', item.label);
        b.setAttribute('role', 'menuitem');
        if (item.blocked) {
          b.disabled = true;
          b.append(el('small', '', item.blocked));
        }
        b.onclick = () => { closeMenu(); item.run(); };
        menu.append(b);
      }
      menu.hidden = false;
      const r = menu.getBoundingClientRect();
      menu.style.left = `${Math.max(8, Math.min(x, innerWidth - r.width - 8))}px`;
      menu.style.top = `${Math.max(8, Math.min(y, innerHeight - r.height - 8))}px`;
      menu.querySelector('button:enabled')?.focus({ preventScroll: true });
    },

    tip(text, e) {
      tip.hidden = !text || !menu.hidden;
      if (tip.hidden) return;
      setText(tip, text);
      tip.style.left = `${e.clientX}px`;
      tip.style.top = `${e.clientY}px`;
    },

    toast(text) {
      const p = el('p', '', text);
      $('toasts').append(p);
      while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
      setTimeout(() => p.remove(), 4500);
    },

    update(sim, modry, camera) {
      const minutes = Math.floor(sim.time % 1440);
      setText($('time'), `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`);
      setText($('day'), `Day ${sim.day}`);
      setText($('money'), String(Math.floor(sim.money)));
      setText($('food'), String(sim.food));
      setText($('food-unit'), sim.food === 1 ? 'portion' : 'portions');
      $('food').classList.toggle('low', sim.food < 2);

      for (const n of NEEDS) {
        const v = Math.round(sim.needs[n]);
        const { bar, fill } = bars[n];
        bar.className = `bar ${level(v)}`;
        bar.setAttribute('aria-valuenow', String(v));
        fill.style.transform = `scaleX(${v / 100})`;
      }
      const mood = sim.mood;
      setText($('mood'), moodWord(mood));
      $('gem').style.background = COLOURS[level(mood)];
      modry.gem.material.color.set(COLOURS[level(mood)]);

      const items = [sim.current, ...sim.queue].filter(Boolean);
      const key = items.map((i) => i.key).join();
      if (key !== queueKey) {
        queueKey = key;
        queue.replaceChildren(...items.map((item, i) => {
          const li = el('li'), b = el('button', item.auto ? 'own' : '', i || !sim.current ? item.action.label : item.action.doing);
          b.title = item.auto ? 'His own idea. Click to stop.' : 'Click to cancel';
          b.append(el('span', '', '×'));
          if (sim.current && i === 0) b.append(el('i'));
          b.onclick = () => onCancel(item.key);
          li.append(b);
          return li;
        }));
      }
      const progress = queue.querySelector('i');
      if (progress && sim.current) {
        const steps = sim.current.action.steps;
        const total = steps.reduce((s, x) => s + x.min, 0) || 1;
        const done = steps.slice(0, sim.current.index).reduce((s, x) => s + x.min, 0) + sim.current.elapsed;
        progress.style.transform = `scaleX(${Math.min(1, done / total)})`;
      }

      const asleep = ['sleep', 'nap', 'floor'].includes(sim.step?.anim);
      const text = sim.thought?.text ?? (asleep ? 'Zzz' : null);
      point.copy(modry.headPos);
      point.y += 0.75;
      point.project(camera);
      bubble.hidden = !text || point.z > 1 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1;
      if (!bubble.hidden) {
        setText(bubble, text);
        bubble.style.left = `${((point.x + 1) / 2) * innerWidth}px`;
        bubble.style.top = `${((1 - point.y) / 2) * innerHeight}px`;
      }
    },
  };
}
