/** Settings: default mode and clearing progress. */

import { $, clear, el } from '../../util/dom.js';
import { getProgress, updateProgress, resetProgress, completedCount } from '../../state/progress.js';
import { MISSION_ORDER } from '../../data/missions.js';

function segmented(options, value, onChange) {
  const group = el('div', { class: 'segmented' });
  for (const [key, label] of options) {
    group.append(el('button', {
      class: value === key ? 'is-active' : '',
      text: label,
      onClick: () => onChange(key),
    }));
  }
  return group;
}

function row(title, desc, control) {
  return el('div', { class: 'setting-row' }, [
    el('div', { class: 'setting-text' }, [
      el('div', { class: 'setting-title', text: title }),
      el('div', { class: 'setting-desc', text: desc }),
    ]),
    control,
  ]);
}

export function createSettingsScreen({ store, onChanged }) {
  const body = $('settingsBody');

  function render() {
    const progress = getProgress();
    clear(body);

    body.append(el('div', { class: 'card' }, [
      row('Standardmodus',
        'Im Lernmodus stellt jede Mission vorher eine Rechenaufgabe und zeigt danach die Herleitung.',
        segmented([['learn', '🎓 Lernen'], ['play', '🎮 Spielen']], progress.mode, (mode) => {
          updateProgress({ mode });
          store.set({ mode });
          onChanged?.();
          render();
        })),
    ]));

    const done = completedCount(MISSION_ORDER);
    const solved = Object.keys(progress.solvedPractice).length;

    body.append(el('div', { class: 'card', style: 'margin-top:20px' }, [
      el('div', { class: 'section-label', style: 'margin-top:0', text: 'Fortschritt' }),
      el('p', { class: 'muted', text: `${done} von ${MISSION_ORDER.length} Missionen abgeschlossen · ${solved} Rechenaufgaben gelöst.` }),
      el('div', { style: 'margin-top:16px' }, [
        el('button', {
          class: 'btn',
          text: '↺ Fortschritt zurücksetzen',
          onClick(e) {
            const btn = e.currentTarget;
            if (btn.dataset.armed) {
              resetProgress();
              onChanged?.();
              render();
            } else {
              btn.dataset.armed = '1';
              btn.textContent = 'Wirklich löschen? Nochmal klicken.';
            }
          },
        }),
      ]),
    ]));
  }

  return { render };
}
