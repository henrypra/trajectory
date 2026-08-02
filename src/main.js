/**
 * Composition root.
 *
 * Wires the layers together and owns the single animation loop. Nothing else in
 * the app imports this file, and this file contains no domain logic — if a rule
 * or a formula shows up here, it belongs somewhere else.
 *
 * Layers, bottom up:
 *   core/    pure physics and maths, no DOM
 *   sim/     the mutable simulation world
 *   data/    mission and lesson content
 *   state/   UI store and persisted progress
 *   render/  canvas views
 *   ui/      screens and widgets
 */

import { $, qsa, on } from './util/dom.js';
import { createStore } from './state/store.js';
import { getProgress, updateProgress } from './state/progress.js';
import { createRouter } from './ui/router.js';
import { createRenderer } from './render/index.js';
import { createAmbient } from './render/ambient.js';
import { resetCamera } from './render/camera.js';
import { world, setRunning, advance } from './sim/world.js';
import { MISSIONS, SANDBOX_ID } from './data/missions.js';
import { createMenuScreen } from './ui/screens/menu.js';
import { createMissionsScreen } from './ui/screens/missions.js';
import { createAcademyScreen } from './ui/screens/academy.js';
import { createSettingsScreen } from './ui/screens/settings.js';
import { createStage } from './ui/flight/stage.js';
import { createTimebar } from './ui/flight/timebar.js';
import { createPanel } from './ui/flight/panel.js';
import { updateHUD } from './ui/flight/hud.js';
import { showResult, hideResult } from './ui/flight/result.js';

const progress = getProgress();

const store = createStore({
  mission: MISSIONS[progress.lastMission] ? progress.lastMission : 'leo',
  mode: progress.mode,
});

store.on('mode', (s) => updateProgress({ mode: s.mode }));

// --- rendering -------------------------------------------------------------

const renderer = createRenderer($('canvas'), $('stage'));
const ambient = createAmbient($('ambientCanvas'));

// --- flight UI -------------------------------------------------------------

const stage = createStage();
const timebar = createTimebar();
const panel = createPanel({
  store,
  timebar,
  stage,
  onReset: () => stage.syncTabs(),
});

world.onVerdict = (ship) => {
  timebar.syncTransport();
  showResult(ship, store.get().mode);
};

on('rcClose', 'click', hideResult);
on('rcMissions', 'click', () => { hideResult(); router.navigate('missions'); });
on('rcAgain', 'click', () => {
  const jd0 = world.ship?.jd0;
  panel.resetFlight();
  if (jd0 != null) world.jd = jd0;
  setRunning(false);
  timebar.sync();
});

// --- screens ---------------------------------------------------------------

const navigate = (name, param) => router.navigate(name, param);

const screens = {
  menu: createMenuScreen({ navigate }),
  missions: createMissionsScreen({ navigate }),
  academy: createAcademyScreen({ navigate }),
  settings: createSettingsScreen({
    store,
    onChanged: () => { screens.menu.render(); panel.render(); },
  }),
};

// --- routing ---------------------------------------------------------------

const router = createRouter({
  onEnter({ name, param }) {
    if (name === 'menu') { screens.menu.render(); ambient.start(); }
    if (name === 'missions') screens.missions.render();
    if (name === 'academy') screens.academy.render(param);
    if (name === 'settings') screens.settings.render();

    if (name === 'flight') {
      const id = MISSIONS[param] ? param : store.get().mission;
      if (id !== store.get().mission) {
        // Switching missions abandons whatever is currently in flight.
        panel.resetFlight();
        store.set({ mission: id });
      }
      updateProgress({ lastMission: id });
      panel.render();
      stage.syncTabs();
      timebar.sync();
      // The stage has only just become visible, so it can finally be measured.
      requestAnimationFrame(() => renderer.resize());
    } else {
      // Freeze the clock outside the cockpit — nobody should lose a launch
      // window because they were reading a lesson.
      setRunning(false);
      timebar.syncTransport();
    }
  },

  onLeave({ name }) {
    if (name === 'menu') ambient.stop();
    if (name === 'flight') timebar.closeDatePop();
  },
});

for (const btn of qsa('[data-nav]')) {
  btn.addEventListener('click', () => {
    const target = btn.dataset.nav;
    if (target === 'back') router.back();
    else router.navigate(target);
  });
}

// --- the loop --------------------------------------------------------------

let lastFrame = performance.now();

function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.25);
  lastFrame = now;

  if (router.current?.name === 'flight') {
    renderer.setDelta(dt);
    advance(dt);
    updateHUD();
    // A drawing error must never stop the loop — that used to freeze the app.
    try {
      renderer.render();
    } catch (err) {
      console.error('render skipped:', err);
    }
  }
  requestAnimationFrame(frame);
}

// --- global listeners ------------------------------------------------------

addEventListener('resize', () => {
  renderer.resize();
  ambient.resize();
});

addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea')) return;
  if (router.current?.name === 'flight' && e.code === 'Space') {
    e.preventDefault();
    setRunning(!world.running);
    timebar.syncTransport();
  }
  if (e.key === 'Escape') {
    if ($('overlay').classList.contains('is-visible')) hideResult();
    else if (router.current?.name !== 'menu') router.navigate('menu');
  }
});

// --- go --------------------------------------------------------------------

resetCamera();
panel.syncValues();
router.start();
requestAnimationFrame((t) => { lastFrame = t; frame(t); });
