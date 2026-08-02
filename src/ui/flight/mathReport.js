/**
 * The maths report in the result card.
 *
 * It recomputes the classical textbook formulas with the values you actually
 * flew, so the game result and the paper calculation stand side by side. Shown
 * in learn mode only.
 */

import {
  AU_KM, KMS, MU_EARTH, MU_SUN, MU_MOON, R_EARTH_KM, R0_KM, V_ESCAPE, V_CIRCULAR,
} from '../../core/constants.js';
import { bodyVel } from '../../core/ephemeris.js';
import {
  ellipseTo, helioElements, hohmann, period, synodicPeriod, hyperbolicExcess,
  eccentricAnomalyAt, circularVelocity, visViva,
} from '../../core/orbitalMath.js';
import { LEVELS, LEVELS_NOTE, GLOSSARY, OMISSIONS } from '../../data/curriculum.js';
import { nf, ng } from '../../util/format.js';

const MOON_DISTANCE_KM = 384400;
const GEO_RADIUS_KM = 42164;

function block(title, formula, numbers, note) {
  return `<div class="mb-block">
      <div class="mb-title">${title}</div>
      ${formula ? `<div class="formula">${formula}</div>` : ''}
      ${numbers ? `<div class="mb-numbers">${numbers}</div>` : ''}
      ${note ? `<div class="mb-note">${note}</div>` : ''}
    </div>`;
}

function levelBadge(level) {
  return `<div class="mb-level">
      <span class="badge badge--level">STUFE ${level} / 10</span>
      <span>${LEVELS[level - 1]}</span>
    </div>`;
}

function ladderHTML() {
  const items = LEVELS.map((t, i) => `<li><b>${i + 1}</b><span>${t}</span></li>`).join('');
  return `<details class="mb-sub"><summary>Die Schwierigkeitsskala 1–10</summary>
      <ol class="ladder">${items}</ol>
      <div class="mb-note">${LEVELS_NOTE}</div>
    </details>`;
}

function glossaryHTML() {
  const items = GLOSSARY
    .map(([k, v]) => `<div class="glossary-item"><b>${k}</b><span>${v}</span></div>`)
    .join('');
  return `<details class="mb-sub"><summary>📖 Formelzeichen erklärt</summary>${items}</details>`;
}

// --- per-mission sections --------------------------------------------------

