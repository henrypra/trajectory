/**
 * The "Rechne selbst" widget, shared by the academy and the pre-launch panel.
 *
 * Three feedback bands: right, close (probably a unit slip), and wrong. Being
 * close gets a different message than being wrong, because it usually means a
 * different mistake.
 */

import { markPracticeSolved } from '../state/progress.js';
import { nf } from '../util/format.js';

const NEAR_MISS_FACTOR = 6;

export function renderPracticeBox(container, exercise, { onSolved, compact = false } = {}) {
  if (!container) return;
  if (!exercise) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = `
    <div class="practice">
      <div class="practice-head">
        <span class="practice-tag">RECHNE SELBST</span>
        <button class="practice-skip" data-role="skip">überspringen</button>
      </div>
      <div class="practice-q">${exercise.question}</div>
      <div class="formula">${exercise.formula}</div>
      <div class="practice-given">${exercise.given}</div>
      <div class="practice-input">
        <input type="text" data-role="answer" inputmode="decimal"
               placeholder="dein Ergebnis" autocomplete="off"
               aria-label="Dein Ergebnis">
        <span class="practice-unit">${exercise.unit}</span>
        <button class="btn btn--violet btn--sm" data-role="check">Prüfen</button>
      </div>
      <div class="practice-feedback" data-role="feedback"></div>
    </div>`;

  if (compact) container.querySelector('.practice').style.marginTop = '12px';

  const input = container.querySelector('[data-role=answer]');
  const feedback = container.querySelector('[data-role=feedback]');
  const digits = Math.abs(exercise.answer) < 100 ? 3 : 1;

  function reveal() {
    feedback.className = 'practice-feedback is-good';
    feedback.innerHTML = `<b>Lösung: ${nf(exercise.answer, digits)} ${exercise.unit}</b>`
      + `<div class="practice-working">${exercise.solution}</div>`;
    markPracticeSolved(exercise.id);
    onSolved?.(false);
  }

  function check() {
    const raw = (input.value || '').trim().replace(',', '.');
    const value = parseFloat(raw);
    if (!isFinite(value)) {
      feedback.className = 'practice-feedback is-warn';
      feedback.textContent = 'Gib eine Zahl ein — Komma oder Punkt ist beides in Ordnung.';
      return;
    }

    const diff = Math.abs(value - exercise.answer);
    if (diff <= exercise.tolerance) {
      feedback.className = 'practice-feedback is-good';
      feedback.innerHTML = `<b>Richtig!</b> Exakt: ${nf(exercise.answer, digits)} ${exercise.unit}`
        + `<div class="practice-working">${exercise.solution}</div>`;
      markPracticeSolved(exercise.id);
      onSolved?.(true);
      return;
    }

    const close = diff <= exercise.tolerance * NEAR_MISS_FACTOR;
    feedback.className = `practice-feedback ${close ? 'is-warn' : 'is-bad'}`;
    feedback.innerHTML = (close
      ? 'Nah dran, aber noch nicht genau. Prüfe die Einheiten — km statt m, und r ist der Abstand vom <i>Mittelpunkt</i>. '
      : 'Das passt noch nicht. Setz die Werte einzeln in die Formel ein. ')
      + '<button class="link-btn" data-role="solve">Lösung zeigen</button>';
    feedback.querySelector('[data-role=solve]').addEventListener('click', reveal);
  }

  container.querySelector('[data-role=check]').addEventListener('click', check);
  container.querySelector('[data-role=skip]').addEventListener('click', reveal);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
}
