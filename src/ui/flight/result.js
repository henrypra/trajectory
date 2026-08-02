/**
 * The flight report.
 *
 * Failure messages are diagnostic on purpose: they say what actually happened
 * and which control to move, because "mission failed" teaches nothing.
 */

import { $ } from '../../util/dom.js';
import { RADIUS, MU_EARTH, AU_KM } from '../../core/constants.js';
import { period } from '../../core/orbitalMath.js';
import { markCompleted } from '../../state/progress.js';
import { fmtKm, fmtMioKm, fmtBoth, nf } from '../../util/format.js';
import { mathReportHTML } from './mathReport.js';

const ACCUSATIVE = {
  Sun: 'die Sonne', Mercury: 'Merkur', Venus: 'Venus', Earth: 'die Erde', Mars: 'den Mars',
  Jupiter: 'Jupiter', Saturn: 'Saturn', Uranus: 'Uranus', Neptune: 'Neptun', Moon: 'den Mond',
};
const den = (n) => ACCUSATIVE[n] || n;

const TARGET_NAMES = { mars: 'Mars', venus: 'Venus', merkur: 'Merkur', jupiter: 'Jupiter' };

/** Success and failure copy for every verdict a mission rule can produce. */
function verdictText(ship, kind) {
  const tr = ship.tracker;
  const moonAlt = tr.minMoon - RADIUS.Moon;
  const days = (jd) => (jd - ship.jd0).toFixed(0);

  switch (kind) {
    case 'leo': return ['Satellit ausgesetzt 🛰️',
      `Stabile niedrige Erdumlaufbahn: ${fmtKm(tr.peri)} × ${fmtKm(tr.apo)} Höhe. Er kreist weiter — schau ruhig zu.`];
    case 'geo': return ['Willkommen im GEO-Ring 📡',
      `Geostationäre Bahn erreicht: ${fmtKm(tr.peri)} × ${fmtKm(tr.apo)} Höhe (Ziel 35.786 km).`];
    case 'flyby': return ['Mond-Vorbeiflug 🌕',
      `Am ${fmtBoth(tr.minMoonJd)} in ${fmtKm(moonAlt)} über der Oberfläche am Mond vorbeigezogen.`
      + (moonAlt < 10000 ? ' Eine Passage wie aus dem Lehrbuch.' : '')];
    case 'freereturn': {
      const artemis = ship.params.missionId === 'artemis';
      return [
        artemis ? 'Artemis II — Crew sicher zu Hause 👨‍🚀' : 'Freie Rückkehr — willkommen daheim ∞',
        (artemis ? 'Deine Crew umrundete die Mondrückseite in ' : 'Um den Mond in ')
        + `${fmtKm(moonAlt)} am ${fmtBoth(tr.minMoonJd)}, dann antriebslos zurück bis auf `
        + `${fmtKm(Math.max(0, tr.minEAfter - RADIUS.Earth))} an die Erde — ohne ein einziges Manöver nach dem Start.`,
      ];
    }
    case 'orbit': return ['Der Mond hat einen neuen Satelliten 🌙',
      `Eingefangen. Dein Bremsmanöver mit ${Math.abs(ship.params.burnDv).toFixed(2)} km/s nahe der größten `
      + `Annäherung hat ihn in eine Mondumlaufbahn gezogen (tiefster Punkt ${fmtKm(moonAlt)}).`];
    case 'mars': return ['Mars-Begegnung 🔴',
      `Größte Annäherung ${fmtKm(tr.minTarget)} am ${fmtBoth(tr.minTargetJd)}, nach ${days(tr.minTargetJd)} Tagen Flug.`
      + (tr.minTarget < 3e5 ? ' Ein außergewöhnlich naher Vorbeiflug.' : '')];
    case 'venus': return ['Venus erreicht 🟡',
      `Größte Annäherung ${fmtKm(tr.minTarget)} am ${fmtBoth(tr.minTargetJd)}, nach ${days(tr.minTargetJd)} Tagen `
      + 'Flug. Du bist nach innen geflogen — durch Bremsen, nicht durch Beschleunigen.'];
    case 'merkur': return ['Merkur erreicht ⚪',
      `Größte Annäherung ${fmtKm(tr.minTarget)} am ${fmtBoth(tr.minTargetJd)}. Der energetisch teuerste Planet `
      + 'des inneren Systems — geschafft.'];
    case 'jupiter': return ['Jupiter erreicht 🟠',
      `Größte Annäherung ${fmtMioKm(tr.minTarget)} am ${fmtBoth(tr.minTargetJd)}, nach `
      + `${((tr.minTargetJd - ship.jd0) / 365.25).toFixed(2)} Jahren Flug. Willkommen im äußeren Sonnensystem.`];
    case 'sonne': return ['Sonnennächster Punkt erreicht ☀️',
      `Perihel ${nf(tr.minPeri, 3)} AE (${fmtKm(tr.minPeri * AU_KM)}) am ${fmtBoth(tr.minPeriJd)} — `
      + 'innerhalb der Merkurbahn.'];

    case 'escaped': return ['Der Erde ganz entkommen',
      'Viel zu schnell für diese Mission — der Satellit hat die Erdanziehung hinter sich gelassen. '
      + 'Nimm die Startgeschwindigkeit zurück auf 7,7–10,2 km/s.'];
    case 'sat_timeout': return ['Keine stabile Bahn',
      `Nach vier Tagen liegt die Bahn immer noch nicht im Zielband (${tr.peri != null ? `${fmtKm(tr.peri)} × ${fmtKm(tr.apo)}` : '—'}). `
      + 'Schau in die Tipps — hier zählen die Zahlen.'];
    case 'notcaptured': return ['Der Mond ließ dich ziehen',
      'Das Manöver hat gebremst, aber nicht genug — du bist wieder aus der Mond-Einflusssphäre herausgestiegen. '
      + `Stärker bremsen (negativer), genau bei größter Annäherung (${fmtBoth(tr.minMoonJd)}).`];
    case 'window': return ['Fenster geschlossen',
      `16 Tage unterwegs ohne Ergebnis. Bisher größte Mondnähe: ${fmtKm(moonAlt)} am ${fmtBoth(tr.minMoonJd)}. `
      + 'Das Datum ist das Zielfernrohr — nimm die Vorlage oder verschieb die Startzeit um Stunden.'];
    case 'marsmiss': return ['Mars verfehlt',
      `Größte Annäherung ${fmtMioKm(tr.minTarget)} am ${fmtBoth(tr.minTargetJd)}. Verschieb das Datum um ein bis `
      + 'zwei Tage oder die Geschwindigkeit um ~0,02 km/s.'];
    case 'venusmiss': return ['Venus verfehlt',
      `Größte Annäherung ${fmtMioKm(tr.minTarget)} am ${fmtBoth(tr.minTargetJd)}. Prüfe Richtung (~180°) und Geschwindigkeit.`];
    case 'merkurmiss': return ['Merkur verfehlt',
      `Größte Annäherung ${fmtMioKm(tr.minTarget)}. Der Merkur ist schnell und klein — es braucht mehr Bremsleistung.`];
    case 'jupitermiss': return ['Jupiter verfehlt',
      `Größte Annäherung ${fmtMioKm(tr.minTarget)}. Bei so langen Flügen wirken kleine Startfehler enorm — `
      + 'justiere die Zielkorrektur.'];
    case 'sonnemiss': return ['Zu weit von der Sonne',
      `Dein Perihel blieb bei ${nf(tr.minPeri, 3)} AE. Du musst mehr Bahngeschwindigkeit abbauen: `
      + 'Richtung 180° und mehr Startgeschwindigkeit.'];
    default: return ['Flug beendet', ''];
  }
}