function satelliteSections(ship, kind) {
  const tr = ship.tracker;
  const v0 = ship.params.pg;

  if (kind === 'leo') {
    const T = tr.peri != null ? period((tr.peri + tr.apo) / 2 + R_EARTH_KM) / 60 : NaN;
    return {
      level: 3,
      html: block('1 · Kreisbahngeschwindigkeit',
        'v = √(μ / r)',
        `μ<sub>Erde</sub> = 398.600 km³/s²  ·  r = 6.371 + 300 = 6.671 km<br>`
        + `v = √(398.600 / 6.671) = <b>${nf(V_CIRCULAR)} km/s</b>  ·  du bist mit ${nf(v0)} km/s gestartet`,
        'Die Bahn ist der Kompromiss zwischen Fallen und Vorbeifliegen: Setzt man die Zentripetalbeschleunigung '
        + 'v²/r gleich der Gravitation μ/r², bleibt genau diese eine Geschwindigkeit übrig.')
      + block('2 · Umlaufzeit (3. Keplersches Gesetz)',
        'T = 2π · √(a³ / μ)',
        tr.peri != null
          ? `a = (r<sub>Perigäum</sub> + r<sub>Apogäum</sub>)/2 = ${ng((tr.peri + tr.apo) / 2 + R_EARTH_KM)} km<br>`
            + `T = <b>${nf(T, 1)} Minuten</b>`
          : '—',
        'Deine Bahnhöhe legt die Umlaufzeit fest — nichts sonst. Die ISS in 400 km braucht deshalb immer ~92 Minuten.')
      + block('3 · Die beiden Grenzen',
        'v<sub>Flucht</sub> = √2 · v<sub>Kreis</sub>',
        `v<sub>Flucht</sub> = √2 · ${nf(V_CIRCULAR)} = <b>${nf(V_ESCAPE)} km/s</b>`,
        `Unterhalb von ${nf(V_CIRCULAR)} fällst du zurück, oberhalb von ${nf(V_ESCAPE)} kommst du nie wieder. `
        + 'Der gesamte Erdorbit passt in diese 3,2 km/s.'),
    };
  }

  const h = hohmann(R0_KM, GEO_RADIUS_KM);
  return {
    level: 5,
    html: block('1 · Wo liegt der GEO-Ring?',
      'r = ∛( μ·T² / 4π² )',
      'T = 23 h 56 min 4 s (Sterntag) = 86.164 s<br>r = <b>42.164 km</b> vom Erdmittelpunkt = 35.786 km Höhe',
      'Ein Satellit ist geostationär, wenn seine Umlaufzeit exakt einer Erdumdrehung entspricht. '
      + 'Diese Bedingung legt den Radius eindeutig fest.')
    + block('2 · Transferellipse (Hohmann)',
      'a = (r₁ + r₂) / 2',
      `a = (6.671 + 42.164) / 2 = <b>${ng(h.a, 1)} km</b>`,
      'Die billigste Verbindung zweier Kreisbahnen ist eine Ellipse, die beide gerade berührt.')
    + block('3 · Startgeschwindigkeit (Vis-Viva)',
      'v = √( μ · (2/r − 1/a) )',
      `v₁ = √(398.600 · (2/6.671 − 1/${ng(h.a, 1)})) = <b>${nf(h.vDepart)} km/s</b><br>`
      + `geflogen: ${nf(v0)} km/s`,
      'Die Vis-Viva-Gleichung ist der Energiesatz in Bahnform: Sie verbindet Ort und Geschwindigkeit auf jeder Keplerbahn.')
    + block('4 · Flugdauer bis zum Scheitel',
      't = ½ · T = π · √(a³ / μ)',
      `t = π · √(${ng(h.a, 1)}³ / 398.600) = ${ng(h.timeSeconds)} s = `
      + `<b>${nf(h.timeSeconds / 86400, 3)} Tage</b> = ${nf(h.timeSeconds / 3600, 2)} h<br>`
      + `dein Brennzeitpunkt: ${nf(ship.params.burnT || 0, 3)} Tage`,
      'Du fliegst genau die halbe Ellipse — deshalb die halbe Umlaufzeit.')
    + block('5 · Kreisrunden (Δv)',
      'Δv = √(μ/r₂) − √( μ·(2/r₂ − 1/a) )',
      `im Apogäum: ${nf(h.vArrive)} km/s  ·  nötig für den Ring: ${nf(h.vCirc2)} km/s<br>`
      + `Δv = <b>${nf(h.vCirc2 - h.vArrive)} km/s</b>  ·  geflogen: ${nf(Math.abs(ship.params.burnDv || 0))} km/s`,
      'Ohne dieses zweite Manöver fällst du auf der Ellipse wieder bis auf 300 km zurück. '
      + 'Genau deshalb hat jeder GEO-Satellit einen Apogäumsmotor.'),
  };
}

