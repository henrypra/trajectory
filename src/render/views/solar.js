/** Heliocentric view: the whole solar system, framed on wherever the ship is going. */

import {
  AU_KM, RADIUS, PLANET_NAMES, PLANET_COLOR, PLANET_LABEL, PLANET_MIN_PX, PLANET_PERIOD,
} from '../../core/constants.js';
import { planetPos } from '../../core/ephemeris.js';
import { camera, lerpFit } from '../camera.js';
import { drawPath, drawRocketMarker, drawCrashMark } from '../draw.js';
import { fmtKm } from '../../util/format.js';

const MAX_BODY_PX = 50000;
const CAMERA_TARGET = { mars: 'Mars', venus: 'Venus', merkur: 'Mercury', jupiter: 'Jupiter' };
const INTERPLANETARY = ['mars', 'venus', 'merkur', 'jupiter', 'sonne'];

/** Frame far enough out to hold the target planet and the ship, never closer than 2 AU. */
function framing(jd, ship, state) {
  if (!ship) return 9.9;
  let target = 2.0;
  const body = CAMERA_TARGET[ship.params.mission] || 'Mars';
  const p = planetPos(body, jd);
  target = Math.max(target, Math.hypot(p.x, p.y) * 1.25);
  if (state) target = Math.max(target, Math.hypot(state.x, state.y) * 1.3);
  else if (!INTERPLANETARY.includes(ship.params.mission)) target = 2.0;
  return target;
}

export function renderSolar(ctx, { W, H, jd, ship, state }) {
  const fit = lerpFit('solar', framing(jd, ship, state));
  const sc = Math.min(W, H) / 2 / fit * 0.92;
  camera.lastScale.solar = sc;
  const cx = W / 2 - camera.pan.solar.x * sc;
  const cy = H / 2 - camera.pan.solar.y * sc;

  // orbit rings
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(178,192,240,.4)';
  for (const n of PLANET_NAMES) {
    ctx.beginPath();
    for (let k = 0; k <= 128; k++) {
      const p = planetPos(n, jd + PLANET_PERIOD[n] * k / 128);
      if (k) ctx.lineTo(cx + p.x * sc, cy + p.y * sc);
      else ctx.moveTo(cx + p.x * sc, cy + p.y * sc);
    }
    ctx.stroke();
  }

  // the Sun
  const sr = Math.min(MAX_BODY_PX, Math.max(9.5, RADIUS.Sun / AU_KM * sc));
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, sr * 2.2);
  glow.addColorStop(0, '#fff3cf');
  glow.addColorStop(1, 'rgba(255,180,84,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy, sr * 2.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffcf4d';
  ctx.beginPath(); ctx.arc(cx, cy, sr, 0, 7); ctx.fill();

  // planets
  ctx.font = '10px ui-monospace, Menlo, Consolas, monospace';
  for (const n of PLANET_NAMES) {
    const p = planetPos(n, jd);
    const x = cx + p.x * sc, y = cy + p.y * sc;
    if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
    const pr = Math.min(MAX_BODY_PX, Math.max(PLANET_MIN_PX[n], RADIUS[n] / AU_KM * sc));
    ctx.fillStyle = PLANET_COLOR[n];
    ctx.beginPath(); ctx.arc(x, y, pr, 0, 7); ctx.fill();
    if (n === 'Saturn') {
      ctx.strokeStyle = 'rgba(150,138,100,.85)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(x, y, pr * 2.1, pr * .75, -0.4, 0, 7); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(206,215,250,.8)';
    ctx.fillText(PLANET_LABEL[n] || n, x + pr + 4, y - pr - 2);
  }

  if (ship && state) {
    drawPath(ctx, ship, (s) => ({ x: cx + s.x * sc, y: cy + s.y * sc }), jd, 2500);
    const ep = planetPos('Earth', jd);
    const distance = Math.hypot(state.x - ep.x, state.y - ep.y) * AU_KM;
    drawRocketMarker(ctx, cx + state.x * sc, cy + state.y * sc, W, H, `${fmtKm(distance)} von der Erde`);
  }

  if (ship && ship.crash && jd >= ship.crash.jd) {
    const last = ship.samples[ship.samples.length - 1];
    drawCrashMark(ctx, cx + last.x * sc, cy + last.y * sc);
  }
}