/** Crashes are judged before rules: some of them are the mission succeeding. */
function crashOutcome(ship, kind) {
  const crash = ship.crash;
  const tr = ship.tracker;
  const moonAlt = tr.minMoon - RADIUS.Moon;

  if (kind === 'impact' && crash.name === 'Moon') {
    return [true, 'Direkter Einschlag 💥',
      `Deine Sonde traf die Mondoberfläche am ${fmtBoth(crash.jd)}, `
      + `${(crash.jd - ship.jd0).toFixed(2)} Tage nach dem Start.`];
  }
  if (kind === 'mars' && crash.name === 'Mars') {
    return [true, 'Mars — Volltreffer', `Mehr als ein Vorbeiflug: Die Sonde traf den Mars selbst am ${fmtBoth(crash.jd)}.`];
  }
  if (kind === 'freereturn' && crash.name === 'Earth' && crash.jd > tr.minMoonJd && moonAlt <= 50000) {
    const artemis = ship.params.missionId === 'artemis';
    return [true,
      artemis ? 'Artemis II — Crew sicher zu Hause 👨‍🚀' : 'Freie Rückkehr — willkommen daheim ∞',
      `Du bist am ${fmtBoth(tr.minMoonJd)} in ${fmtKm(moonAlt)} hinter dem Mond herumgeschwenkt, und seine `
      + `Schwerkraft hat dich den ganzen Weg zurückgetragen: Wiedereintritt am ${fmtBoth(crash.jd)}. `
      + 'Keine Manöver nach dem Start — '
      + (artemis ? 'genau das Profil, das Artemis II fliegt.' : 'exakt wie Apollo 8 und 13.')];
  }

  if (crash.name === 'Earth') {
    return [false, 'Wiedereintritt in die Atmosphäre',
      `Die Bahn tauchte am ${fmtBoth(crash.jd)} zurück in die Atmosphäre. `
      + (kind === 'leo' || kind === 'geo'
        ? 'Etwas mehr Startgeschwindigkeit hält den tiefsten Punkt oben.'
        : 'Es braucht mehr Startgeschwindigkeit, um wegzukommen (~10,9+ km/s zum Mond).')];
  }
  if (crash.name === 'Moon') {
    return [false, 'Einschlag auf dem Mond',
      `Kontakt mit der Mondoberfläche am ${fmtBoth(crash.jd)}.`
      + (kind === 'flyby' || kind === 'freereturn'
        ? ' Nimm ~0,01 km/s von der Startgeschwindigkeit weg, um ihn zu verfehlen.'
        : kind === 'orbit' ? ' Etwas weniger stark oder etwas früher bremsen.' : '')];
  }
  return [false, `Verloren — Einschlag auf ${den(crash.name)}`,
    `Das Fluggerät traf ${den(crash.name)} am ${fmtBoth(crash.jd)}.`];
}