function lunarSections(ship, kind) {
  const tr = ship.tracker;
  const v0 = ship.params.pg;
  const E = ellipseTo(v0, MOON_DISTANCE_KM);
  const actualDays = isFinite(tr.minMoonJd) && tr.minMoonJd > 0 ? tr.minMoonJd - ship.jd0 : null;

  let html = block('1 · Die Energiegleichung',
    'ε = v²/2 − μ/r     a = − μ / (2ε)',
    `v₀ = ${nf(v0)} km/s in r₀ = 6.671 km<br>`
    + `ε = ${nf(v0 * v0 / 2 - MU_EARTH / R0_KM, 3)} km²/s²  →  `
    + (E.hyperbolic
      ? `ε ≥ 0: <b>Hyperbel</b>, v<sub>∞</sub> = ${nf(E.vInf)} km/s (du entkommst der Erde)`
      : `a = <b>${ng(E.a)} km</b>, e = ${nf(E.e, 4)}, Apogäum = <b>${ng(E.rApo)} km</b>`),
    `Die Fluchtgeschwindigkeit in 300 km Höhe beträgt ${nf(V_ESCAPE)} km/s. Der Mond steht bei 384.400 km — `
    + 'man muss ihr also sehr nahe kommen, aber sie nicht überschreiten.');

  if (!E.hyperbolic && E.timeDays != null) {
    html += block('2 · Flugzeit über die Kepler-Gleichung',
      'cos E = (1 − r/a) / e     M = E − e·sin E     t = M / n,  n = √(μ/a³)',
      `für r = 384.400 km:  E = ${nf(eccentricAnomalyAt(MOON_DISTANCE_KM, E.a, E.e), 1)}°<br>`
      + `t = <b>${nf(E.timeDays, 2)} Tage</b>`
      + (actualDays ? `  ·  tatsächlich geflogen: ${nf(actualDays, 2)} Tage` : ''),
      'Auf einer Ellipse ist die Position keine einfache Funktion der Zeit — die Kepler-Gleichung '
      + 'M = E − e·sin E ist der Umweg dorthin. Sie ist nicht nach E auflösbar und wird numerisch iteriert.');
  }

  const n = E.hyperbolic ? 2 : 3;
  html += block(`${n} · Das Startfenster`,
    'λ<sub>Mond</sub>(t) ≈ 218,32° + 13,176°/Tag · d     Fenster alle 27,32 Tage',
    'Der Mond legt pro Tag 13,2° zurück und muss beim Eintreffen genau an deinem Kreuzungspunkt stehen.',
    'Deshalb ist das Startdatum hier das eigentliche Zielfernrohr, nicht die Geschwindigkeit. Verschiebst du '
    + 'den Start um einen Tag, ist der Mond 13° weitergewandert — das sind über 88.000 km Bahnstrecke.');

  html += block(`${n + 1} · Einflusssphäre des Mondes`,
    'r<sub>SOI</sub> = a<sub>Mond</sub> · (m<sub>Mond</sub> / m<sub>Erde</sub>)<sup>2/5</sup>',
    'r<sub>SOI</sub> = 384.400 · (0,0123)<sup>0,4</sup> = <b>66.100 km</b>',
    'Innerhalb dieser Kugel rechnet man Mondgravitation, außerhalb Erdgravitation — das ist der '
    + '"Patched Conics"-Trick, mit dem Apollo geplant wurde. Das Spiel selbst braucht ihn nicht: '
    + 'es integriert alle Körper gleichzeitig.');

  if (kind === 'orbit') {
    const rp = tr.minMoon;
    html += block('5 · Einfangbedingung',
      'v<sub>rel</sub> < √( 2 μ<sub>Mond</sub> / r )',
      'μ<sub>Mond</sub> = 4.902,8 km³/s²'
      + (isFinite(rp) ? `<br>in ${ng(rp)} km Abstand: v<sub>Flucht</sub> = <b>${nf(Math.sqrt(2 * MU_MOON / rp))} km/s</b>` : '')
      + `<br>dein Bremsmanöver: ${nf(Math.abs(ship.params.burnDv || 0))} km/s`,
      'Gravitation allein fängt nie ein — ohne Bremsen ist die Bahn hinein gleich der Bahn hinaus. Das Manöver '
      + 'muss die Relativgeschwindigkeit unter die lokale Fluchtgeschwindigkeit drücken.');
  }

  if (kind === 'freereturn') {
    html += block('5 · Warum die freie Rückkehr funktioniert',
      'Δv<sub>Swing-by</sub> = 2 · v<sub>∞</sub> · sin(δ/2)',
      'Der Mond ändert deinen Geschwindigkeits<i>vektor</i>, nicht deinen Geschwindigkeits<i>betrag</i> '
      + '(relativ zum Mond).',
      'Fliegst du hinter dem Mond vorbei, dreht seine Schwerkraft die Bahn zurück zur Erde. Genau das rettete '
      + 'Apollo 13: Die Rückkehrbahn war schon vor dem Start eingebaut.');
  }

  return { level: (kind === 'orbit' || kind === 'freereturn') ? 7 : 6, html };
}

