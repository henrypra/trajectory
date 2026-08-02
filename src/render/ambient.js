/**
 * The slow solar system drifting behind the menu screens.
 *
 * Same ephemeris as the simulation, just run at a leisurely pace and drawn very
 * quietly, so the menu feels like part of the same living world rather than a
 * separate front-end pasted on top.
 */

import { PLANET_NAMES, PLANET_COLOR, PLANET_PERIOD } from '../core/constants.js';
import { planetPos } from '../core/ephemeris.js';
import { nowJd } from '../core/time.js';

const DAYS_PER_SECOND = 2.2;
const FIT_AU = 6.4;

export function createAmbient(canvas) {
  const ctx = canvas.getContext('2d');
  let jd = nowJd();
  let size = { W: 0, H: 0 };
  let raf = 0;
  let last = 0;
  // Read from the design tokens rather than hard-coding, so a restyle carries over.
  let colors = { orbit: 'rgba(190,200,255,.16)', glow: 'rgba(255,220,150,.3)' };

  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    colors = {
      orbit: cs.getPropertyValue('--ambient-orbit').trim() || colors.orbit,
      glow: cs.getPropertyValue('--ambient-sun-glow').trim() || colors.glow,
    };
  }

  function resize() {
    const dpr = devicePixelRatio || 1;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    canvas.width = r.width * dpr;
    canvas.height = r.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    size = { W: r.width, H: r.height };
    readColors();
  }

  function draw() {
    const { W, H } = size;
    if (!W || !H) return;
    ctx.clearRect(0, 0, W, H);

    const sc = Math.min(W, H) / 2 / FIT_AU * 0.95;
    const cx = W * 0.5, cy = H * 0.5;

    ctx.lineWidth = 1;
    ctx.strokeStyle = colors.orbit;
    for (const n of PLANET_NAMES) {
      ctx.beginPath();
      for (let k = 0; k <= 96; k++) {
        const p = planetPos(n, jd + PLANET_PERIOD[n] * k / 96);
        if (k) ctx.lineTo(cx + p.x * sc, cy + p.y * sc);
        else ctx.moveTo(cx + p.x * sc, cy + p.y * sc);
      }
      ctx.stroke();
    }

    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 90);
    glow.addColorStop(0, colors.glow);
    glow.addColorStop(1, 'rgba(255,180,84,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, 90, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,207,77,.85)';
    ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill();

    for (const n of PLANET_NAMES) {
      const p = planetPos(n, jd);
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = PLANET_COLOR[n];
      ctx.beginPath(); ctx.arc(cx + p.x * sc, cy + p.y * sc, n === 'Jupiter' ? 4 : 2.6, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    jd += dt * DAYS_PER_SECOND;
    draw();
    raf = requestAnimationFrame(frame);
  }

  return {
    start() {
      if (raf) return;
      resize();
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
    resize,
  };
}
