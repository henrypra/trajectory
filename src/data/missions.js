/**
 * The mission catalog.
 *
 * Missions are grouped into chapters that build on each other, and each one
 * carries a difficulty level matching the 1–10 ladder in the academy, a short
 * card summary, teaching hints, and a verified template that is known to fly.
 *
 * `kind` selects the rule in core/missionRules.js; when absent the id is used.
 * `lesson` links the mission to the academy lesson that explains its maths.
 */

export const CHAPTERS = [
  {
    id: 'orbit',
    title: 'Erdumlaufbahn',
    subtitle: 'Die ersten Stunden',
    icon: '🛰️',
    blurb: 'Der Anfang jeder Raumfahrt: schnell genug fliegen, um immer wieder an der Erde vorbeizufallen.',
  },
  {
    id: 'moon',
    title: 'Zum Mond',
    subtitle: 'Das Datum wird zum Zielfernrohr',
    icon: '🌕',
    blurb: 'Ab hier zählt nicht mehr nur die Geschwindigkeit, sondern der Startzeitpunkt. Der Mond wandert 13° pro Tag.',
  },
  {
    id: 'planets',
    title: 'Zu den Planeten',
    subtitle: 'Monate statt Tage',
    icon: '🪐',
    blurb: 'Interplanetare Flüge: Startfenster, Phasenwinkel und die Erkenntnis, dass Bremsen genauso teuer ist wie Beschleunigen.',
  },
  {
    id: 'extreme',
    title: 'An die Grenzen',
    subtitle: 'Wo die Intuition versagt',
    icon: '☀️',
    blurb: 'Die Missionen, bei denen jede Alltagslogik das falsche Ergebnis liefert.',
  },
];

export const SANDBOX_ID = 'free';

