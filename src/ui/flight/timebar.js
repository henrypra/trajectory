/** Time controls: play/pause, direction, speed presets and the date jump. */

import { $, on, qsa } from '../../util/dom.js';
import { jdToDate } from '../../core/time.js';
import { world, SPEEDS, setSpeed, togglePlay, reverse, jumpTo, jumpToNow } from '../../sim/world.js';
import { fmtBoth } from '../../util/format.js';
import { toast } from '../toast.js';

export function createTimebar() {
  const speedRow = $('speedRow');
  const datePop = $('datePop');

  SPEEDS.forEach(([value, label]) => {
    const btn = document.createElement('button');
    btn.className = 'btn btn--mono';
    btn.textContent = label;
    btn.dataset.value = value;
    btn.addEventListener('click', () => { setSpeed(value); syncSpeed(); });
    speedRow.append(btn);
  });

  function syncSpeed() {
    for (const btn of speedRow.children) {
      btn.classList.toggle('is-on', Math.abs(+btn.dataset.value - world.rate) < 1e-9);
    }
  }

  function syncTransport() {
    $('playBtn').textContent = world.running ? '❚❚' : '▶';
    $('playBtn').classList.toggle('is-on', world.running);
    $('reverseBtn').classList.toggle('is-on', world.direction < 0);
  }

  function sync() {
    syncSpeed();
    syncTransport();
  }

  function toggleDatePop(force) {
    const show = force ?? datePop.hidden;
    if (show) {
      const d = jdToDate(world.jd);
      $('jumpDate').value = d.toISOString().slice(0, 10);
      $('jumpTime').value = d.toISOString().slice(11, 16);
    }
    datePop.hidden = !show;
  }

  on('playBtn', 'click', () => { togglePlay(); syncTransport(); });
  on('reverseBtn', 'click', () => { reverse(); syncTransport(); });
  on('nowBtn', 'click', () => { jumpToNow(); syncTransport(); });
  on('dateBtn', 'click', () => toggleDatePop());
  on('clockBtn', 'click', () => toggleDatePop());

  on('jumpGo', 'click', () => {
    const dateValue = $('jumpDate').value;
    const timeValue = $('jumpTime').value || '12:00';
    if (!dateValue) return;
    const [y, mo, d] = dateValue.split('-').map(Number);
    const [hh, mi] = timeValue.split(':').map(Number);
    jumpTo(Date.UTC(y, mo - 1, d, hh || 0, mi || 0) / 86400000 + 2440587.5);
    toggleDatePop(false);
    toast(world.seekJd != null
      ? `Spule vor zu ${fmtBoth(world.seekJd)} …`
      : `Gesprungen zu ${fmtBoth(world.jd)}`);
  });

  for (const btn of qsa('.dp-chips button', datePop)) {
    btn.addEventListener('click', () => {
      jumpTo((world.seekJd != null ? world.seekJd : world.jd) + Number(btn.dataset.days));
    });
  }

  document.addEventListener('pointerdown', (e) => {
    if (datePop.hidden) return;
    if (datePop.contains(e.target) || $('dateBtn').contains(e.target) || $('clockBtn').contains(e.target)) return;
    toggleDatePop(false);
  });

  return { sync, syncTransport, closeDatePop: () => toggleDatePop(false) };
}
