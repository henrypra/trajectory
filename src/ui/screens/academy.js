/**
 * The academy: lessons on the left, one lesson at a time on the right.
 *
 * Every lesson ends with the same two offers — try the exercise, or go fly the
 * mission that makes the idea visible. That link is the whole point of keeping
 * learning and playing as separate destinations rather than one mixed panel.
 */

import { $, clear, el, qsa } from '../../util/dom.js';
import { LESSONS, TRACKS, lessonsInTrack, lessonById } from '../../data/lessons.js';
import { LEVELS, LEVELS_NOTE, GLOSSARY, OMISSIONS } from '../../data/curriculum.js';
import { PRACTICE } from '../../data/practice.js';
import { MISSIONS } from '../../data/missions.js';
import { getProgress } from '../../state/progress.js';
import { renderPracticeBox } from '../practiceBox.js';

const REFERENCES = [
  { id: 'glossar', icon: '📖', title: 'Formelzeichen' },
  { id: 'stufen', icon: '🪜', title: 'Die Skala 1–10' },
  { id: 'grenzen', icon: '⚠️', title: 'Grenzen des Modells' },
];

export function createAcademyScreen({ navigate }) {
  const nav = $('lessonNav');
  const body = $('lessonBody');

  function renderNav(activeId) {
    clear(nav);
    const solved = getProgress().solvedPractice;

    for (const track of TRACKS) {
      nav.append(el('div', { class: 'track-title' }, [
        el('span', { 'aria-hidden': 'true', text: track.icon }),
        track.title,
      ]));
      for (const lesson of lessonsInTrack(track.id)) {
        nav.append(el('button', {
          class: `lesson-link${lesson.id === activeId ? ' is-active' : ''}`,
          onClick: () => navigate('academy', lesson.id),
        }, [
          el('span', { class: 'll-icon', 'aria-hidden': 'true', text: lesson.icon }),
          el('span', { class: 'll-title', text: lesson.title }),
          solved[lesson.practice] ? el('span', { class: 'badge badge--done', text: '✓' }) : null,
        ]));
      }
    }

    nav.append(el('div', { class: 'track-title' }, ['Nachschlagen']));
    for (const ref of REFERENCES) {
      nav.append(el('button', {
        class: `lesson-link${ref.id === activeId ? ' is-active' : ''}`,
        onClick: () => navigate('academy', ref.id),
      }, [
        el('span', { class: 'll-icon', 'aria-hidden': 'true', text: ref.icon }),
        el('span', { class: 'll-title', text: ref.title }),
      ]));
    }
  }

  function renderLesson(lesson) {
    const article = el('article', { class: 'lesson' });

    article.append(el('header', { class: 'lesson-head' }, [
      el('div', { class: 'eyebrow', text: `Stufe ${lesson.level} · ${LEVELS[lesson.level - 1]}` }),
      el('h3', { text: `${lesson.icon}  ${lesson.title}` }),
      el('p', { class: 'lesson-lead', text: lesson.lead }),
    ]));

    for (const section of lesson.sections) {
      const block = el('section', { class: 'lesson-section' }, [
        el('h4', { text: section.title }),
      ]);
      if (section.formula) block.append(el('div', { class: 'formula', html: section.formula }));
      block.append(el('p', { html: section.body }));
      article.append(block);
    }

    const exercise = PRACTICE[lesson.practice];
    if (exercise) {
      const slot = el('div');
      article.append(slot);
      renderPracticeBox(slot, { id: lesson.practice, ...exercise });
    }

    const cta = el('div', { class: 'lesson-cta' }, [
      el('span', { class: 'muted', text: 'Jetzt selbst fliegen:' }),
    ]);
    for (const missionId of lesson.missions) {
      const mission = MISSIONS[missionId];
      if (!mission) continue;
      cta.append(el('button', {
        class: 'btn btn--accent',
        text: `${mission.icon}  ${mission.name} →`,
        onClick: () => navigate('flight', missionId),
      }));
    }
    article.append(cta);

    clear(body).append(article);
    body.scrollTop = 0;
  }

  function renderReference(id) {
    const article = el('article', { class: 'lesson' });

    if (id === 'glossar') {
      article.append(
        el('header', { class: 'lesson-head' }, [
          el('div', { class: 'eyebrow', text: 'Nachschlagen' }),
          el('h3', { text: '📖  Formelzeichen' }),
          el('p', { class: 'lesson-lead', text: 'Was die Buchstaben bedeuten, die in allen Formeln dieser App auftauchen.' }),
        ]),
      );
      const grid = el('div', { class: 'reference-grid' });
      for (const [term, definition] of GLOSSARY) {
        grid.append(el('div', { class: 'glossary-item' }, [
          el('b', { text: term }),
          el('span', { html: definition }),
        ]));
      }
      article.append(grid);
    }

    if (id === 'stufen') {
      article.append(
        el('header', { class: 'lesson-head' }, [
          el('div', { class: 'eyebrow', text: 'Nachschlagen' }),
          el('h3', { text: '🪜  Die Schwierigkeitsskala 1–10' }),
          el('p', { class: 'lesson-lead', html: LEVELS_NOTE }),
        ]),
      );
      const list = el('ol', { class: 'ladder' });
      LEVELS.forEach((text, i) => {
        list.append(el('li', {}, [el('b', { text: String(i + 1) }), el('span', { text })]));
      });
      article.append(list);
    }

    if (id === 'grenzen') {
      article.append(
        el('header', { class: 'lesson-head' }, [
          el('div', { class: 'eyebrow', text: 'Nachschlagen' }),
          el('h3', { text: `⚠️  ${OMISSIONS.title}` }),
          el('p', { class: 'lesson-lead', html: OMISSIONS.list }),
        ]),
        el('section', { class: 'lesson-section' }, [el('p', { html: OMISSIONS.note })]),
      );
    }

    clear(body).append(article);
    body.scrollTop = 0;
  }

  function render(param) {
    const id = param || LESSONS[0].id;
    renderNav(id);
    const lesson = lessonById(id);
    if (lesson) renderLesson(lesson);
    else if (REFERENCES.some((r) => r.id === id)) renderReference(id);
    else renderLesson(LESSONS[0]);
    qsa('.lesson-link.is-active', nav)[0]?.scrollIntoView({ block: 'nearest' });
  }

  return { render };
}