export const MISSIONS = {
  // ---------------------------------------------------------------- Kapitel 1
  leo: {
    icon: '🛰️', name: 'Satellit · LEO', chapter: 'orbit', level: 3, lesson: 'kreisbahn',
    short: 'Eine stabile niedrige Umlaufbahn — die Grundübung der Bahnmechanik.',
    goal: 'Bring einen Satelliten in eine stabile niedrige Erdumlaufbahn: tiefster Punkt über 150 km, höchster unter 2.000 km.',
    hints: [
      'Die Kreisbahngeschwindigkeit in 300 km Aussetzhöhe beträgt 7,73 km/s. Genau dieser Wert, keine Zielkorrektur.',
      'Zu schnell hebt die Gegenseite der Bahn an; zu langsam und du tauchst zurück in die Atmosphäre.',
      'Funktioniert an jedem Datum — Erdumlaufbahnen kümmert es nicht, wo die Planeten stehen. Zeit beschleunigen und zusehen.',
    ],
    tmpl: { pg: 7.726, rad: 0, burn: null, jump: null, note: 'Funktioniert an jedem Datum — einfach starten.' },
  },
  geo: {
    icon: '📡', name: 'Satellit · GEO', chapter: 'orbit', level: 5, lesson: 'hohmann',
    short: 'Zwei Manöver, 35.786 km hoch: der Ring, auf dem Satelliten stillzustehen scheinen.',
    goal: 'Bring einen Satelliten in den geostationären Ring, 35.786 km hoch, rundum innerhalb von ±2.000 km.',
    hints: [
      'Zwei Manöver: Start mit 10,16 km/s in eine Transferellipse, die den GEO-Ring gerade berührt.',
      'Der Flug bis zum Scheitel dauert 0,221 Tage (5 h 18 min). Genau dann die Kurskorrektur zünden.',
      'Oben treibst du mit 1,6 km/s, der Ring braucht aber 3,1 — +1,46 km/s zum Kreisrunden.',
    ],
    tmpl: { pg: 10.160, rad: 0, burn: { t: 0.221, dv: 1.460 }, jump: null, note: 'Funktioniert an jedem Datum — einfach starten.' },
  },

  // ---------------------------------------------------------------- Kapitel 2
  flyby: {
    icon: '🌕', name: 'Mond-Vorbeiflug', chapter: 'moon', level: 6, lesson: 'flucht',
    short: 'Knapp an der Mondoberfläche vorbei — und dabei das Startfenster treffen.',
    goal: 'Zieh in weniger als 50.000 km an der Mondoberfläche vorbei — ohne ihn zu treffen.',
    hints: [
      'Das Startdatum ist das Zielfernrohr: Der Mond muss deine Bahn rund 2 Tage nach dem Abheben kreuzen. Fenster wiederholen sich alle ~27 Tage.',
      'Geprüfte Fenster: 9. Aug. und 7. Sep. 2026. Geschwindigkeit rund 10,9 km/s.',
      'Vorlage: 09.08.2026 09:36 UTC · 10,940 km/s · +0,100 Korrektur → Passage in 4.000 km.',
    ],
    tmpl: { pg: 10.940, rad: 0.100, burn: null, jump: [2026, 8, 9, 9, 36], note: 'Zum geprüften Startfenster gesprungen.' },
  },
  impact: {
    icon: '💥', name: 'Mond-Impaktor', chapter: 'moon', level: 6, lesson: 'fenster',
    short: 'Kein Vorbeiflug: volle Kollision. Millimeterarbeit über das Startdatum.',
    goal: 'Bring deine Sonde auf Kollisionskurs und triff die Mondoberfläche.',
    hints: [
      'Ziele über das Datum, genau wie beim Vorbeiflug. Dann die Geschwindigkeit in Schritten von ±0,01 km/s verschieben, bis der Ankunftspunkt auf der Scheibe liegt.',
      'Schneller heißt früher ankommen (der Mond ist weniger weit gewandert); langsamer heißt später.',
      'Vorlage: 09.08.2026 09:36 UTC · 10,950 km/s, geradeaus → Einschlag an Tag 1,8.',
    ],
    tmpl: { pg: 10.950, rad: 0, burn: null, jump: [2026, 8, 9, 9, 36], note: 'Zum geprüften Startfenster gesprungen.' },
  },
  freereturn: {
    icon: '∞', name: 'Freie Rückkehr', chapter: 'moon', level: 7, lesson: 'swingby',
    short: 'Die Apollo-8/13-Acht: um den Mond und antriebslos zurück nach Hause.',
    goal: 'Die Apollo-8/13-Acht: hinter dem Mond herumschleifen und sich von seiner Schwerkraft nach Hause schleudern lassen. Keine Manöver nach dem Start. Komm bis auf 50.000 km an die Erde heran — Wiedereintritt zählt.',
    hints: [
      'Flieg hinter dem Mond vorbei (seiner Bewegung nachlaufend), damit seine Schwerkraft dich zurückbiegt. Vor ihm vorbei und er schleudert dich weg.',
      'Etwas sanftere Abflüge (~10,86 km/s) kommen später und höher an — das erzeugt erst die Rückkehrkurve.',
      'Vorlage: 08.08.2026 19:11 UTC · 10,860 km/s · −0,050 Korrektur → an Tag 3 um die Rückseite, Wiedereintritt an Tag 9,5.',
    ],
    tmpl: { pg: 10.860, rad: -0.050, burn: null, jump: [2026, 8, 8, 19, 11], note: 'Zum geprüften Startfenster gesprungen.' },
  },
  orbit: {
    icon: '🌙', name: 'Mond-Orbiter', chapter: 'moon', level: 7, lesson: 'einfang',
    short: 'Hinfliegen reicht nicht — ohne Bremsmanöver fliegst du wieder hinaus.',
    goal: 'Setz einen Satelliten um den Mond aus: hinfliegen, dann bei größter Annäherung bremsen, um eingefangen zu werden.',
    hints: [
      'Das Einfangmanöver muss bremsen: negative Stärke, so nah am Mond wie möglich gezündet.',
      'Flieg die Bahn einmal ohne Manöver, lies den Zeitpunkt der größten Annäherung aus dem Bericht ab und lege das Manöver genau dorthin.',
      'Vorlage: 09.08.2026 09:36 UTC · 10,905 km/s · Manöver −0,950 bei T+2,093 d → Mondorbit 1.100 × 2.500 km.',
    ],
    tmpl: { pg: 10.905, rad: 0, burn: { t: 2.093, dv: -0.950 }, jump: [2026, 8, 9, 9, 36], note: 'Zum geprüften Startfenster gesprungen.' },
  },
  artemis: {
    icon: '👨‍🚀', name: 'Artemis II', chapter: 'moon', level: 7, kind: 'freereturn', lesson: 'swingby',
    short: 'Der echte Flugplan mit echtem Startdatum — inklusive Abflugrichtung.',
    goal: 'Flieg die echte Artemis II: Start am 01-04-2026 um 22:35 UTC (18:35 EDT), auf freier Rückkehrbahn um die Mondrückseite und die Crew heil nach Hause — keine Manöver nach dem Start.',
    hints: [
      'Die echte Artemis II hob am 01-04-2026 um 18:35 EDT von Rampe 39B ab. Diese App läuft auf UTC, also ist das 22:35 UTC — vier Stunden später auf der Uhr.',
      'Realistisch sind ~10,86 km/s. Die Fluchtgeschwindigkeit in 300 km beträgt 10,93 — das letzte Zehntel km/s macht also fast die ganze Arbeit.',
      'An diesem Datum brauchst du zusätzlich die Abflugrichtung: etwa 130° (unter Erweitert). Echte Missionen zielen über den Zündpunkt in der Parkbahn, nicht nur über den Kalender.',
    ],
    tmpl: { pg: 10.860, rad: 0, dir: 130, burn: null, jump: [2026, 4, 1, 22, 35], note: 'Angehalten im echten Artemis-II-Startmoment (01-04-2026 22:35 UTC).' },
  },

  // ---------------------------------------------------------------- Kapitel 3
  mars: {
    icon: '🔴', name: 'Mars-Vorbeiflug', chapter: 'planets', level: 8, lesson: 'phasenwinkel',
    short: 'Sieben Monate Flug — und das Fenster öffnet sich nur alle 26 Monate.',
    goal: 'Durchquere den interplanetaren Raum und komm dem Mars auf 1.000.000 km nahe. Ein ~7-monatiger Flug — dreh die Zeit auf.',
    hints: [
      'Mars-Fenster öffnen sich alle ~26 Monate. Ende 2026 ist eines davon.',
      'Du brauchst ~12 km/s und eine positive Zielkorrektur (+0,3 bis +0,5), um auf die Marsbahn zu schwenken.',
      'Vorlage: 14.10.2026 00:00 UTC · 12,040 km/s · +0,450 Korrektur → Ankunft 45.000 km vom Mars am 08.05.2027.',
    ],
    tmpl: { pg: 12.040, rad: 0.450, burn: null, jump: [2026, 10, 14, 0, 0], note: 'Zum geprüften Startfenster gesprungen.' },
  },
  venus: {
    icon: '🟡', name: 'Venus-Vorbeiflug', chapter: 'planets', level: 7, kind: 'venus', lesson: 'nachinnen',
    short: 'Nach innen fliegen heißt bremsen. Die erste echte Überraschung.',
    goal: 'Flieg nach innen statt nach außen: Komm der Venus auf 1.000.000 km nahe. Dafür musst du <b>bremsen</b>, nicht beschleunigen.',
    hints: [
      'Zur Sonne hin kommt man, indem man langsamer wird. Stell die Abflugrichtung auf ~180° — dann zieht dein Manöver gegen die Erdbahnbewegung.',
      'Die Venus umrundet die Sonne in 225 Tagen, die Erde in 365. Das Startfenster wiederholt sich alle 584 Tage.',
      'Vorlage: 10-06-2026 12:00 UTC · 11,900 km/s · −0,400 Korrektur · Richtung 182° → 117.000 km Vorbeiflug am 31-10-2026.',
    ],
    tmpl: { pg: 11.900, rad: -0.400, dir: 182, burn: null, jump: [2026, 6, 10, 12, 0], note: 'Zum geprüften Startfenster gesprungen.' },
  },
  merkur: {
    icon: '⚪', name: 'Merkur-Vorbeiflug', chapter: 'planets', level: 7, kind: 'merkur', lesson: 'nachinnen',
    short: 'Der nächste Planet ist der teuerste: 7,5 km/s müssen weg.',
    goal: 'Der schwerste Planet im inneren System: Komm dem Merkur auf 3.000.000 km nahe. Man braucht mehr Energie als für den Mars — obwohl er viel näher ist.',
    hints: [
      'Warum ist der Merkur so schwer erreichbar? Weil man rund 7,5 km/s Bahngeschwindigkeit <b>abbauen</b> muss. Bremsen kostet genauso viel wie beschleunigen.',
      'Richtung 180°, also voll retrograd. Und deutlich mehr als 14 km/s.',
      'Vorlage: 03-04-2026 00:00 UTC · 14,300 km/s · −0,100 Korrektur · Richtung 178° → 1,5 Mio km am 27-07-2026.',
    ],
    tmpl: { pg: 14.300, rad: -0.100, dir: 178, burn: null, jump: [2026, 4, 3, 0, 0], note: 'Zum geprüften Startfenster gesprungen.' },
  },
  jupiter: {
    icon: '🟠', name: 'Jupiter-Vorbeiflug', chapter: 'planets', level: 8, kind: 'jupiter', lesson: 'nachaussen',
    short: 'Über ein Jahr Flugzeit und fast der gesamte Regelbereich der Rakete.',
    goal: 'Raus ins äußere Sonnensystem: Komm dem Jupiter auf 50.000.000 km nahe. Ein Flug von über einem Jahr — dreh die Zeit weit auf.',
    hints: [
      'Jupiter steht 5,2 AE von der Sonne entfernt. Der Hohmann-Transfer dorthin dauert 2,7 Jahre; mit mehr Energie geht es schneller.',
      'Du brauchst über 16 km/s — fast die gesamte Bandbreite des Reglers. Echte Sonden wie Voyager nutzten stattdessen Swing-by-Manöver.',
      'Vorlage: 24-10-2026 00:00 UTC · 16,300 km/s · +0,500 Korrektur · Richtung 3° → 25 Mio km am 20-01-2028.',
    ],
    tmpl: { pg: 16.300, rad: 0.500, dir: 3, burn: null, jump: [2026, 10, 24, 0, 0], note: 'Zum geprüften Startfenster gesprungen. Nutze 30 T/s oder 1 Jahr/s.' },
  },

  // ---------------------------------------------------------------- Kapitel 4
  sonne: {
    icon: '☀️', name: 'Sonnensonde', chapter: 'extreme', level: 7, kind: 'sonne', lesson: 'nachinnen',
    short: 'In die Sonne zu fallen ist teurer, als das Sonnensystem zu verlassen.',
    goal: 'Wie Parker Solar Probe: Bring dein Perihel (den sonnennächsten Punkt) unter 0,35 AE — das ist innerhalb der Merkurbahn.',
    hints: [
      'Der überraschendste Fakt der Raumfahrt: In die Sonne zu fallen ist schwerer als das Sonnensystem zu verlassen. Die Erde trägt dich mit 29,8 km/s seitwärts.',
      'Richtung 180° und maximale Geschwindigkeit. Alles, was du an Bahngeschwindigkeit abbaust, lässt dich tiefer fallen.',
      'Vorlage: 16,300 km/s · Richtung 180° → Perihel 0,226 AE. Funktioniert an jedem Datum.',
    ],
    tmpl: { pg: 16.300, rad: 0, dir: 180, burn: null, jump: null, note: 'Funktioniert an jedem Datum — einfach starten.' },
  },

  // ----------------------------------------------------------------- Sandkasten
  free: {
    icon: '🎮', name: 'Freier Flug', chapter: 'sandbox', level: 5, kind: 'free', lesson: 'visviva',
    short: 'Kein Ziel, keine Wertung. Alle Regler, alle Daten, freie Bahn.',
    goal: 'Sandkasten — kein Ziel, nichts zu bestehen oder zu verfehlen. Wähle Datum, Geschwindigkeit und Richtung frei und schau, wo du landest. Nur ein Einschlag beendet den Flug.',
    hints: [
      'Nützliche Werte ab 300 km: 7,73 umkreist die Erde · 10,16 erreicht den GEO-Ring · 10,93 ist die Fluchtgeschwindigkeit · ~10,9 erreicht den Mond · ~12 zielt auf den Mars.',
      'Die Abflugrichtung (Erweitert) dreht die gesamte Bahn. Fahr sie durch und beobachte, wie sich die Form ändert — genau so zielen echte Missionsplaner.',
      'Die Kurskorrektur ist dein Lenkrad: positiv hebt die Bahn, negativ bremst. Zünde sie nahe am Mond und du wirst eingefangen.',
    ],
    tmpl: { pg: 10.900, rad: 0, dir: 0, burn: null, jump: null, note: 'Translunare Geschwindigkeit geladen. Ändere frei, was du willst, und starte.' },
  },
};

/** Campaign order — also the recommended learning order. */
export const MISSION_ORDER = [
  'leo', 'geo',
  'flyby', 'impact', 'freereturn', 'orbit', 'artemis',
  'mars', 'venus', 'merkur', 'jupiter',
  'sonne',
];

export function missionsInChapter(chapterId) {
  return MISSION_ORDER.filter((id) => MISSIONS[id].chapter === chapterId);
}

/** The rule kind a mission is judged by. */
export function missionKind(id) {
  return MISSIONS[id].kind || id;
}

export function difficultyLabel(level) {
  if (level <= 3) return 'Einstieg';
  if (level <= 5) return 'Aufbau';
  if (level <= 7) return 'Fortgeschritten';
  return 'Missionsplanung';
}
