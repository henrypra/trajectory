/**
 * The simulation world: one clock, at most one spacecraft.
 *
 * This is deliberately mutable and non-reactive — it is read every frame by the
 * renderer and the HUD, so pushing it through an observable store would mean a
 * notification storm sixty times a second. UI state lives in state/store.js.
 *
 * The invariant that matters: physics sets the pace. If the integrator has not
 * caught up with the clock, the clock is pulled back to the last computed state,
 * so the ship is never drawn on extrapolated coordinates.
 */

import { createSpacecraft } from '../core/spacecraft.js';
import { clampJd, nowJd, EPHEMERIS_MAX_JD } from '../core/time.js';

const SPEEDS = [
  [1 / 86400, 'ECHTZEIT'],
  [1 / 1440, '1 Min/s'],
  [1 / 24, '1 Std/s'],
  [0.25, '6 Std/s'],
  [1, '1 Tag/s'],
  [7, '7 T/s'],
  [30, '30 T/s'],
  [365, '1 Jahr/s'],
];

const MAX_STEPS_PER_FRAME = 3600;
const MAX_SEEK_STEPS_PER_FRAME = 9000;
const REWIND_LIMIT_DAYS = 30;

export { SPEEDS };

export const world = {
  jd: nowJd(),
  seekJd: null,
  running: true,
  direction: 1,
  rate: 1 / 86400,
  ship: null,
  view: 'earth',
  groundTrail: [],
  /** Called once when a mission reaches a verdict or crashes. */
  onVerdict: null,
};

export function setSpeed(rate) {
  world.rate = rate;
}

export function togglePlay() {
  world.running = !world.running;
  return world.running;
}

export function setRunning(running) {
  world.running = running;
}

export function reverse() {
  world.direction = -world.direction;
  world.running = true;
  return world.direction;
}

export function setView(view) {
  world.view = view;
}

/**
 * Move the clock. While a live mission is still undecided, jumping forward
 * turns into a turbo-seek through the integrator rather than a teleport, so the
 * trajectory stays continuous.
 */
export function jumpTo(jd) {
  const target = clampJd(jd);
  const { ship } = world;
  if (ship && !ship.crash && !ship.done && target > ship.t + 1e-9) {
    world.seekJd = target;
  } else {
    world.seekJd = null;
    world.jd = target;
  }
}

export function jumpToNow() {
  jumpTo(nowJd());
  world.direction = 1;
}

export function launch(config) {
  world.ship = createSpacecraft({ ...config, jd0: world.jd });
  world.groundTrail.length = 0;
  world.running = true;
  world.direction = 1;
  return world.ship;
}

export function resetShip() {
  world.ship = null;
  world.seekJd = null;
  world.groundTrail.length = 0;
}

/** How far the integrator may run before we stop trusting the ephemeris. */
function maxSimDays(jd0) {
  return Math.max(60, Math.min(365 * 50, EPHEMERIS_MAX_JD - jd0 - 1));
}

function announceVerdict() {
  const { ship } = world;
  if (!ship || ship.doneShown || (!ship.crash && !ship.done)) return;
  ship.doneShown = true;
  world.running = false;
  if (world.onVerdict) world.onVerdict(ship);
}

function advancePhysics() {
  const { ship } = world;
  if (!ship) return;

  // A finished mission keeps flying — the satellite stays in orbit, the capsule
  // keeps coasting — until the ephemeris runs out or the safety cap is reached.
  if (ship.crash || ship.t - ship.jd0 > maxSimDays(ship.jd0)) {
    if (world.jd > ship.t) world.jd = ship.t;
    return;
  }

  let n = 0;
  while (ship.t < world.jd && n < MAX_STEPS_PER_FRAME) {
    if (!ship.step()) break;
    n++;
  }
  if (ship.t < world.jd) world.jd = ship.t;   // physics sets the pace, time waits
  announceVerdict();
}

function advanceSeek() {
  const { ship } = world;
  let n = 0;
  while (ship.t < world.seekJd && n < MAX_SEEK_STEPS_PER_FRAME && !ship.crash) {
    if (!ship.step()) break;
    n++;
  }
  world.jd = Math.min(ship.t, world.seekJd);
  if (ship.crash || ship.done) {
    announceVerdict();
    world.seekJd = null;
  } else if (ship.t >= world.seekJd - 1e-9) {
    world.seekJd = null;
  }
}

/** Advance the world by `dtReal` seconds of wall-clock time. */
export function advance(dtReal) {
  if (world.seekJd != null && world.ship) {
    advanceSeek();
    return;
  }
  if (world.seekJd != null) {
    world.jd = world.seekJd;
    world.seekJd = null;
  }
  if (!world.running) return;

  world.jd += world.rate * world.direction * dtReal;
  if (world.ship && world.direction > 0) advancePhysics();
  if (world.ship && world.jd < world.ship.jd0 - REWIND_LIMIT_DAYS) {
    world.jd = world.ship.jd0 - REWIND_LIMIT_DAYS;
  }
  world.jd = clampJd(world.jd);
}

/** Interpolated ship state at the current clock, or null. */
export function shipStateNow() {
  return world.ship ? world.ship.stateAt(world.jd) : null;
}
