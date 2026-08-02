/**
 * Mission verdicts.
 *
 * Every mission is a rule that watches the live trajectory and eventually
 * returns a verdict — success or a specific, diagnosable failure. Rules run once
 * per integration step and only while the mission is still undecided, so the
 * first verdict sticks and the ship keeps flying afterwards.
 *
 * A rule may define:
 *   track(ctx)   — update the tracker, optionally set ctx.ship.done
 *   timeout      — { days, kind, overrides } — a deadline for the mission
 */

import { AU_KM, GG, MASS, RADIUS, MOON_SOI_KM } from './constants.js';
import { planetPos, moonRel, bodyVel } from './ephemeris.js';

export function createTracker() {
  return {
    minMoon: Infinity, minMoonJd: 0,
    minTarget: Infinity, minTargetJd: 0,
    minEAfter: Infinity, minEAfterJd: 0,
    minPeri: Infinity, minPeriJd: 0,
    peri: null, apo: null,
    phase: 'out', soiIn: false, soiOut: false, burnDone: false,
    window: [], lastDM: Infinity, lastDE: Infinity, lastDTarget: Infinity,
  };
}

// --- rule builders ---------------------------------------------------------

/**
 * Interplanetary flyby: get within `limitKm` of a planet, then start receding.
 * The 1.4× recession test is what turns "closest so far" into "closest approach".
 */
function flybyRule({ body, limitKm, days, missKind, kind }) {
  return {
    track(ctx) {
      const { ship, tracker } = ctx;
      const p = planetPos(body, ship.t);
      const d = Math.hypot(ship.s.x - p.x, ship.s.y - p.y) * AU_KM;
      if (d < tracker.minTarget) { tracker.minTarget = d; tracker.minTargetJd = ship.t; }
      if (tracker.minTarget <= limitKm && d > tracker.minTarget * 1.4) ship.done = { ok: true, kind };
      tracker.lastDTarget = d;
    },
    timeout: { days, kind: missKind, overrides: true },
  };
}

/**
 * Satellite insertion: sample Earth distance over a rolling window, derive
 * perigee and apogee from it, and require a bound orbit inside the target band.
 */
function satelliteRule({ spanDays, settleDays, periMinKm, apoMaxKm, kind }) {
  return {
    track(ctx) {
      const { ship, tracker, dE, T } = ctx;
      tracker.window.push([ship.t, dE]);
      while (tracker.window.length && tracker.window[0][0] < ship.t - spanDays) tracker.window.shift();

      if (T > settleDays && tracker.window.length > 50 && ship.samples.length % 40 === 0) {
        let lo = Infinity, hi = -Infinity;
        for (const w of tracker.window) {
          if (w[1] < lo) lo = w[1];
          if (w[1] > hi) hi = w[1];
        }
        tracker.peri = lo - RADIUS.Earth;
        tracker.apo = hi - RADIUS.Earth;

        const ev = bodyVel('Earth', ship.t);
        const vRel = Math.hypot(ship.s.vx - ev.x, ship.s.vy - ev.y);
        const energy = 0.5 * vRel * vRel - GG * MASS.Earth / (dE / AU_KM);

        if (energy < 0 && tracker.peri >= periMinKm && tracker.apo <= apoMaxKm) {
          ship.done = { ok: true, kind };
        }
        if (energy >= 0 && dE > 1.2e6) ship.done = { ok: false, kind: 'escaped' };
      }
    },
    timeout: { days: 4.5, kind: 'sat_timeout', overrides: true },
  };
}

/** Shared deadline for everything that aims at the Moon. */
const MOON_TIMEOUT = { days: 16, kind: 'window', overrides: false };

// --- the rule table --------------------------------------------------------

