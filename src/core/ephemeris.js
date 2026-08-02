/**
 * Positions and velocities of the Sun, planets and Moon.
 *
 * Planets use the JPL approximate Keplerian elements (Standish), projected onto
 * the ecliptic plane — the whole simulation is 2D. The Moon uses a low-precision
 * lunar theory. Both are accurate enough that real launch windows land where
 * they really do, which is the point of the game.
 */

import { ELEM, J2000, DEG, AU_KM, PLANET_NAMES } from './constants.js';

/** Solve Kepler's equation M = E − e·sin E for the eccentric anomaly. */
export function kepler(M, e) {
  M = ((M % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 12; i++) {
    const f = E - e * Math.sin(E) - M;
    E -= f / (1 - e * Math.cos(E));
  }
  return E;
}

/** Heliocentric position of a planet in AU. */
export function planetPos(name, jd) {
  const el = ELEM[name];
  const T = (jd - J2000) / 36525;
  const a = el[0] + el[6] * T;
  const e = el[1] + el[7] * T;
  const L = (el[3] + el[9] * T) * DEG;
  const vp = (el[4] + el[10] * T) * DEG;
  const E = kepler(L - vp, e);
  const nu = Math.atan2(Math.sqrt(1 - e * e) * Math.sin(E), Math.cos(E) - e);
  const r = a * (1 - e * Math.cos(E));
  const lon = nu + vp;
  return { x: r * Math.cos(lon), y: r * Math.sin(lon) };
}

/** Geocentric position of the Moon, projected on the ecliptic, in AU. */
export function moonRel(jd) {
  const d = jd - J2000;
  const L = (218.316 + 13.176396 * d) * DEG;
  const M = (134.963 + 13.064993 * d) * DEG;
  const F = (93.272 + 13.229350 * d) * DEG;
  const lon = L + 6.289 * DEG * Math.sin(M);
  const lat = 5.128 * DEG * Math.sin(F);
  const distKm = 385001 - 20905 * Math.cos(M);
  const rho = distKm * Math.cos(lat) / AU_KM;
  return { x: rho * Math.cos(lon), y: rho * Math.sin(lon) };
}

/** Every gravitating body at time jd, in heliocentric AU. */
export function bodiesAt(jd) {
  const arr = [{ name: 'Sun', x: 0, y: 0 }];
  for (const n of PLANET_NAMES) {
    const p = planetPos(n, jd);
    arr.push({ name: n, x: p.x, y: p.y });
  }
  const e = arr[3];
  const m = moonRel(jd);
  arr.push({ name: 'Moon', x: e.x + m.x, y: e.y + m.y });
  return arr;
}

/** Velocity by central difference, in AU/day. 'Moon' returns absolute velocity. */
export function bodyVel(name, jd) {
  const h = 0.002;
  let p1, p2;
  if (name === 'Moon') {
    const e1 = planetPos('Earth', jd - h), m1 = moonRel(jd - h);
    const e2 = planetPos('Earth', jd + h), m2 = moonRel(jd + h);
    p1 = { x: e1.x + m1.x, y: e1.y + m1.y };
    p2 = { x: e2.x + m2.x, y: e2.y + m2.y };
  } else {
    p1 = planetPos(name, jd - h);
    p2 = planetPos(name, jd + h);
  }
  return { x: (p2.x - p1.x) / (2 * h), y: (p2.y - p1.y) / (2 * h) };
}

/** Absolute position of the Moon in AU. */
export function moonPos(jd) {
  const e = planetPos('Earth', jd);
  const m = moonRel(jd);
  return { x: e.x + m.x, y: e.y + m.y };
}