function marsSections(ship) {
  const tr = ship.tracker;
  const v0 = ship.params.pg;
  const vInf = hyperbolicExcess(v0, V_ESCAPE);
  const ev = bodyVel('Earth', ship.jd0);
  const vEarth = Math.hypot(ev.x, ev.y) * KMS;
  const elems = helioElements(ship.stateAt(ship.jd0 + 20));

  const aE = AU_KM, aM = 1.52371034 * AU_KM, at = (aE + aM) / 2;
  const tHohmann = Math.PI * Math.sqrt(at ** 3 / MU_SUN) / 86400;
  const TMars = 2 * Math.PI * Math.sqrt(aM ** 3 / MU_SUN) / 86400;
  const TEarth = 2 * Math.PI * Math.sqrt(aE ** 3 / MU_SUN) / 86400;
  const syn = synodicPeriod(TEarth, TMars);
  const phase = 180 - 360 / TMars * tHohmann;
  const flown = isFinite(tr.minTargetJd) && tr.minTargetJd > 0 ? tr.minTargetJd - ship.jd0 : null;

  let html = block('1 · Aus dem Erdtrichter heraus: v<sub>∞</sub> und C3',
    'v<sub>∞</sub> = √( v₀² − v<sub>Flucht</sub>² )     C3 = v<sub>∞</sub>²',
    `v<sub>Flucht</sub>(300 km) = ${nf(V_ESCAPE)} km/s  ·  v₀ = ${nf(v0)} km/s<br>`
    + `v<sub>∞</sub> = <b>${nf(vInf)} km/s</b>  ·  C3 = <b>${nf(vInf * vInf, 2)} km²/s²</b>`,
    'v<sub>∞</sub> ist das, was von deiner Startgeschwindigkeit übrig bleibt, wenn die Erde fertig an dir '
    + 'gezogen hat. C3 ist die Kennzahl, in der Trägerraketen ihre Leistung angeben.')
  + block('2 · Umstieg ins Sonnensystem',
    'v<sub>helio</sub> = v<sub>Erde</sub> + v<sub>∞</sub>',
    `v<sub>Erde</sub> am Starttag = ${nf(vEarth, 2)} km/s<br>`
    + `v<sub>helio</sub> ≈ <b>${nf(vEarth + vInf, 2)} km/s</b>`,
    'Der eigentliche Trick jeder Planetenmission: Die Erde schenkt dir 29,8 km/s Bahngeschwindigkeit. '
    + 'Deine Rakete muss nur die Differenz liefern.');

  if (elems) {
    html += block('3 · Deine tatsächliche Transferbahn (Vis-Viva)',
      '1/a = 2/r − v²/μ<sub>Sonne</sub>     r<sub>Aphel</sub> = a·(1+e)',
      `a = <b>${nf(elems.a / AU_KM, 3)} AE</b>  ·  e = ${nf(elems.e, 3)}<br>`
      + `Aphel = <b>${nf(elems.rApo / AU_KM, 3)} AE</b>  (Mars steht bei 1,38 – 1,67 AE)`,
      'Erreicht dein Aphel die Marsbahn nicht, ist jede weitere Rechnung egal. Erst wenn es passt, wird das '
      + 'Timing zur eigentlichen Aufgabe.');
  }

  html += block('4 · Der Referenzfall: Hohmann-Transfer',
    'a<sub>t</sub> = (a<sub>Erde</sub> + a<sub>Mars</sub>)/2 = 1,262 AE     t = π·√(a<sub>t</sub>³/μ<sub>Sonne</sub>)',
    `t<sub>Hohmann</sub> = <b>${nf(tHohmann, 1)} Tage</b> (≈ 8,5 Monate) bei minimalem Energieaufwand<br>`
    + (flown ? `du bist <b>${nf(flown, 0)} Tage</b> geflogen` : ''),
    'Der Hohmann-Transfer ist die sparsamste, aber auch langsamste Verbindung. Jede kürzere Flugzeit kostet '
    + 'überproportional viel Energie — das ist der zentrale Kompromiss der Raumfahrt.')
  + block('5 · Startfenster und Phasenwinkel',
    'θ = 180° − ω<sub>Mars</sub> · t<sub>Transfer</sub>     S = 1 / |1/T<sub>Erde</sub> − 1/T<sub>Mars</sub>|',
    `θ = 180° − (360°/${nf(TMars, 1)} d) · ${nf(tHohmann, 1)} d = <b>${nf(phase, 1)}°</b><br>`
    + `S = <b>${nf(syn, 1)} Tage</b> ≈ 25,6 Monate zwischen zwei Fenstern`,
    `Man zielt nicht auf den Mars, sondern auf den Ort, an dem er in ${nf(tHohmann, 0)} Tagen sein wird. `
    + `Der Mars muss beim Start also rund ${nf(phase, 0)}° vor der Erde stehen. Passt das nicht, hilft keine `
    + 'Rakete der Welt — man wartet 26 Monate.')
  + block('6 · Der ehrliche Rest: das Lambert-Problem',
    'gegeben r₁, r₂, Δt  →  gesucht v₁, v₂',
    'Für frei gewählte Start- und Ankunftsdaten (statt der Hohmann-Symmetrie) muss man diese Aufgabe numerisch lösen.',
    'Rechnet man sie für tausende Datumspaare durch und trägt C3 als Höhenlinien auf, entsteht der berühmte '
    + '"Porkchop-Plot" — das eigentliche Arbeitswerkzeug der Missionsplanung. Das ist Stufe 9.');

  return { level: 8, html };
}

