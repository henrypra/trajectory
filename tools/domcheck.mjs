/**
 * Wiring check.
 *
 * Boots the whole app against a minimal DOM shim and drives it through every
 * screen. The shim resolves getElementById only for ids that really exist in
 * index.html, so a typo'd id throws instead of silently doing nothing — which
 * is the failure mode a static check would miss.
 *
 *   node tools/domcheck.mjs
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');

const REAL_IDS = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
console.log(`index.html deklariert ${REAL_IDS.size} ids`);

const listeners = new Map();
const problems = [];

function makeClassList() {
  const set = new Set();
  return {
    add: (...c) => c.forEach((x) => set.add(x)),
    remove: (...c) => c.forEach((x) => set.delete(x)),
    contains: (c) => set.has(c),
    toggle: (c, force) => {
      const on = force === undefined ? !set.has(c) : Boolean(force);
      if (on) set.add(c); else set.delete(c);
      return on;
    },
  };
}

function makeElement(id = '', tag = 'div') {
  const children = [];
  const el = {
    id,
    tagName: tag.toUpperCase(),
    className: '',
    textContent: '',
    innerHTML: '',
    value: '',
    checked: false,
    disabled: false,
    hidden: false,
    scrollTop: 0,
    open: false,
    nodeType: 1,
    style: new Proxy({}, { get: () => '', set: () => true }),
    dataset: {},
    classList: makeClassList(),
    children,
    firstChild: null,
    append: (...nodes) => children.push(...nodes),
    removeChild: () => {},
    remove: () => {},
    setAttribute: () => {},
    removeAttribute: () => {},
    getAttribute: () => null,
    scrollIntoView: () => {},
    setPointerCapture: () => {},
    contains: () => false,
    closest: () => null,
    matches: () => false,
    getBoundingClientRect: () => ({ width: 1200, height: 700, top: 0, left: 0 }),
    querySelector: () => makeElement('', 'div'),
    querySelectorAll: (sel) => stubList(sel),
    addEventListener: (type, fn) => {
      const key = id ? `${id}:${type}` : `anon:${type}`;
      if (!listeners.has(key)) listeners.set(key, []);
      listeners.get(key).push(fn);
    },
    removeEventListener: () => {},
    getContext: () => makeContext(),
    width: 1200,
    height: 700,
  };
  return el;
}

/** Loops over selector results must run, so hand back a few live stubs. */
function stubList(selector) {
  const n = 3;
  return Array.from({ length: n }, (_, i) => {
    const el = makeElement('', 'button');
    el.dataset = { view: ['ground', 'earth', 'solar'][i], mode: ['learn', 'play'][i] || 'learn', nav: 'menu', days: '1', value: '1' };
    return el;
  });
}

function makeContext() {
  const gradient = { addColorStop: () => {} };
  return new Proxy({
    canvas: { width: 1200, height: 700 },
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    measureText: () => ({ width: 10 }),
  }, {
    get: (target, prop) => (prop in target ? target[prop] : () => {}),
    set: () => true,
  });
}

const documentStub = {
  readyState: 'complete',
  documentElement: makeElement('html', 'html'),
  body: makeElement('body', 'body'),
  getElementById(id) {
    if (!REAL_IDS.has(id)) {
      problems.push(`getElementById('${id}') — diese id existiert nicht in index.html`);
      return null;
    }
    return cache.get(id) || (cache.set(id, makeElement(id)), cache.get(id));
  },
  createElement: (tag) => makeElement('', tag),
  createTextNode: (text) => ({ nodeType: 3, textContent: text }),
  querySelector: () => makeElement(),
  querySelectorAll: (sel) => stubList(sel),
  addEventListener: (type, fn) => {
    if (!listeners.has(`doc:${type}`)) listeners.set(`doc:${type}`, []);
    listeners.get(`doc:${type}`).push(fn);
  },
};
const cache = new Map();

const storage = new Map();
globalThis.document = documentStub;
globalThis.localStorage = {
  getItem: (k) => storage.get(k) ?? null,
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k),
};
globalThis.getComputedStyle = () => ({ getPropertyValue: () => '' });
globalThis.devicePixelRatio = 2;
globalThis.location = { hash: '' };
globalThis.requestAnimationFrame = (fn) => { queueMicrotask(() => fn(performance.now())); return 1; };
globalThis.cancelAnimationFrame = () => {};
globalThis.addEventListener = (type, fn) => {
  if (!listeners.has(`win:${type}`)) listeners.set(`win:${type}`, []);
  listeners.get(`win:${type}`).push(fn);
};
globalThis.window = globalThis;

// Only let the loop tick a handful of times, or the microtask queue never drains.
let frames = 0;
const rafReal = globalThis.requestAnimationFrame;
globalThis.requestAnimationFrame = (fn) => (frames++ < 6 ? rafReal(fn) : 0);

function fire(key, event = {}) {
  for (const fn of listeners.get(key) || []) fn({
    preventDefault() {}, stopPropagation() {},
    target: makeElement(), currentTarget: makeElement(),
    clientX: 10, clientY: 10, deltaY: -1, key: '', code: '', pointerId: 1,
    ...event,
  });
}

await import('../src/main.js');
await new Promise((r) => setTimeout(r, 60));

// Walk every screen the way a player would.
for (const hash of ['#/', '#/missionen', '#/akademie', '#/akademie/kreisbahn', '#/akademie/glossar',
  '#/akademie/stufen', '#/akademie/grenzen', '#/einstellungen', '#/ueber', '#/flug/leo', '#/flug/mars']) {
  globalThis.location.hash = hash;
  fire('win:hashchange');
  await new Promise((r) => setTimeout(r, 20));
}

// Exercise the flight controls.
globalThis.location.hash = '#/flug/flyby';
fire('win:hashchange');
await new Promise((r) => setTimeout(r, 20));
fire('templateBtn:click');
fire('hintBtn:click');
fire('hintBtn:click');
fire('launchBtn:click');
fire('playBtn:click');
fire('reverseBtn:click');
fire('nowBtn:click');
fire('dateBtn:click');
fire('zoomIn:click');
fire('zoomOut:click');
fire('autoCam:click');
fire('launchBtn:click');
fire('rcClose:click');
fire('rcAgain:click');
await new Promise((r) => setTimeout(r, 60));

if (problems.length) {
  console.error('\nProbleme gefunden:');
  for (const p of [...new Set(problems)]) console.error('  ✗ ' + p);
  process.exit(1);
}
console.log(`✓ Alle Screens und Flug-Controls ohne Fehler durchlaufen (${listeners.size} Listener registriert)`);