export const RULES = {
  leo: satelliteRule({ spanDays: 0.55, settleDays: 0.6, periMinKm: 150, apoMaxKm: 2000, kind: 'leo' }),
  geo: satelliteRule({ spanDays: 1.15, settleDays: 1.5, periMinKm: 33786, apoMaxKm: 37786, kind: 'geo' }),

  flyby: {
    track({ ship, tracker, dM, T }) {
      if (tracker.minMoon - RADIUS.Moon <= 50000 && dM > tracker.minMoon * 1.35 && T > 0.5) {
        ship.done = { ok: true, kind: 'flyby' };
      }
    },
    timeout: MOON_TIMEOUT,
  },

  // Success for the impactor arrives through the crash path, not here.
  impact: { timeout: MOON_TIMEOUT },

  freereturn: {
    track({ ship, tracker, dE, dM }) {
      if (tracker.phase === 'out' && tracker.minMoon - RADIUS.Moon <= 50000 && dM > tracker.minMoon * 1.3) {
        tracker.phase = 'home';
      }
      // Coming home means actually arriving: re-entry is handled by the crash path.
      // Only if the capsule skips past Earth and starts receding do we call it here.
      if (tracker.phase === 'home' && tracker.minEAfter - RADIUS.Earth <= 50000
          && dE > tracker.minEAfter * 1.6 && dE > 150000) {
        ship.done = { ok: true, kind: 'freereturn' };
      }
    },
    timeout: MOON_TIMEOUT,
  },

  orbit: {
    track({ ship, tracker, dM }) {
      if (!tracker.burnDone) return;
      if (dM < MOON_SOI_KM) tracker.soiIn = true;
      else if (tracker.soiIn) tracker.soiOut = true;

      if (tracker.soiIn && !tracker.soiOut && ship.t > ship.burnJd + 2) {
        const mv = bodyVel('Moon', ship.t);
        const vRel = Math.hypot(ship.s.vx - mv.x, ship.s.vy - mv.y);
        const energy = 0.5 * vRel * vRel - GG * MASS.Moon / (dM / AU_KM);
        if (energy < 0) ship.done = { ok: true, kind: 'orbit' };
      }
      if (tracker.soiOut) ship.done = { ok: false, kind: 'notcaptured' };
    },
    timeout: MOON_TIMEOUT,
  },

  mars:    flybyRule({ body: 'Mars',    limitKm: 1e6, days: 340, missKind: 'marsmiss',    kind: 'mars' }),
  venus:   flybyRule({ body: 'Venus',   limitKm: 1e6, days: 300, missKind: 'venusmiss',   kind: 'venus' }),
  merkur:  flybyRule({ body: 'Mercury', limitKm: 3e6, days: 300, missKind: 'merkurmiss',  kind: 'merkur' }),
  jupiter: flybyRule({ body: 'Jupiter', limitKm: 5e7, days: 900, missKind: 'jupitermiss', kind: 'jupiter' }),

  sonne: {
    track({ ship, tracker, T }) {
      const rSun = Math.hypot(ship.s.x, ship.s.y);
      if (rSun < tracker.minPeri) { tracker.minPeri = rSun; tracker.minPeriJd = ship.t; }
      // Success once we have passed perihelion and are climbing back out.
      if (tracker.minPeri <= 0.35 && rSun > tracker.minPeri * 1.15 && T > 20) {
        ship.done = { ok: true, kind: 'sonne' };
      }
    },
    timeout: { days: 420, kind: 'sonnemiss', overrides: true },
  },

  // The sandbox never reaches a verdict — it just keeps flying.
  free: {},
};

/**
 * Advance the tracker one step and apply the mission's rule.
 * Call only while the mission is undecided.
 */
export function trackEvents(ship) {
  const tracker = ship.tracker;
  const ep = planetPos('Earth', ship.t);
  const mr = moonRel(ship.t);
  const dE = Math.hypot(ship.s.x - ep.x, ship.s.y - ep.y) * AU_KM;
  const dM = Math.hypot(ship.s.x - ep.x - mr.x, ship.s.y - ep.y - mr.y) * AU_KM;
  const T = ship.t - ship.jd0;

  // Closest lunar approach, and the closest return to Earth after it.
  if (T > 0.02 && dM < tracker.minMoon) {
    tracker.minMoon = dM;
    tracker.minMoonJd = ship.t;
    tracker.minEAfter = Infinity;
  }
  if (ship.t > tracker.minMoonJd + 0.1 && dE < tracker.minEAfter) {
    tracker.minEAfter = dE;
    tracker.minEAfterJd = ship.t;
  }

  const rule = RULES[ship.params.mission];
  if (rule) {
    const ctx = { ship, tracker, dE, dM, T };
    if (rule.track) rule.track(ctx);
    const to = rule.timeout;
    if (to && T > to.days && (to.overrides || !ship.done)) {
      ship.done = { ok: false, kind: to.kind };
    }
  }

  tracker.lastDM = dM;
  tracker.lastDE = dE;
}
