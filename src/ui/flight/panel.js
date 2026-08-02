/**
 * The mission control panel: goal, hints, the pre-launch exercise, the rocket
 * controls and the launch button.
 *
 * In learn mode the panel asks you to compute the decisive number before it
 * lets the countdown feel earned; in play mode it gets out of the way.
 */

import { $, on, qsa } from '../../util/dom.js';
import { MISSIONS, missionKind, difficultyLabel } from '../../data/missions.js';
import { practiceForMission } from '../../data/practice.js';
import { jdFromUTC } from '../../core/time.js';
import { world, launch, resetShip, setRunning, setSpeed } from '../../sim/world.js';
import { resetCamera } from '../../render/camera.js';
import { markAttempt } from '../../state/progress.js';
import { renderPracticeBox } from '../practiceBox.js';
import { fmtBoth, nf, signed } from '../../util/format.js';
import { toast } from '../toast.js';
import { hideResult } from './result.js';

const CONTROLS = ['inpPg', 'inpRad', 'inpDir', 'inpBt', 'inpBdv', 'inpBurnOn'];

export function createPanel({ store, onReset, timebar, stage }) {
  let hintIndex = 0;

  function currentMission() {
    return MISSIONS[store.get().mission];
  }

  function syncValues() {
    $('valPg').textContent = nf(+$('inpPg').value) + ' km/s';
    $('valRad').textContent = signed(+$('inpRad').value) + ' km/s';
    $('valDir').textContent = (+$('inpDir').value) + '°';
    $('valBt').textContent = nf(+$('inpBt').value) + ' Tage';
    $('valBdv').textContent = signed(+$('inpBdv').value) + ' km/s';
    $('burnBox').hidden = !$('inpBurnOn').checked;
  }

  function syncLaunchButton() {
    const btn = $('launchBtn');
    if (world.ship) {
      btn.textContent = '✕ Mission zurücksetzen';
      btn.classList.remove('btn--primary');
    } else {
      btn.textContent = '🚀 START';
      btn.classList.add('btn--primary');
    }
  }

  function syncMode() {
    const mode = store.get().mode;
    for (const btn of qsa('#modeSwitch button')) {
      btn.classList.toggle('is-active', btn.dataset.mode === mode);
    }
    renderPractice();
  }

  function renderPractice() {
    const { mode, mission } = store.get();
    const slot = $('practiceSlot');
    if (mode !== 'learn') {
      slot.innerHTML = '';
      return;
    }
    renderPracticeBox(slot, practiceForMission(mission), { compact: true });
  }

  /** Full re-render for a newly selected mission. */
  function render() {
    const id = store.get().mission;
    const mission = MISSIONS[id];
    hintIndex = 0;

    $('phIcon').textContent = mission.icon;
    $('phName').textContent = mission.name;
    $('phLevel').textContent = `STUFE ${mission.level} · ${difficultyLabel(mission.level)}`;
    $('goalBox').innerHTML = `<b>ZIEL</b>${mission.goal}`;
    $('hintList').innerHTML = '';
    $('hintBtn').disabled = false;
    $('hintBtn').textContent = '💡 Tipp';

    syncMode();
    syncValues();
    syncLaunchButton();
  }

  function resetFlight() {
    resetShip();
    resetCamera();
    stage.syncAutoCam();
    hideResult();
    syncLaunchButton();
    onReset?.();
  }

  // --- events ------------------------------------------------------------

  for (const btn of qsa('#modeSwitch button')) {
    btn.addEventListener('click', () => store.set({ mode: btn.dataset.mode }));
  }

  on('hintBtn', 'click', () => {
    const hints = currentMission().hints;
    if (hintIndex < hints.length) {
      const node = document.createElement('div');
      node.className = 'hint';
      node.textContent = hints[hintIndex];
      $('hintList').append(node);
      hintIndex++;
    }
    if (hintIndex >= hints.length) {
      $('hintBtn').disabled = true;
      $('hintBtn').textContent = 'Alle Tipps gezeigt';
    } else {
      $('hintBtn').textContent = '💡 Noch ein Tipp';
    }
  });

  on('templateBtn', 'click', () => {
    const t = currentMission().tmpl;
    $('inpPg').value = t.pg;
    $('inpRad').value = t.rad;
    $('inpDir').value = t.dir || 0;
    if (t.dir) $('advanced').open = true;
    if (t.burn) {
      $('inpBurnOn').checked = true;
      $('inpBt').value = t.burn.t;
      $('inpBdv').value = t.burn.dv;
      $('advanced').open = true;
    } else {
      $('inpBurnOn').checked = false;
    }

    if (t.jump) {
      if (world.ship) resetFlight();
      world.seekJd = null;
      world.jd = jdFromUTC(...t.jump);
      setSpeed(1 / 24);
      world.direction = 1;
    }
    // Hold the clock either way, so the window cannot drift past before launch.
    setRunning(false);
    timebar.sync();
    syncValues();
    toast(t.note);
  });

  on('launchBtn', 'click', () => {
    if (world.ship) {
      resetFlight();
      return;
    }
    const id = store.get().mission;
    launch({
      pg: +$('inpPg').value,
      rad: +$('inpRad').value,
      dir: +$('inpDir').value,
      burnT: $('inpBurnOn').checked ? +$('inpBt').value : null,
      burnDv: $('inpBurnOn').checked ? +$('inpBdv').value : 0,
      missionId: id,
      mission: missionKind(id),
    });
    markAttempt(id);
    timebar.syncTransport();
    syncLaunchButton();
    toast('Abheben — ' + fmtBoth(world.ship.jd0));
  });

  for (const id of CONTROLS) {
    for (const evt of ['input', 'change']) on(id, evt, syncValues);
  }

  store.on('mode', syncMode);

  return { render, resetFlight, syncLaunchButton, syncValues };
}
