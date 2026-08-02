/**
 * Report check.
 *
 * Flies every template, then renders the result card and the maths report for
 * it. Catches broken field references in the report copy — which a pure physics
 * test cannot see, because the integrator never reads them.
 *
 *   node tools/report-check.mjs
 */

const store = new Map();
const nodes = new Map();
const el = () => ({
  textContent: '', innerHTML: '', classList: { toggle: () => {}, add: () => {}, remove: () => {}, contains: () => false },
});
globalThis.document = { getElementById: (id) => nodes.get(id) || (nodes.set(id, el()), nodes.get(id)) };
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

const { createSpacecraft } = await import('../src/core/spacecraft.js');
const { MISSIONS, MISSION_ORDER, SANDBOX_ID, missionKind } = await import('../src/data/missions.js');
const { jdFromUTC, nowJd } = await import('../src/core/time.js');
const { showResult } = await import('../src/ui/flight/result.js');
const { mathReportHTML } = await import('../src/ui/flight/mathReport.js');

let failures = 0;

for (const id of [...MISSION_ORDER, SANDBOX_ID]) {
  const t = MISSIONS[id].tmpl;
  const ship = createSpacecraft({
    jd0: t.jump ? jdFromUTC(...t.jump) : nowJd(),
    pg: t.pg, rad: t.rad, dir: t.dir || 0,
    burnT: t.burn ? t.burn.t : null,
    burnDv: t.burn ? t.burn.dv : 0,
    missionId: id, mission: missionKind(id),
  });

  // The sandbox never reaches a verdict, so cap it.
  const limit = id === SANDBOX_ID ? 40000 : 4_000_000;
  let steps = 0;
  while (!ship.crash && !ship.done && steps < limit) { ship.step(); steps++; }

  try {
    const report = showResult(ship, 'learn');
    const math = mathReportHTML(ship, 'learn');
    const stats = nodes.get('rcStats').innerHTML;

    const bad = [];
    if (!report.title) bad.push('kein Titel');
    if (/undefined|NaN|\[object/.test(report.title + report.text)) bad.push('undefined/NaN im Text');
    if (/undefined|\[object/.test(stats)) bad.push('undefined in den Statistiken');
    if (/undefined|\[object/.test(math)) bad.push('undefined im Mathe-Report');
    if (!math.includes('mathbox')) bad.push('Mathe-Report leer');

    if (bad.length) { failures++; console.log(`✗ ${id.padEnd(11)} ${bad.join(', ')}`); }
    else console.log(`✓ ${id.padEnd(11)} ${report.title.slice(0, 46).padEnd(48)} ${math.length} Zeichen Mathe`);

    if (mathReportHTML(ship, 'play') !== '') { failures++; console.log(`✗ ${id}: Spielmodus zeigt Formeln`); }
  } catch (err) {
    failures++;
    console.log(`✗ ${id.padEnd(11)} ${err.message}`);
  }
}

console.log(failures ? `\n${failures} Problem(e)` : '\nAlle Berichte sauber gerendert');
process.exit(failures ? 1 : 0);