const TARGETS = {
  venus: ['Venus', 0.723, 224.7],
  merkur: ['Merkur', 0.387, 88.0],
  jupiter: ['Jupiter', 5.203, 4333.0],
  sonne: ['Perihel', 0.30, null],
};

function planetarySections(ship, kind) {
  const tr = ship.tracker;
  const v0 = ship.params.pg;
  const inward = kind === 'venus' || kind === 'merkur' || kind === 'sonne';
  const [targetName, targetAu, targetPeriod] = TARGETS[kind];

  const vInf = hyperbolicExcess(v0, V_ESCAPE);
  const ev = bodyVel('Earth', ship.jd0);
  const vEarth = Math.hypot(ev.x, ev.y) * KMS;
  const elems = helioElements(ship.stateAt(ship.jd0 + 20));

  const at = (AU_KM + targetAu * AU_KM) / 2;
  const tHohmann = Math.PI * Math.sqrt(at ** 3 / MU_SUN) / 86400;
  const vTransferAtEarth = visViva(AU_KM, at, MU_SUN);
  const dvNeed = Math.abs(vTransferAtEarth - vEarth);

  let html = block('1 · Aus dem Erdtrichter heraus: v<sub>∞</sub> und C3',
    'v<sub>∞</sub> = √( v₀² − v<sub>Flucht</sub>² )     C3 = v<sub>∞</sub>²',
    `v<sub>Flucht</sub>(300 km) = ${nf(V_ESCAPE)} km/s  ·  v₀ = ${nf(v0)} km/s<br>`
    + `v<sub>∞</sub> = <b>${nf(vInf)} km/s</b>  ·  C3 = <b>${nf(vInf * vInf, 2)} km²/s²</b>`,
    'Erst wenn die Erde fertig an dir gezogen hat, zählt für das Sonnensystem nur noch v<sub>∞</sub>.')
  + block('2 · ' + (inward ? 'Warum du bremsen musst' : 'Warum du beschleunigen musst'),
    'Δv = | √( μ<sub>Sonne</sub>·(2/r<sub>Erde</sub> − 1/a<sub>t</sub>) ) − v<sub>Erde</sub> |',
    `a<sub>t</sub> = (1,000 + ${nf(targetAu, 3)}) / 2 = ${nf(at / AU_KM, 3)} AE<br>`
    + `v auf der Transferbahn bei 1 AE = ${nf(vTransferAtEarth, 2)} km/s<br>`
    + `v<sub>Erde</sub> = ${nf(vEarth, 2)} km/s  →  Δv = <b>${nf(dvNeed, 2)} km/s</b> `
    + (inward ? '<b>entgegen</b> der Flugrichtung' : '<b>in</b> Flugrichtung'),
    inward
      ? 'Das ist die große Überraschung der Bahnmechanik: Um zur Sonne hin zu kommen, muss man langsamer werden. '
        + 'Die Erde trägt dich mit 29,8 km/s seitwärts — dieses Tempo musst du erst loswerden, sonst fällst du nie '
        + 'nach innen. Deshalb steht die Abflugrichtung bei dieser Mission auf ~180°.'
      : 'Nach außen gilt das Umgekehrte: Du musst die Bahngeschwindigkeit erhöhen, damit dein Aphel weiter '
        + 'hinausreicht. Für den Jupiter sind das fast 9 km/s — mehr als jede Rakete direkt liefern kann. '
        + 'Echte Sonden holen sich das über Swing-by-Manöver.');

  if (elems) {
    html += block('3 · Deine tatsächliche Bahn (Vis-Viva)',
      '1/a = 2/r − v²/μ<sub>Sonne</sub>     r<sub>Perihel</sub> = a·(1−e)     r<sub>Aphel</sub> = a·(1+e)',
      `a = <b>${nf(elems.a / AU_KM, 3)} AE</b>  ·  e = ${nf(elems.e, 3)}<br>`
      + `Perihel = <b>${nf(elems.rPeri / AU_KM, 3)} AE</b>  ·  Aphel = <b>${nf(elems.rApo / AU_KM, 3)} AE</b>`
      + (kind === 'sonne' && isFinite(tr.minPeri) ? `<br>tatsächlich erreicht: <b>${nf(tr.minPeri, 3)} AE</b>` : ''),
      kind === 'sonne'
        ? 'Das Perihel ist bei dieser Mission die Zielgröße. Parker Solar Probe kommt auf 0,046 AE — dafür '
          + 'brauchte sie sieben Venus-Swing-bys.'
        : `Erreicht deine Bahn den Zielradius von ${nf(targetAu, 3)} AE nicht, ist das Timing egal. `
          + 'Erst die Reichweite, dann das Fenster.');
  }

  if (targetPeriod) {
    const syn = synodicPeriod(365.256, targetPeriod);
    html += block('4 · Startfenster',
      'θ = 180° − ω<sub>Ziel</sub> · t<sub>Transfer</sub>     S = 1 / |1/T<sub>Erde</sub> − 1/T<sub>Ziel</sub>|',
      `t<sub>Hohmann</sub> = <b>${nf(tHohmann, 1)} Tage</b><br>`
      + `Umlaufzeit ${targetName} = ${nf(targetPeriod, 1)} Tage<br>`
      + `S = <b>${nf(syn, 1)} Tage</b> zwischen zwei Fenstern`,
      inward
        ? 'Bei inneren Planeten steht das Ziel beim Start <i>hinter</i> der Erde und überholt sie — der '
          + 'Phasenwinkel ist negativ.'
        : 'Jupiter braucht 11,9 Jahre pro Umlauf, ist also fast ein stehendes Ziel. Deshalb öffnet sich das '
          + 'Fenster schon alle 399 Tage.');
  }

  if (kind === 'jupiter') {
    html += block('5 · Der Trick der echten Sonden: Swing-by',
      'v<sub>neu</sub> = v<sub>alt</sub> + 2·v<sub>Planet</sub>  (im Idealfall)',
      'Ein Vorbeiflug ändert relativ zum Planeten nur die Richtung — relativ zur Sonne aber auch den Betrag.',
      'Voyager 2 kam mit Erd-, Jupiter-, Saturn- und Uranus-Assists bis zum Neptun. Die Energie dafür stammt aus '
      + 'der Bahnbewegung der Planeten selbst: Jupiter wird bei jedem Swing-by minimal abgebremst.');
  }

  return { level: inward ? 7 : 8, html };
}

