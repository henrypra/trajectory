/** Transient status messages over the canvas. */

import { $ } from '../util/dom.js';

let timer = 0;

export function toast(message) {
  const node = $('toast');
  if (!node) return;
  node.textContent = message;
  node.classList.add('is-visible');
  clearTimeout(timer);
  timer = setTimeout(() => node.classList.remove('is-visible'), 3800);
}
