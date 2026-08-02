/**
 * Textbook two-body orbital mechanics — the paper version of what the
 * integrator does numerically. Everything here works in km and seconds so the
 * numbers can be printed straight into the formulas shown to the player.
 */

import { AU_KM, KMS, MU_EARTH, MU_SUN, R0_KM } from './constants.js';

/** Specific orbital energy, km²/s². Negative = bound. */
export function specificEnergy(vKms, rKm, mu = MU_EARTH) {
  return vKms * vKms / 2 - mu / rKm;
}

export function circularVelocity(rKm, mu = MU_EARTH) {
  return Math.sqrt(mu / rKm);
}

export function escapeVelocity(rKm, mu = MU_EARTH) {
  return Math.sqrt(2 * mu / rKm);
}

/** Vis-viva: speed on an orbit of semi-major axis a at radius r. */
export function visViva(rKm, aKm, mu = MU_EARTH) {
  return Math.sqrt(mu * (2 / rKm - 1 / aKm));
}

/** Hohmann transfer between two circular radii. */
export function hohmann(r1Km, r2Km, mu = MU_EARTH) {
  const a = (r1Km + r2Km) / 2;
  return {
    a,
    vDepart: visViva(r1Km, a, mu),
    vArrive: visViva(r2Km, a, mu),
    vCirc1: circularVelocity(r1Km, mu),
    vCirc2: circularVelocity(r2Km, mu),
    timeSeconds: Math.PI * Math.sqrt(a * a * a / mu),
  };
}

/** Orbital period in seconds. */
export function period(aKm, mu = MU_EARTH) {
  return 2 * Math.PI * Math.sqrt(aKm * aKm * aKm / mu);
}

/** Synodic period between two orbital periods (any consistent unit). */
export function synodicPeriod(t1, t2) {
  return 1 / Math.abs(1 / t1 - 1 / t2);
}

/**
 * The geocentric conic a departure speed produces, and — if it is an ellipse
 * that reaches `targetRKm` — the flight time to get there via Kepler's equation.
 */
export function ellipseTo(v0Kms, targetRKm) {
  const eps = specificEnergy(v0Kms, R0_KM);
  if (eps >= 0) return { hyperbolic: true, vInf: Math.sqrt(2 * eps), eps };

  const a = -MU_EARTH / (2 * eps);
  const e = 1 - R0_KM / a;
  const rApo = a * (1 + e);

  let timeDays = null;
  if (targetRKm <= rApo) {
    const cosE = Math.min(1, Math.max(-1, (1 - targetRKm / a) / e));
    const E = Math.acos(cosE);
    const M = E - e * Math.sin(E);
    const n = Math.sqrt(MU_EARTH / (a * a * a));
    timeDays = M / n / 86400;
  }
  return { hyperbolic: false, a, e, rApo, eps, timeDays };
}

/** Eccentric anomaly at a given radius on an ellipse, in degrees. */
export function eccentricAnomalyAt(rKm, aKm, e) {
  return Math.acos(Math.min(1, Math.max(-1, (1 - rKm / aKm) / e))) * 180 / Math.PI;
}

/** Heliocentric orbital elements from an integrator state (AU / AU-per-day). */
export function helioElements(state) {
  if (!state) return null;
  const r = Math.hypot(state.x, state.y) * AU_KM;
  const v = Math.hypot(state.vx, state.vy) * KMS;
  const a = 1 / (2 / r - v * v / MU_SUN);
  const h = (state.x * state.vy - state.y * state.vx) * AU_KM * KMS;
  const e = Math.sqrt(Math.max(0, 1 - h * h / (MU_SUN * a)));
  return { r, v, a, e, rApo: a * (1 + e), rPeri: a * (1 - e) };
}

/** Hyperbolic excess speed left over after climbing out of Earth's well. */
export function hyperbolicExcess(v0Kms, vEscapeKms) {
  const v2 = v0Kms * v0Kms - vEscapeKms * vEscapeKms;
  return v2 > 0 ? Math.sqrt(v2) : NaN;
}
