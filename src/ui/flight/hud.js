/**
 * The per-frame heads-up display: flight regime, clock, and the launch line.
 *
 * Updated from the animation loop rather than the store — these values change
 * sixty times a second and nothing else needs to react to them.
 */

import { $ } from '../../util/dom.js';
import { AU_KM, KMS, RADIUS, MOON_SOI_KM, ASCENT_DAYS, PLANET_LABEL } from '../../core/constants.js';
import { planetPos, moonRel, bodyVel } from '../../core/ephemeris.js';
import { world, shipStateNow } from '../../sim/world.js';
import { fmtDate, fmtTime, fmtBoth, fmtKm } from '../../util/format.js';

const TARGET_BODY = { mars: ['Mars', 'Mars'], venus: ['Venus', 'Venus'], merkur: ['Mercury', 'Merkur'], jupiter: ['Jupiter', 'Jupiter'] };
const DOMINANT_LABEL = { Earth: 'Erde', Moon: 'Mond', Sun: 'Sonne' };

/** Where we are and how fast, phrased the way a flight controller would. */
function regime() {
  const { ship, jd } = world;
  if (!ship) {
    return ['Auf der Rampe', 'Mission wählen, dann START drücken — gezündet wird zur aktuellen Simulationszeit'];
  }

  const state = shipStateNow();
  if (!state) {
    return ['Noch nicht gestartet', `Du hast vor den Abhebezeitpunkt zurückgespult (${fmtBoth(ship.jd0)})`];
  }
  if (ship.crash && jd >= ship.crash.jd) {
    return ['Verloren', `Eingeschlagen auf ${PLANET_LABEL[ship.crash.name] || ship.crash.name} · ${fmtBoth(ship.crash.jd)}`];
  }

  const ep = planetPos('Earth', jd);
  const m = moonRel(jd);
  const dE = Math.hypot(state.x - ep.x, state.y - ep.y) * AU_KM;
  const dM = Math.hypot(state.x - ep.x - m.x, state.y - ep.y - m.y) * AU_KM;
  const T = jd - ship.jd0;

  let dominant = 'Earth';
  let dv = bodyVel('Earth', jd);
  if (dM < MOON_SOI_KM) { dominant = 'Moon'; dv = bodyVel('Moon', jd); }
  else if (dE > 1.5e6) { dominant = 'Sun'; dv = { x: 0, y: 0 }; }
  const vRel = Math.hypot(state.vx - dv.x, state.vy - dv.y) * KMS;

  let name;
  if (T < ASCENT_DAYS) name = 'Aufstieg 🔥';
  else if (dM < MOON_SOI_KM) name = 'Mondnaher Raum';
  else if (dE - RADIUS.Earth < 2500) name = 'Niedriger Erdorbit';
  else if (dE < 80000) name = 'Hoher Erdorbit';
  else if (dE < 1.5e6) name = 'Zislunarer Raum';
  else name = 'Interplanetarer Raum';

  let sub = `T+ ${T.toFixed(2)} d · ${vRel.toFixed(2)} km/s rel. ${DOMINANT_LABEL[dominant] || dominant}`;
  sub += dominant === 'Moon'
    ? ` · ${fmtKm(dM - RADIUS.Moon)} über dem Mond`
    : ` · ${fmtKm(dE)} von der Erde`;

  const target = TARGET_BODY[ship.params.mission];
  if (target && name === 'Interplanetarer Raum') {
    const p = planetPos(target[0], jd);
    sub += ` · ${fmtKm(Math.hypot(state.x - p.x, state.y - p.y) * AU_KM)} zu ${target[1]}`;
  }
  return [name, sub];
}

export function updateHUD() {
  const { ship, jd } = world;

  $('launchWhen').innerHTML = ship
    ? `Im Flug seit <b>${fmtBoth(ship.jd0)}</b>`
    : `Startet zur aktuellen Simulationszeit:<br><b>${fmtBoth(jd)}</b> — über die Zeitleiste oder eine Vorlage änderbar`;

  $('clockDate').textContent = fmtDate(jd);
  $('clockTime').textContent = fmtTime(jd);

  const [main, sub] = regime();
  $('statusMain').textContent = main;
  $('statusSub').textContent = sub;

  $('statusPulse').style.background = ship
    ? (ship.crash ? 'var(--bad)' : (ship.done ? 'var(--good)' : 'var(--accent)'))
    : 'var(--text-faint)';
}
