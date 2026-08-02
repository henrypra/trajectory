/**
 * The main menu: three clearly separated doors — learn, play the campaign, or
 * fly freely — plus a continue strip that remembers where you were.
 */

import { $, clear, el } from '../../util/dom.js';
import { MISSIONS, MISSION_ORDER, SANDBOX_ID } from '../../data/missions.js';
import { LESSONS } from '../../data/lessons.js';
import { getProgress, completedCount, isCompleted } from '../../state/progress.js';

/** The first mission the player has not finished, or the last chapter's finale. */
function nextMission() {
  return MISSION_ORDER.find((id) => !isCompleted(id)) || MISSION_ORDER[MISSION_ORDER.length - 1];
}

function doorCard({ icon, title, desc, tint, meta, onClick }) {
  const node = el('button', { class: 'door', style: `--door-tint:${tint}`, onClick }, [
    el('span', { class: 'door-icon', 'aria-hidden': 'true', text: icon }),
    el('span', { class: 'door-title', text: title }),
    el('span', { class: 'door-desc', text: desc }),
  ]);
  if (meta) node.append(el('div', { class: 'door-meta', html: meta }));
  return node;
}

function progressMeta() {
  const done = completedCount(MISSION_ORDER);
  const total = MISSION_ORDER.length;
  const pct = Math.round(done / total * 100);
  return `<div class="progress">
      <div class="progress-bar"><i style="width:${pct}%"></i></div>
      <span class="progress-count">${done}/${total}</span>
    </div>`;
}

export function createMenuScreen({ navigate }) {
  const cards = $('menuCards');
  const continueStrip = $('menuContinue');

  function render() {
    const progress = getProgress();
    const solved = Object.keys(progress.solvedPractice).length;

    clear(cards);
    cards.append(
      doorCard({
        icon: '🎓',
        title: 'Akademie',
        desc: 'Die Bahnmechanik in Lektionen: eine Idee, eine Formel, eine Mission zum Ausprobieren.',
        tint: '#8a76e8',
        meta: `<span class="badge badge--violet">${LESSONS.length} Lektionen</span>
               <span class="badge">${solved} Aufgaben gelöst</span>`,
        onClick: () => navigate('academy'),
      }),
      doorCard({
        icon: '🚀',
        title: 'Missionen',
        desc: 'Die Kampagne: von der ersten Umlaufbahn über Apollo-Bahnen bis in die Sonnenkorona.',
        tint: '#f25a2d',
        meta: progressMeta(),
        onClick: () => navigate('missions'),
      }),
      doorCard({
        icon: '🎮',
        title: 'Freier Flug',
        desc: 'Sandkasten ohne Ziel und ohne Wertung. Alle Regler, jedes Datum zwischen 1800 und 2050.',
        tint: '#27a06d',
        meta: '<span class="badge">Keine Vorgaben</span>',
        onClick: () => navigate('flight', SANDBOX_ID),
      }),
    );

    clear(continueStrip);
    const done = completedCount(MISSION_ORDER);
    if (done > 0 || progress.attempts[progress.lastMission]) {
      const id = nextMission();
      const mission = MISSIONS[id];
      continueStrip.append(
        el('div', {}, [
          el('div', { class: 'cont-label', text: done ? 'Weiter geht es mit' : 'Zuletzt geöffnet' }),
          el('div', { class: 'cont-name', text: `${mission.icon}  ${mission.name}` }),
        ]),
        el('button', {
          class: 'btn btn--primary',
          text: 'Fortsetzen →',
          onClick: () => navigate('flight', id),
        }),
      );
    }
  }

  return { render };
}
