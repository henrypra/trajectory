/**
 * Renderer facade: owns the canvas, the starfield and the per-frame dispatch to
 * whichever view is active. Views are pure draw functions — they read the world,
 * they never mutate it.
 */

import { world, shipStateNow } from '../sim/world.js';
import { camera } from './camera.js';
import { renderGround } from './views/ground.js';
import { renderEarth } from './views/earth.js';
import { renderSolar } from './views/solar.js';

const STAR_COUNT = 240;

export function createRenderer(canvas, wrap) {
  const ctx = canvas.getContext('2d');
  let stars = [];
  let size = { W: 0, H: 0 };

  function resize() {
    const dpr = devicePixelRatio || 1;
    const r = wrap.getBoundingClientRect();
    if (!r.width || !r.height) return;
    canvas.width = r.width * dpr;
    canvas.height = r.height * dpr;
    canvas.style.width = r.width + 'px';
    canvas.style.height = r.height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    size = { W: r.width, H: r.height };
    stars = Array.from({ length: STAR_COUNT }, () => ({
      x: Math.random() * r.width,
      y: Math.random() * r.height,
      r: Math.random() * 1.2 + 0.2,
      a: Math.random() * 0.5 + 0.15,
    }));
  }

  function render() {
    const { W, H } = size;
    if (!W || !H) return;
    ctx.clearRect(0, 0, W, H);

    const view = world.view;
    if (view !== 'ground') {
      ctx.save();
      for (const s of stars) {
        ctx.globalAlpha = s.a;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
      }
      ctx.restore();
    }

    const frame = {
      W, H,
      jd: world.jd,
      ship: world.ship,
      state: shipStateNow(),
      stars,
      trail: world.groundTrail,
    };

    if (view === 'solar') renderSolar(ctx, frame);
    else if (view === 'earth') renderEarth(ctx, frame);
    else renderGround(ctx, frame);
  }

  /** Frame-rate independent camera easing needs the real elapsed time. */
  function setDelta(dt) {
    camera.dt = dt;
  }

  return { resize, render, setDelta, get size() { return size; } };
}