function buildStats(ship, kind) {
  const tr = ship.tracker;
  const stats = [];

  if (kind === 'leo' || kind === 'geo') {
    if (tr.peri != null) {
      const a = (tr.peri + tr.apo) / 2 + RADIUS.Earth;
      stats.push(['Perigäum', fmtKm(tr.peri)], ['Apogäum', fmtKm(tr.apo)],
        ['Umlaufzeit', nf(period(a, MU_EARTH) / 3600, 2) + ' h']);
    }
    stats.push(['Gestartet', fmtBoth(ship.jd0)]);
  } else if (TARGET_NAMES[kind]) {
    stats.push([`${TARGET_NAMES[kind]}-Nähe`, fmtKm(tr.minTarget)], ['Am', fmtBoth(tr.minTargetJd)],
      ['Flugdauer', (tr.minTargetJd - ship.jd0).toFixed(0) + ' Tage'], ['Gestartet', fmtBoth(ship.jd0)]);
  } else if (kind === 'sonne') {
    stats.push(['Perihel', nf(tr.minPeri, 3) + ' AE'], ['Am', fmtBoth(tr.minPeriJd)],
      ['Startgeschwindigkeit', ship.params.pg.toFixed(3) + ' km/s'], ['Gestartet', fmtBoth(ship.jd0)]);
  } else {
    const moonAlt = tr.minMoon - RADIUS.Moon;
    const returnStat = kind === 'freereturn'
      ? ['Erdrückkehr', ship.crash && ship.crash.name === 'Earth'
        ? 'Wiedereintritt ' + fmtBoth(ship.crash.jd)
        : fmtKm(Math.max(0, tr.minEAfter - RADIUS.Earth)) + ' Höhe']
      : ['Startgeschwindigkeit', ship.params.pg.toFixed(3) + ' km/s'];
    stats.push(['Mondnähe', fmtKm(moonAlt) + ' Höhe'], ['Am', fmtBoth(tr.minMoonJd)],
      ['Gestartet', fmtBoth(ship.jd0)], returnStat);
  }
  return stats;
}

function sandboxReport(ship) {
  const tr = ship.tracker;
  const crash = ship.crash;
  let title = 'Flug beendet';
  let text = 'Der Sandkasten-Flug ist gestoppt.';
  if (crash && crash.name === 'Earth') {
    title = 'Zurück am Boden';
    text = `Dein Fluggerät trat am ${fmtBoth(crash.jd)} in die Erdatmosphäre ein, `
      + `${(crash.jd - ship.jd0).toFixed(2)} Tage nach dem Start.`;
  } else if (crash) {
    title = `Einschlag auf ${den(crash.name)}`;
    text = `Kontakt mit ${den(crash.name)} am ${fmtBoth(crash.jd)}.`;
  }
  return {
    ok: null, title, text,
    stats: [
      ['Gestartet', fmtBoth(ship.jd0)],
      ['Startgeschwindigkeit', ship.params.pg.toFixed(3) + ' km/s'],
      ['Richtung', (ship.params.dir || 0) + '°'],
      ['Mondnähe', isFinite(tr.minMoon) ? fmtKm(tr.minMoon - RADIUS.Moon) + ' Höhe' : '—'],
    ],
  };
}

export function showResult(ship, mode) {
  const kind = ship.params.mission;
  let report;

  if (kind === 'free') {
    report = sandboxReport(ship);
  } else if (ship.crash) {
    const [ok, title, text] = crashOutcome(ship, kind);
    report = { ok, title, text, stats: buildStats(ship, kind) };
  } else if (ship.done) {
    const [title, text] = verdictText(ship, ship.done.kind);
    report = { ok: ship.done.ok, title, text, stats: buildStats(ship, kind) };
  } else {
    report = { ok: null, title: 'Flug beendet', text: '', stats: buildStats(ship, kind) };
  }

  if (report.ok === true) markCompleted(ship.params.missionId, report.stats);

  $('resultCard').classList.toggle('is-fail', report.ok === false);
  $('rcStatus').textContent = report.ok === true ? 'MISSION ERFOLGREICH'
    : report.ok === false ? 'MISSIONSERGEBNIS' : 'FLUGBERICHT';
  $('rcTitle').textContent = report.title;
  $('rcText').textContent = report.text;
  $('rcStats').innerHTML = report.stats
    .map(([label, value]) => `<div class="stat"><div class="stat-label">${label}</div><div class="stat-value">${value}</div></div>`)
    .join('');

  try {
    $('rcMath').innerHTML = mathReportHTML(ship, mode);
  } catch (err) {
    $('rcMath').innerHTML = '';
    console.error('Mathe-Modul:', err);
  }

  $('overlay').classList.add('is-visible');
  return report;
}

export function hideResult() {
  $('overlay').classList.remove('is-visible');
}
