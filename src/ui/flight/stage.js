/** Canvas stage interactions: view tabs, zoom, drag-to-pan, auto-camera. */

import { $, on, qsa } from '../../util/dom.js';
import { world, setView } from '../../sim/world.js';
import { camera, zoomBy, clearManual, isManual, canPan } from '../../render/camera.js';

const ZOOM_STEP = 1.6;
const WHEEL_STEP = 1.18;

export function createStage() {
  const stage = $('stage');
  const overlay = $('overlay');
  const panHint = $('panHint');
  let panHintSeen = false;
  let drag = null;

  function syncTabs() {
    for (const btn of qsa('#viewTabs button')) {
      btn.classList.toggle('is-active', btn.dataset.view === world.view);
    }
    stage.classList.toggle('is-space', world.view !== 'ground');
    const pannable = canPan(world.view);
    stage.classList.toggle('is-pannable', pannable);
    panHint.classList.toggle('is-visible', pannable && !panHintSeen);
    syncAutoCam();
  }

  function syncAutoCam() {
    $('autoCam').classList.toggle('is-visible', isManual(world.view));
  }

  for (const btn of qsa('#viewTabs button')) {
    btn.addEventListener('click', () => { setView(btn.dataset.view); syncTabs(); });
  }

  on('zoomIn', 'click', () => { zoomBy(world.view, 1 / ZOOM_STEP); syncAutoCam(); });
  on('zoomOut', 'click', () => { zoomBy(world.view, ZOOM_STEP); syncAutoCam(); });
  on('autoCam', 'click', () => { clearManual(world.view); syncAutoCam(); });

  stage.addEventListener('wheel', (e) => {
    if (overlay.classList.contains('is-visible')) return;   // let the result card scroll
    e.preventDefault();
    zoomBy(world.view, e.deltaY < 0 ? 1 / WHEEL_STEP : WHEEL_STEP);
    syncAutoCam();
  }, { passive: false });

  stage.addEventListener('pointerdown', (e) => {
    if (overlay.classList.contains('is-visible')) return;
    if (e.target.closest('button')) return;
    if (!canPan(world.view)) return;
    const pan = camera.pan[world.view];
    drag = { view: world.view, cx: e.clientX, cy: e.clientY, x: pan.x, y: pan.y };
    stage.classList.add('is-dragging');
    panHintSeen = true;
    panHint.classList.remove('is-visible');
    try { stage.setPointerCapture(e.pointerId); } catch { /* not supported */ }
  });

  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const scale = camera.lastScale[drag.view] || 1;
    camera.pan[drag.view].x = drag.x - (e.clientX - drag.cx) / scale;
    camera.pan[drag.view].y = drag.y - (e.clientY - drag.cy) / scale;
    if (world.view === drag.view) syncAutoCam();
  });

  const endDrag = () => {
    drag = null;
    stage.classList.remove('is-dragging');
  };
  for (const evt of ['pointerup', 'pointercancel', 'pointerleave']) {
    stage.addEventListener(evt, endDrag);
  }

  return { syncTabs, syncAutoCam };
}
