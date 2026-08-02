/**
 * N-body integrator: fourth-order Runge–Kutta with an adaptive step.
 *
 * Every body in the ephemeris pulls on the spacecraft simultaneously — there is
 * no patched-conics approximation anywhere in the flight path. The step size
 * shrinks near massive bodies so a low orbit stays stable without making deep
 * cruise unbearably slow.
 */

import { GG, MASS } from './constants.js';
import { bodiesAt } from './ephemeris.js';

const MIN_DT = 8e-5;          // days — floor on the adaptive step
const STEPS_PER_ORBIT = 150;  // resolution target near any body

export function createEngine() {
  const cache = new Map();

  function bodies(jd) {
    let b = cache.get(jd);
    if (!b) {
      if (cache.size > 16) cache.clear();
      b = bodiesAt(jd);
      cache.set(jd, b);
    }
    return b;
  }

  function accel(px, py, jd) {
    const bs = bodies(jd);
    let ax = 0, ay = 0;
    for (const b of bs) {
      const dx = b.x - px, dy = b.y - py;
      const r2 = dx * dx + dy * dy;
      const r = Math.sqrt(r2 < 1e-14 ? 1e-14 : r2);
      const f = GG * MASS[b.name] / (r2 * r);
      ax += f * dx;
      ay += f * dy;
    }
    return [ax, ay];
  }

  /** Cap dt at a fraction of the local circular period of the nearest bodies. */
  function chooseDt(px, py, jd, maxDt) {
    const bs = bodies(jd);
    let dt = maxDt;
    for (const b of bs) {
      if (b.name === 'Sun') continue;
      const dx = px - b.x, dy = py - b.y;
      const r = Math.sqrt(dx * dx + dy * dy);
      const period = 2 * Math.PI * Math.sqrt(r * r * r / (GG * MASS[b.name]));
      const c = period / STEPS_PER_ORBIT;
      if (c < dt) dt = c;
    }
    return dt < MIN_DT ? MIN_DT : dt;
  }

  function rk4(s, jd, dt) {
    const a1 = accel(s.x, s.y, jd);
    const x2 = s.x + s.vx * dt / 2, y2 = s.y + s.vy * dt / 2;
    const vx2 = s.vx + a1[0] * dt / 2, vy2 = s.vy + a1[1] * dt / 2;
    const a2 = accel(x2, y2, jd + dt / 2);
    const x3 = s.x + vx2 * dt / 2, y3 = s.y + vy2 * dt / 2;
    const vx3 = s.vx + a2[0] * dt / 2, vy3 = s.vy + a2[1] * dt / 2;
    const a3 = accel(x3, y3, jd + dt / 2);
    const x4 = s.x + vx3 * dt, y4 = s.y + vy3 * dt;
    const vx4 = s.vx + a3[0] * dt, vy4 = s.vy + a3[1] * dt;
    const a4 = accel(x4, y4, jd + dt);
    return {
      x: s.x + dt / 6 * (s.vx + 2 * vx2 + 2 * vx3 + vx4),
      y: s.y + dt / 6 * (s.vy + 2 * vy2 + 2 * vy3 + vy4),
      vx: s.vx + dt / 6 * (a1[0] + 2 * a2[0] + 2 * a3[0] + a4[0]),
      vy: s.vy + dt / 6 * (a1[1] + 2 * a2[1] + 2 * a3[1] + a4[1]),
    };
  }

  /** The body whose gravity dominates right here — burns are measured against it. */
  function dominantBody(px, py, jd) {
    const bs = bodies(jd);
    let name = 'Sun', best = -1;
    for (const b of bs) {
      const dx = px - b.x, dy = py - b.y;
      const a = GG * MASS[b.name] / (dx * dx + dy * dy);
      if (a > best) { best = a; name = b.name; }
    }
    return name;
  }

  return { bodies, accel, chooseDt, rk4, dominantBody };
}
