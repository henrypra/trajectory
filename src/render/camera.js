/**
 * Camera state for the three views.
 *
 * Each view auto-frames what matters (the Moon, the target planet, the rocket).
 * Zooming or dragging sets an override that sticks until the player presses
 * auto-camera again. Zoom easing happens in log space so it feels perceptually
 * even, and is frame-rate independent.
 */

export const ZOOM_LIMITS = {
  ground: [0.05, 600],
  earth: [2e-6, 0.06],
  solar: [0.02, 40],
};

const DEFAULT_FIT = { ground: 2.5, earth: 0.0037, solar: 9.9 };

export const camera = {
  fit: { ...DEFAULT_FIT },
  override: { ground: 0, earth: 0, solar: 0 },
  pan: { earth: { x: 0, y: 0 }, solar: { x: 0, y: 0 } },
  lastScale: { earth: 1, solar: 1 },
  dt: 0.016,
};

export function resetCamera() {
  camera.fit = { ...DEFAULT_FIT };
  camera.override = { ground: 0, earth: 0, solar: 0 };
  camera.pan = { earth: { x: 0, y: 0 }, solar: { x: 0, y: 0 } };
}

/** Ease the current framing toward `target`, honouring any manual override. */
export function lerpFit(view, target) {
  const goal = camera.override[view] || target;
  const current = camera.fit[view];
  if (!(current > 0) || !(goal > 0)) {
    camera.fit[view] = goal;
    return goal;
  }
  const k = 1 - Math.exp(-7 * camera.dt);
  camera.fit[view] = Math.exp(Math.log(current) + (Math.log(goal) - Math.log(current)) * k);
  if (Math.abs(Math.log(camera.fit[view] / goal)) < 1e-4) camera.fit[view] = goal;
  return camera.fit[view];
}

export function zoomBy(view, factor) {
  const [min, max] = ZOOM_LIMITS[view];
  const base = camera.override[view] || camera.fit[view] || min;
  camera.override[view] = Math.max(min, Math.min(max, base * factor));
}

export function isPanned(view) {
  const p = camera.pan[view];
  return Boolean(p && (p.x || p.y));
}

export function isManual(view) {
  return Boolean(camera.override[view]) || isPanned(view);
}

export function clearManual(view) {
  camera.override[view] = 0;
  if (camera.pan[view]) camera.pan[view] = { x: 0, y: 0 };
}

export function canPan(view) {
  return Boolean(camera.pan[view]);
}
