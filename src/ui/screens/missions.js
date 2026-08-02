/**
 * Mission select: the campaign laid out as chapters.
 *
 * Nothing is locked — an educational toy should never refuse to show you the
 * interesting part — but the order is the recommended one, completions are
 * marked, and each card says what it will teach.
 */

import { $, clear, el } from '../../util/dom.js';
import {
  MISSIONS, MISSION_ORDER, CHAPTERS, missionsInChapter, difficultyLabel,
} from '../../data/missions.js';
import { lessonById } from '../../data/lessons.js';
import { isCompleted, completedCount } from '../../state/progress.js';

function missionCard(id, { navigate }) {
  const m = MISSIONS[id];
  const done = isCompleted(id);
  const lesson = lessonById(m.lesson);

  const card = el('button', {
    class: `mission-card${done ? ' is-done' : ''}`,
    onClick: () => navigate('flight', id),
  }, [
    el('div', { class: 'mc-top' }, [
      el('span', { class: 'mc-icon', 'aria-hidden': 'true', text: m.icon }),
      el('span', { class: 'mc-name', text: m.name }),
      done ? el('span', { class: 'badge badge--done', text: '✓' }) : null,
    ]),
    el('div', { class: 'mc-desc', text: m.short }),
  ]);

  const foot = el('div', { class: 'mc-foot' }, [
    el('span', { class: 'badge badge--level', text: `STUFE ${m.level} · ${difficultyLabel(m.level)}` }),
  ]);
  if (lesson) {
    foot.append(el('span', {
      class: 'badge',
      text: `🎓 ${lesson.title}`,
      title: 'Zugehörige Lektion in der Akademie',
    }));
  }
  card.append(foot);
  return card;
}

export function createMissionsScreen({ navigate }) {
  const list = $('missionList');
  const progressBox = $('missionsProgress');

  function render() {
    clear(list);
    for (const chapter of CHAPTERS) {
      const ids = missionsInChapter(chapter.id);
      if (!ids.length) continue;
      const done = completedCount(ids);

      const section = el('section', { class: 'chapter' }, [
        el('div', { class: 'chapter-head' }, [
          el('span', { class: 'chapter-icon', 'aria-hidden': 'true', text: chapter.icon }),
          el('h3', { text: chapter.title }),
          el('span', { class: 'chapter-sub', text: chapter.subtitle }),
          el('span', { class: `badge${done === ids.length ? ' badge--done' : ''}`, text: `${done}/${ids.length}` }),
        ]),
        el('p', { class: 'chapter-blurb', text: chapter.blurb }),
      ]);

      const grid = el('div', { class: 'mission-grid' });
      for (const id of ids) grid.append(missionCard(id, { navigate }));
      section.append(grid);
      list.append(section);
    }

    const done = completedCount(MISSION_ORDER);
    const pct = Math.round(done / MISSION_ORDER.length * 100);
    progressBox.innerHTML = `
      <div class="progress-bar"><i style="width:${pct}%"></i></div>
      <span class="progress-count">${done}/${MISSION_ORDER.length}</span>`;
  }

  return { render };
}
