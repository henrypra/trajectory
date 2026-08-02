/**
 * "Rechne selbst" exercises: the player computes the decisive number before
 * flying. Each has a formula, the givens, a tolerance and a worked solution.
 */

export const PRACTICE = {
  leo: {
    question: 'Wie schnell muss dein Satellit in 300 km Höhe fliegen, damit die Bahn kreisförmig wird?',
    formula: 'v = √( μ / r )',
    given: 'μ<sub>Erde</sub> = 398.600 km³/s²<br>r = 6.371 km (Erdradius) + 300 km',
    answer: 7.7299, unit: 'km/s', tolerance: 0.05,
    solution: 'r = 6.671 km  →  v = √(398.600 / 6.671) = √59.751 = 7,73 km/s',
  },
  geo: {
    question: 'Mit welcher Geschwindigkeit musst du starten, um eine Transferellipse bis zum GEO-Ring (42.164 km) zu erreichen?',
    formula: 'v = √( μ · (2/r₁ − 1/a) )   mit  a = (r₁ + r₂)/2',
    given: 'r₁ = 6.671 km · r₂ = 42.164 km · μ = 398.600 km³/s²',
    answer: 10.1577, unit: 'km/s', tolerance: 0.06,
    solution: 'a = (6.671 + 42.164)/2 = 24.417,5 km<br>v = √(398.600 · (2/6.671 − 1/24.417,5)) = 10,158 km/s',
  },
  geo2: {
    question: 'Wie lange fliegst du von der Zündung bis zum Scheitel der Transferellipse?',
    formula: 't = ½ · T = π · √( a³ / μ )',
    given: 'a = 24.417,5 km · μ = 398.600 km³/s²',
    answer: 0.2197, unit: 'Tage', tolerance: 0.01,
    solution: 't = π · √(24.417,5³ / 398.600) = 18.986 s = 5 h 16 min = 0,220 Tage',
  },
  flyby: {
    question: 'Wie hoch ist die Fluchtgeschwindigkeit in 300 km Höhe? (Knapp darunter musst du bleiben, um beim Mond zu landen statt davonzufliegen.)',
    formula: 'v<sub>Flucht</sub> = √( 2μ / r )',
    given: 'μ = 398.600 km³/s² · r = 6.671 km',
    answer: 10.9317, unit: 'km/s', tolerance: 0.06,
    solution: 'v = √(2 · 398.600 / 6.671) = √119.502 = 10,932 km/s<br>Das ist genau √2 mal die Kreisbahngeschwindigkeit.',
  },
  impact: {
    question: 'Wie viele Grad wandert der Mond pro Tag auf seiner Bahn? (Deshalb ist das Startdatum dein Zielfernrohr.)',
    formula: 'ω = 360° / T',
    given: 'Siderische Umlaufzeit des Mondes T = 27,32 Tage',
    answer: 13.18, unit: '°/Tag', tolerance: 0.3,
    solution: 'ω = 360° / 27,32 = 13,18° pro Tag — das sind über 88.000 km Bahnstrecke täglich.',
  },
  orbit: {
    question: 'Wie schnell dürftest du in 3.000 km Abstand vom Mond höchstens sein, um eingefangen zu werden?',
    formula: 'v<sub>Flucht</sub> = √( 2μ<sub>Mond</sub> / r )',
    given: 'μ<sub>Mond</sub> = 4.902,8 km³/s² · r = 1.737 + 3.000 = 4.737 km',
    answer: 1.4384, unit: 'km/s', tolerance: 0.06,
    solution: 'v = √(2 · 4.902,8 / 4.737) = √2,070 = 1,438 km/s<br>Bist du schneller, fliegst du wieder hinaus — egal wie nah du warst.',
  },
  freereturn: {
    question: 'Wie hoch ist die Fluchtgeschwindigkeit in 300 km Höhe? Eine freie Rückkehr fliegt knapp darunter.',
    formula: 'v<sub>Flucht</sub> = √( 2μ / r )',
    given: 'μ = 398.600 km³/s² · r = 6.671 km',
    answer: 10.9317, unit: 'km/s', tolerance: 0.06,
    solution: 'v = √(2 · 398.600 / 6.671) = 10,932 km/s. Apollo flog mit ~10,85 — also bewusst gebunden.',
  },
  mars: {
    question: 'Wie lange dauert ein energieoptimaler Hohmann-Transfer zum Mars?',
    formula: 't = π · √( a<sub>t</sub>³ / μ<sub>Sonne</sub> )   mit  a<sub>t</sub> = (a<sub>E</sub> + a<sub>M</sub>)/2',
    given: 'a<sub>Erde</sub> = 1,000 AE · a<sub>Mars</sub> = 1,524 AE<br>μ<sub>Sonne</sub> = 1,327·10¹¹ km³/s² · 1 AE = 149,6 Mio km',
    answer: 258.9, unit: 'Tage', tolerance: 6,
    solution: 'a<sub>t</sub> = 1,262 AE = 188,7 Mio km<br>t = π · √(188,7·10⁶³ / 1,327·10¹¹) = 22,4 Mio s = 258,9 Tage',
  },
  mars2: {
    question: 'Um wie viel Grad muss der Mars beim Start vor der Erde stehen?',
    formula: 'θ = 180° − ω<sub>Mars</sub> · t<sub>Transfer</sub>',
    given: 'Umlaufzeit Mars = 687,0 Tage · Transferzeit = 258,9 Tage',
    answer: 44.3, unit: '°', tolerance: 2,
    solution: 'ω<sub>Mars</sub> = 360°/687,0 = 0,524°/Tag<br>θ = 180° − 0,524 · 258,9 = 180° − 135,7° = 44,3°',
  },
  venus: {
    question: 'Wie viel Bahngeschwindigkeit musst du abbauen, um die Venusbahn (0,723 AE) zu erreichen?',
    formula: 'Δv = v<sub>Erde</sub> − √( μ<sub>S</sub> · (2/r<sub>E</sub> − 1/a<sub>t</sub>) )',
    given: 'v<sub>Erde</sub> = 29,78 km/s · a<sub>t</sub> = (1 + 0,723)/2 = 0,862 AE',
    answer: 2.5, unit: 'km/s', tolerance: 0.35,
    solution: 'v am Aphel der Transferellipse = 27,29 km/s<br>Δv = 29,78 − 27,29 = 2,49 km/s — und zwar <i>gegen</i> die Flugrichtung.',
  },
  merkur: {
    question: 'Wie viel Bahngeschwindigkeit musst du abbauen, um die Merkurbahn (0,387 AE) zu erreichen?',
    formula: 'Δv = v<sub>Erde</sub> − √( μ<sub>S</sub> · (2/r<sub>E</sub> − 1/a<sub>t</sub>) )',
    given: 'v<sub>Erde</sub> = 29,78 km/s · a<sub>t</sub> = (1 + 0,387)/2 = 0,694 AE',
    answer: 7.5, unit: 'km/s', tolerance: 0.6,
    solution: 'v am Aphel = 22,25 km/s → Δv = 7,53 km/s<br>Zum Vergleich: Für den Mars braucht man nur 2,94 km/s. Der nähere Planet ist der teurere.',
  },
  jupiter: {
    question: 'Wie viel zusätzliche Bahngeschwindigkeit braucht ein Hohmann-Transfer zum Jupiter (5,203 AE)?',
    formula: 'Δv = √( μ<sub>S</sub> · (2/r<sub>E</sub> − 1/a<sub>t</sub>) ) − v<sub>Erde</sub>',
    given: 'v<sub>Erde</sub> = 29,78 km/s · a<sub>t</sub> = (1 + 5,203)/2 = 3,101 AE',
    answer: 8.79, unit: 'km/s', tolerance: 0.6,
    solution: 'v am Perihel der Transferellipse = 38,58 km/s<br>Δv = 38,58 − 29,78 = 8,79 km/s — deshalb nutzen echte Sonden Swing-bys.',
  },
  sonne: {
    question: 'Wie viel Bahngeschwindigkeit musst du abbauen, damit dein Perihel auf 0,3 AE fällt?',
    formula: 'Δv = v<sub>Erde</sub> − √( μ<sub>S</sub> · (2/r<sub>E</sub> − 1/a<sub>t</sub>) )',
    given: 'v<sub>Erde</sub> = 29,78 km/s · a<sub>t</sub> = (1 + 0,3)/2 = 0,65 AE',
    answer: 9.54, unit: 'km/s', tolerance: 0.7,
    solution: 'v am Aphel = 20,24 km/s → Δv = 9,54 km/s<br>Mehr als für den Jupiter! Zur Sonne zu fallen ist teurer, als das Sonnensystem zu verlassen.',
  },
};

/** Which exercise a mission asks before launch. */
const BY_MISSION = {
  leo: 'leo', geo: 'geo', flyby: 'flyby', impact: 'impact', orbit: 'orbit',
  freereturn: 'freereturn', artemis: 'freereturn', mars: 'mars', venus: 'venus',
  merkur: 'merkur', jupiter: 'jupiter', sonne: 'sonne',
};

export function practiceForMission(missionId) {
  const id = BY_MISSION[missionId];
  return id ? { id, ...PRACTICE[id] } : null;
}
