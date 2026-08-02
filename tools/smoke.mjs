/**
 * Physics smoke test.
 *
 * Flies every mission's verified template through the real integrator and
 * asserts it still reaches the verdict it is documented to reach. This is the
 * regression net for the core: it imports nothing that touches the DOM.
 *
 *   node tools/smoke.mjs
 */

import { createSpacecraft } from '../src/core/spacecraft.js';
import { MISSIONS, MISSION_ORDER, missionKind } from '../src/data/missions.js';
import { jdFromUTC, nowJd } from '../src/core/time.js';
import { RADIUS } from '../src/core/constants.js';

/** What each template is documented to achieve. */
const EXPECTED = {
  leo: { done: 'leo' },
  geo: { done: 'geo' },
  flyby: { done: 'flyby' },
  impact: { crash: 'Moon' },
  freereturn: { crash: 'Earth' },
  orbit: { done: 'orbit' },
  artemis: { crash: 'Earth' },
  mars: { done: 'mars' },
  venus: { done: 'venus' },
  merkur: { done: 'merkur' },
  jupiter: { done: 'jupiter' },
  sonne: { done: 'sonne' },
};

const MAX_STEPS = 4_000_000;

function fly(id) {
  const mission = MISSIONS[id];
  const t = mission.tmpl;
  const jd0 = t.jump ? jdFromUTC(...t.jump) : nowJd();

  const ship = createSpacecraft({
    jd0,
    pg: t.pg,
    rad: t.rad,
    dir: t.dir || 0,
    burnT: t.burn ? t.burn.t : null,
    burnDv: t.burn ? t.burn.dv : 0,
    missionId: id,
    mission: missionKind(id),
  });

  let steps = 0;
  while (!ship.crash && !ship.done && steps < MAX_STEPS) {
    ship.step();
    steps++;
  }
  return { ship, steps };
}

let failures = 0;
const started = Date.now();

for (const id of MISSION_ORDER) {
  const expected = EXPECTED[id];
  const { ship, steps } = fly(id);

  const gotDone = ship.done ? `${ship.done.ok ? 'ok' : 'fail'}:${ship.done.kind}` : null;
  const gotCrash = ship.crash ? ship.crash.name : null;

  let pass;
  if (expected.done) pass = ship.done?.ok === true && ship.done.kind === expected.done;
  else pass = gotCrash === expected.crash;

  const days = ((ship.crash?.jd ?? ship.t) - ship.jd0).toFixed(2);
  const extra = isFinite(ship.tracker.minMoon)
    ? ` · Mond ${Math.round(ship.tracker.minMoon - RADIUS.Moon)} km`
    : '';

  console.log(
    `${pass ? '✓' : '✗'} ${id.padEnd(11)} ${String(gotDone ?? `crash:${gotCrash}`).padEnd(18)}`
    + ` T+${days.padStart(8)} d · ${String(steps).padStart(7)} Schritte${pass ? '' : extra}`,
  );
  if (!pass) {
    failures++;
    console.log(`   erwartet: ${JSON.stringify(expected)} · bekommen: done=${gotDone} crash=${gotCrash}`);
  }
}

console.log(`\n${MISSION_ORDER.length - failures}/${MISSION_ORDER.length} bestanden`
  + ` in ${((Date.now() - started) / 1000).toFixed(1)} s`);
process.exit(failures ? 1 : 0);