function sandboxSections(ship) {
  const v0 = ship.params.pg;
  const E = ellipseTo(v0, MOON_DISTANCE_KM);
  return {
    level: 5,
    html: block('1 · Was deine Startgeschwindigkeit bedeutet',
      'ε = v²/2 − μ/r     v<sub>Flucht</sub> = √(2μ/r)',
      `v₀ = ${nf(v0)} km/s  ·  v<sub>Kreis</sub> = ${nf(V_CIRCULAR)}  ·  v<sub>Flucht</sub> = ${nf(V_ESCAPE)} km/s<br>`
      + (E.hyperbolic
        ? `ε ≥ 0 → <b>offene Bahn</b>, v<sub>∞</sub> = ${nf(E.vInf)} km/s`
        : `ε &lt; 0 → <b>Ellipse</b> mit Apogäum ${ng(E.rApo)} km`),
      'Das Vorzeichen der Energie entscheidet über alles: negativ heißt gebunden (Ellipse), null heißt Parabel, '
      + 'positiv heißt weg für immer (Hyperbel).')
    + block('2 · Vis-Viva — die eine Gleichung für alles',
      'v² = μ · (2/r − 1/a)',
      'Sie gilt für jede Kreis-, Ellipsen- und Hyperbelbahn gleichermaßen.',
      `Aus ihr folgen Kreisbahn (a = r, also ${nf(circularVelocity(R0_KM))} km/s), Fluchtgeschwindigkeit `
      + '(a → ∞) und jeder Transfer dazwischen. Wer diese Gleichung kann, kann Bahnmechanik.')
    + block('3 · Abflugrichtung und Ablenkwinkel',
      'e = 1 + r₀·v<sub>∞</sub>²/μ     ν<sub>∞</sub> = arccos(−1/e)',
      'Auf einer Fluchtbahn zeigt deine Endrichtung <i>nicht</i> dorthin, wohin du beim Zünden geflogen bist.',
      'Die Erde dreht dich noch um ν<sub>∞</sub> − 90°. Bei einer Marsbahn sind das rund 37° — genau deshalb '
      + 'gibt es im Spiel den Regler "Abflugrichtung".'),
  };
}

// --- entry point -----------------------------------------------------------

const LUNAR = ['flyby', 'impact', 'freereturn', 'orbit'];
const PLANETARY = ['venus', 'merkur', 'jupiter', 'sonne'];

/** @returns {string} HTML, or '' in play mode. */
export function mathReportHTML(ship, mode) {
  if (!ship || mode !== 'learn') return '';
  const kind = ship.params.mission;

  let sections;
  if (kind === 'leo' || kind === 'geo') sections = satelliteSections(ship, kind);
  else if (LUNAR.includes(kind)) sections = lunarSections(ship, kind);
  else if (kind === 'mars') sections = marsSections(ship);
  else if (PLANETARY.includes(kind)) sections = planetarySections(ship, kind);
  else sections = sandboxSections(ship);

  return `<details class="mathbox" open>
      <summary>📐 Die Rechnung dahinter</summary>
      <div class="mathbox-body">
        ${levelBadge(sections.level)}
        ${sections.html}
        ${block(OMISSIONS.title, '', OMISSIONS.list, OMISSIONS.note)}
        ${glossaryHTML()}
        ${ladderHTML()}
      </div>
    </details>`;
}
