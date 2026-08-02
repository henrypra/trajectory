/**
 * The spacecraft: a live integration that advances alongside the world clock.
 *
 * There is no precomputed trajectory. The ship is stepped forward as time runs,
 * so what you see on screen is the integration itself, and the clock is held
 * back whenever the physics has not caught up yet.
 */

import {
  AU_KM, KMS, RADIUS, CRASH_MARGIN, DEFAULT_CRASH_MARGIN,
  PARK_ALT_KM, ASCENT_DAYS, ASCENT_BLEND_DAYS,
} from './constants.js';
import { planetPos, bodyVel } from './ephemeris.js';
import { createEngine } from './integrator.js';
import { createTracker, trackEvents } from './missionRules.js';

const MAX_DT = 0.005;                 // days — coarsest step in deep space
const MAX_SAMPLES = 240000;           // long watches stay bounded
const SAMPLE_TRIM = 60000;

/**
 * @param {object} params
 * @param {number} params.jd0       launch time
 * @param {number} params.pg        departure speed relative to Earth, km/s
 * @param {number} params.rad       radial correction, km/s
 * @param {number} params.dir       departure heading in degrees from Earth's prograde
 * @param {?number} params.burnT    days after launch to burn, or null
 * @param {number} params.burnDv    burn magnitude, km/s
 * @param {string} params.missionId catalog id
 * @param {string} params.mission   rule kind
 */
export function createSpacecraft(params) {
  const engine = createEngine();
  const { jd0, pg, rad, dir = 0 } = params;

  const ep = planetPos('Earth', jd0);
  const ev = bodyVel('Earth', jd0);
  const rm = Math.hypot(ep.x, ep.y);
  const rHx = ep.x / rm, rHy = ep.y / rm;            // outward from the Sun
  let tHx = -rHy, tHy = rHx;                          // along Earth's motion
  if (tHx * ev.x + tHy * ev.y < 0) { tHx = -tHx; tHy = -tHy; }

  const alt0 = (RADIUS.Earth + PARK_ALT_KM) / AU_KM;

  // Depart along heading `dir`, starting at the perigee of that departure.
  const th = dir * Math.PI / 180, ct = Math.cos(th), sn = Math.sin(th);
  const ux = ct * tHx + sn * rHx, uy = ct * tHy + sn * rHy;     // velocity direction
  const nx = -sn * tHx + ct * rHx, ny = -sn * tHy + ct * rHy;   // outward, normal to it

  const s = {
    x: ep.x + nx * alt0,
    y: ep.y + ny * alt0,
    vx: ev.x + (pg / KMS) * ux + (rad / KMS) * nx,
    vy: ev.y + (pg / KMS) * uy + (rad / KMS) * ny,
  };

  const ship = {
    engine,
    params,
    s,
    t: jd0,
    jd0,
    burnJd: params.burnT != null ? jd0 + params.burnT : Infinity,
    burnPending: params.burnT != null,
    burnDv: params.burnDv || 0,
    samples: [{ t: jd0, x: s.x, y: s.y, vx: s.vx, vy: s.vy }],
    crash: null,
    done: null,
    doneShown: false,
    tracker: createTracker(),
    ascent: lookAheadAscent(engine, s, jd0),
    step,
    stateAt,
  };

  /**
   * One adaptive RK4 step, plus burn, crash test and mission tracking.
   * @returns {boolean} false once the ship has hit something.
   */
  function step() {
    let dt = engine.chooseDt(ship.s.x, ship.s.y, ship.t, MAX_DT);
    if (ship.burnPending && ship.t + dt >= ship.burnJd) dt = Math.max(ship.burnJd - ship.t, 1e-6);

    ship.s = engine.rk4(ship.s, ship.t, dt);
    ship.t += dt;

    if (ship.burnPending && ship.t >= ship.burnJd - 1e-9) applyBurn();

    for (const b of engine.bodies(ship.t)) {
      const dKm = Math.hypot(ship.s.x - b.x, ship.s.y - b.y) * AU_KM;
      const margin = CRASH_MARGIN[b.name] ?? DEFAULT_CRASH_MARGIN;
      if (dKm < RADIUS[b.name] + margin) { ship.crash = { name: b.name, jd: ship.t }; break; }
    }

    ship.samples.push({ t: ship.t, x: ship.s.x, y: ship.s.y, vx: ship.s.vx, vy: ship.s.vy });
    if (ship.samples.length > MAX_SAMPLES) ship.samples.splice(0, SAMPLE_TRIM);

    // Never re-judge a mission that already has a verdict.
    if (!ship.done) trackEvents(ship);
    return !ship.crash;
  }

  /**
   * Burn along the velocity relative to the dominant local body — Earth in Earth
   * orbit, the Moon inside its sphere of influence, the Sun in deep space. That
   * is the standard prograde/retrograde convention.
   */
  function applyBurn() {
    const dom = engine.dominantBody(ship.s.x, ship.s.y, ship.t);
    const dv = dom === 'Sun' ? { x: 0, y: 0 } : bodyVel(dom, ship.t);
    let rvx = ship.s.vx - dv.x, rvy = ship.s.vy - dv.y;
    let sp = Math.hypot(rvx, rvy);
    if (sp < 1e-9) { rvx = ship.s.vx; rvy = ship.s.vy; sp = Math.hypot(rvx, rvy); }
    const f = (ship.burnDv / KMS) / sp;
    ship.s.vx += rvx * f;
    ship.s.vy += rvy * f;
    ship.burnPending = false;
    ship.tracker.burnDone = true;
  }

  /** Interpolated state at any already-integrated time; null before launch. */
  function stateAt(jd) {
    if (jd < ship.jd0) return null;
    const S = ship.samples;
    if (jd >= S[S.length - 1].t) return S[S.length - 1];
    let lo = 0, hi = S.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (S[mid].t < jd) lo = mid; else hi = mid;
    }
    const a = S[lo], b = S[hi], f = (jd - a.t) / (b.t - a.t || 1);
    return {
      t: jd,
      x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f,
      vx: a.vx + (b.vx - a.vx) * f, vy: a.vy + (b.vy - a.vy) * f,
    };
  }

  return ship;
}

/**
 * One-time lookahead, cosmetic only (it ignores burns and crashes), so the
 * ground view's ascent animation can bend smoothly into the true trajectory
 * instead of snapping direction at handover.
 */
function lookAheadAscent(engine, s0, jd0) {
  let s = { x: s0.x, y: s0.y, vx: s0.vx, vy: s0.vy };
  let t = jd0;
  let handoff = null;
  const tHand = jd0 + ASCENT_DAYS;
  const tEnd = jd0 + ASCENT_DAYS + ASCENT_BLEND_DAYS;

  for (let guard = 0; t < tEnd - 1e-9 && guard < 4000; guard++) {
    let dt = engine.chooseDt(s.x, s.y, t, 0.0004);
    const target = handoff ? tEnd : tHand;
    if (t + dt > target) dt = Math.max(target - t, 1e-7);
    s = engine.rk4(s, t, dt);
    t += dt;
    if (!handoff && t >= tHand - 1e-9) handoff = { t, x: s.x, y: s.y, vx: s.vx, vy: s.vy };
  }

  return { handoff, end: { t, x: s.x, y: s.y, vx: s.vx, vy: s.vy }, handLocal: null };
}
