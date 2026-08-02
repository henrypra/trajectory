/**
 * The academy course.
 *
 * Each lesson is a short, self-contained explanation of one idea: what the
 * formula says, why it is true, and which mission you fly to see it happen.
 * The maths is the same maths the flight report prints afterwards — here it
 * stands on its own, before you ever touch a slider.
 */

export const TRACKS = [
  { id: 'basics', title: 'Grundlagen', icon: '📐', blurb: 'Die drei Gleichungen, aus denen alles Weitere folgt.' },
  { id: 'earth', title: 'Erdumlaufbahn', icon: '🛰️', blurb: 'Kreisen, wechseln, kreisrunden.' },
  { id: 'moon', title: 'Zum Mond', icon: '🌕', blurb: 'Wenn das Startdatum wichtiger wird als die Rakete.' },
  { id: 'inter', title: 'Interplanetar', icon: '🪐', blurb: 'Phasenwinkel, Startfenster und die Ökonomie des Bremsens.' },
];

export const LESSONS = [
  {
    id: 'kreisbahn', track: 'basics', level: 2, icon: '🔵',
    title: 'Die Kreisbahngeschwindigkeit',
    lead: 'Eine Umlaufbahn ist kein Schweben. Sie ist ein Fallen, das den Boden immer knapp verfehlt.',
    sections: [
      {
        title: 'Die Bedingung',
        formula: 'v = √( μ / r )',
        body: 'Setzt man die Zentripetalbeschleunigung v²/r gleich der Gravitationsbeschleunigung μ/r², '
          + 'bleibt genau eine Geschwindigkeit übrig. Schneller und du steigst, langsamer und du fällst zurück.',
      },
      {
        title: 'In Zahlen',
        formula: 'v = √(398.600 / 6.671) = 7,73 km/s',
        body: 'In 300 km Höhe sind das 7,73 km/s — knapp 28.000 km/h. Entscheidend ist: r ist der Abstand vom '
          + '<i>Erdmittelpunkt</i>, nicht die Höhe über dem Boden.',
      },
      {
        title: 'Die Umlaufzeit folgt daraus',
        formula: 'T = 2π · √( a³ / μ )',
        body: 'Das 3. Keplersche Gesetz: Die Bahnhöhe legt die Umlaufzeit fest, sonst nichts. '
          + 'Deshalb braucht die ISS in 400 km immer ihre ~92 Minuten — unabhängig von ihrer Masse.',
      },
    ],
    practice: 'leo',
    missions: ['leo'],
  },
  {
    id: 'flucht', track: 'basics', level: 3, icon: '🚪',
    title: 'Energie und Fluchtgeschwindigkeit',
    lead: 'Ein einziges Vorzeichen entscheidet, ob du wiederkommst.',
    sections: [
      {
        title: 'Spezifische Bahnenergie',
        formula: 'ε = v²/2 − μ/r        a = − μ / (2ε)',
        body: 'Ist ε negativ, bist du gebunden: die Bahn ist eine Ellipse und du kommst zurück. '
          + 'Ist ε null, ist es eine Parabel. Ist ε positiv, eine Hyperbel — du kommst nie wieder.',
      },
      {
        title: 'Die Schwelle',
        formula: 'v<sub>Flucht</sub> = √( 2μ / r ) = √2 · v<sub>Kreis</sub>',
        body: 'In 300 km Höhe sind das 10,93 km/s. Der gesamte Erdorbit — von der niedrigsten Bahn bis zum '
          + 'Rand der Erdanziehung — passt in die 3,2 km/s zwischen 7,73 und 10,93.',
      },
      {
        title: 'Warum der Mond knapp darunter liegt',
        formula: 'r<sub>Mond</sub> = 384.400 km',
        body: 'Der Mond steht weit draußen, aber noch innerhalb der Erdanziehung. Man muss der '
          + 'Fluchtgeschwindigkeit also sehr nahe kommen, darf sie aber nicht überschreiten. '
          + 'Apollo flog mit ~10,85 km/s — bewusst gebunden.',
      },
    ],
    practice: 'flyby',
    missions: ['flyby', 'freereturn'],
  },
  {
    id: 'visviva', track: 'basics', level: 5, icon: '⚖️',
    title: 'Vis-Viva — die eine Gleichung für alles',
    lead: 'Wer diese Gleichung beherrscht, beherrscht Bahnmechanik.',
    sections: [
      {
        title: 'Die Gleichung',
        formula: 'v² = μ · ( 2/r − 1/a )',
        body: 'Sie verbindet Ort und Geschwindigkeit auf jeder Keplerbahn — Kreis, Ellipse und Hyperbel '
          + 'gleichermaßen. Sie ist nichts anderes als der Energiesatz in Bahnform.',
      },
      {
        title: 'Alle Sonderfälle stecken darin',
        formula: 'a = r → v = √(μ/r)        a → ∞ → v = √(2μ/r)',
        body: 'Setzt man a = r, fällt die Kreisbahngeschwindigkeit heraus. Lässt man a gegen unendlich gehen, '
          + 'die Fluchtgeschwindigkeit. Alles dazwischen ist ein Transfer.',
      },
    ],
    practice: 'geo',
    missions: ['free'],
  },
  {
    id: 'hohmann', track: 'earth', level: 4, icon: '🥚',
    title: 'Der Hohmann-Transfer',
    lead: 'Die billigste Verbindung zweier Kreisbahnen ist eine Ellipse, die beide gerade berührt.',
    sections: [
      {
        title: 'Die Transferellipse',
        formula: 'a<sub>t</sub> = (r₁ + r₂) / 2',
        body: 'Ein Manöver hebt das Apogäum auf die Zielhöhe, ein zweites macht die Bahn dort wieder rund. '
          + 'Ohne das zweite fällst du auf der Ellipse wieder auf die Starthöhe zurück.',
      },
      {
        title: 'Der Weg zum GEO-Ring',
        formula: 'r<sub>GEO</sub> = ∛( μ·T² / 4π² ) = 42.164 km',
        body: 'Geostationär heißt: Umlaufzeit gleich einer Erdumdrehung (23 h 56 min 4 s). Diese Bedingung '
          + 'legt den Radius eindeutig fest — 35.786 km über dem Boden.',
      },
      {
        title: 'Das zweite Manöver',
        formula: 'Δv = √(μ/r₂) − √( μ·(2/r₂ − 1/a) )',
        body: 'Oben am Scheitel treibst du mit 1,6 km/s, der Ring verlangt 3,1 km/s. Die fehlenden 1,46 km/s '
          + 'liefert der Apogäumsmotor — den jeder echte GEO-Satellit an Bord hat.',
      },
    ],
    practice: 'geo2',
    missions: ['geo'],
  },
  {
    id: 'fenster', track: 'moon', level: 6, icon: '🎯',
    title: 'Das Startfenster',
    lead: 'Man zielt nicht auf den Mond. Man zielt auf den Ort, an dem er in zwei Tagen sein wird.',
    sections: [
      {
        title: 'Der Mond wandert',
        formula: 'λ(t) ≈ 218,32° + 13,176°/Tag · d',
        body: 'Pro Tag legt der Mond 13,2° seiner Bahn zurück — über 88.000 km. Verschiebst du den Start um '
          + 'einen einzigen Tag, ist er längst woanders, wenn du ankommst.',
      },
      {
        title: 'Deshalb wiederholt sich alles',
        formula: 'T<sub>siderisch</sub> = 27,32 Tage',
        body: 'Fenster für denselben Bahntyp kehren im Rhythmus des Mondumlaufs wieder. Das Startdatum ist '
          + 'hier das eigentliche Zielfernrohr, nicht die Geschwindigkeit.',
      },
      {
        title: 'Einflusssphäre',
        formula: 'r<sub>SOI</sub> = a · (m<sub>Mond</sub>/m<sub>Erde</sub>)<sup>2/5</sup> = 66.100 km',
        body: 'Innerhalb dieser Kugel rechnet man mit Mondgravitation, außerhalb mit Erdgravitation — der '
          + '"Patched Conics"-Trick, mit dem Apollo geplant wurde. Dieses Spiel braucht ihn nicht: es '
          + 'integriert alle Körper gleichzeitig.',
      },
    ],
    practice: 'impact',
    missions: ['impact', 'flyby'],
  },
  {
    id: 'einfang', track: 'moon', level: 7, icon: '🪝',
    title: 'Einfang: warum Ankommen nicht reicht',
    lead: 'Gravitation allein fängt nie ein. Ohne Bremsen ist die Bahn hinein gleich der Bahn hinaus.',
    sections: [
      {
        title: 'Die Bedingung',
        formula: 'v<sub>rel</sub> < √( 2 μ<sub>Mond</sub> / r )',
        body: 'Nur wenn deine Geschwindigkeit relativ zum Mond unter dessen lokaler Fluchtgeschwindigkeit '
          + 'liegt, bleibst du. In 3.000 km Abstand sind das 1,44 km/s.',
      },
      {
        title: 'Wo gebremst wird',
        formula: 'Δv am Perilun',
        body: 'Das Manöver wirkt am stärksten bei größter Annäherung — dort ist die Geschwindigkeit am '
          + 'höchsten und jede Bremsung senkt die Bahnenergie am meisten (Oberth-Effekt).',
      },
    ],
    practice: 'orbit',
    missions: ['orbit'],
  },
  {
    id: 'swingby', track: 'moon', level: 7, icon: '∞',
    title: 'Swing-by und die freie Rückkehr',
    lead: 'Der Mond ändert deinen Geschwindigkeitsvektor, nicht deinen Geschwindigkeitsbetrag.',
    sections: [
      {
        title: 'Die Ablenkung',
        formula: 'Δv<sub>Swing-by</sub> = 2 · v<sub>∞</sub> · sin(δ/2)',
        body: 'Relativ zum Mond kommst du genauso schnell heraus, wie du hineingeflogen bist — nur in eine '
          + 'andere Richtung. Relativ zur Erde ändert das alles.',
      },
      {
        title: 'Hinter dem Mond, nicht davor',
        formula: '',
        body: 'Fliegst du seiner Bewegung nachlaufend vorbei, biegt seine Schwerkraft die Bahn zurück zur '
          + 'Erde. Vor ihm vorbei und er schleudert dich weg.',
      },
      {
        title: 'Warum das Apollo 13 rettete',
        formula: '',
        body: 'Die Rückkehrbahn war schon vor dem Start eingebaut. Nach der Explosion musste die Crew nicht '
          + 'zurückfliegen — sie musste nur nichts tun.',
      },
    ],
    practice: 'freereturn',
    missions: ['freereturn', 'artemis'],
  },
  {
    id: 'phasenwinkel', track: 'inter', level: 8, icon: '📐',
    title: 'Phasenwinkel und synodische Periode',
    lead: 'Passt der Winkel nicht, hilft keine Rakete der Welt. Man wartet 26 Monate.',
    sections: [
      {
        title: 'Wo das Ziel beim Start stehen muss',
        formula: 'θ = 180° − ω<sub>Ziel</sub> · t<sub>Transfer</sub>',
        body: 'Der Transfer zum Mars dauert 259 Tage. In dieser Zeit wandert der Mars 136° weiter — er muss '
          + 'beim Start also 44° vor der Erde stehen.',
      },
      {
        title: 'Wie oft sich das wiederholt',
        formula: 'S = 1 / |1/T<sub>Erde</sub> − 1/T<sub>Ziel</sub>|',
        body: 'Für den Mars sind das 780 Tage, also rund 26 Monate. Für die Venus 584 Tage. Für den Jupiter '
          + 'nur 399 — er ist so langsam, dass er fast stillsteht.',
      },
      {
        title: 'Was Profis stattdessen rechnen',
        formula: 'gegeben r₁, r₂, Δt → gesucht v₁, v₂',
        body: 'Für frei gewählte Start- und Ankunftsdaten löst man das Lambert-Problem numerisch. Trägt man '
          + 'C3 für tausende Datumspaare als Höhenlinien auf, entsteht der berühmte Porkchop-Plot.',
      },
    ],
    practice: 'mars2',
    missions: ['mars'],
  },
  {
    id: 'nachinnen', track: 'inter', level: 7, icon: '🔻',
    title: 'Nach innen heißt bremsen',
    lead: 'Die große Überraschung der Bahnmechanik: Um zur Sonne zu kommen, muss man langsamer werden.',
    sections: [
      {
        title: 'Die Erde trägt dich',
        formula: 'v<sub>Erde</sub> = 29,78 km/s',
        body: 'Diese seitliche Geschwindigkeit bekommst du geschenkt — und wirst sie nur schwer wieder los. '
          + 'Solange sie da ist, fällst du nicht nach innen, sondern kreist.',
      },
      {
        title: 'Was ein Abstieg kostet',
        formula: 'Δv = v<sub>Erde</sub> − √( μ<sub>S</sub>·(2/r<sub>E</sub> − 1/a<sub>t</sub>) )',
        body: 'Zur Venus: 2,5 km/s abbauen. Zum Merkur: 7,5 km/s. Zu einem Perihel von 0,3 AE: 9,5 km/s — '
          + 'mehr, als ein Hohmann-Transfer zum Jupiter kostet.',
      },
      {
        title: 'Deshalb Richtung 180°',
        formula: '',
        body: 'Bei diesen Missionen steht die Abflugrichtung auf ~180°, damit dein Manöver <i>gegen</i> die '
          + 'Erdbahnbewegung zieht. Parker Solar Probe brauchte dafür sieben Venus-Swing-bys.',
      },
    ],
    practice: 'merkur',
    missions: ['venus', 'merkur', 'sonne'],
  },
  {
    id: 'nachaussen', track: 'inter', level: 8, icon: '🔺',
    title: 'Nach außen: v∞, C3 und Swing-bys',
    lead: 'Was von deiner Startgeschwindigkeit übrig bleibt, wenn die Erde fertig an dir gezogen hat.',
    sections: [
      {
        title: 'Hyperbolische Exzessgeschwindigkeit',
        formula: 'v<sub>∞</sub> = √( v₀² − v<sub>Flucht</sub>² )        C3 = v<sub>∞</sub>²',
        body: 'Für das Sonnensystem zählt nur v∞. C3 ist die Kennzahl, in der Trägerraketen ihre Leistung '
          + 'angeben — und sie fällt steil, je schwerer die Nutzlast ist.',
      },
      {
        title: 'Der Umstieg',
        formula: 'v<sub>helio</sub> = v<sub>Erde</sub> + v<sub>∞</sub>',
        body: 'Der eigentliche Trick jeder Planetenmission: Die Erde schenkt dir 29,8 km/s. Deine Rakete '
          + 'muss nur die Differenz liefern.',
      },
      {
        title: 'Wenn das nicht reicht',
        formula: 'v<sub>neu</sub> = v<sub>alt</sub> + 2·v<sub>Planet</sub>  (Idealfall)',
        body: 'Ein Hohmann-Transfer zum Jupiter kostet 8,8 km/s — mehr, als eine Rakete direkt liefert. '
          + 'Voyager 2 holte sich den Rest bei Erde, Jupiter, Saturn und Uranus. Die Energie stammt aus der '
          + 'Bahnbewegung der Planeten selbst: Jupiter wird bei jedem Swing-by minimal abgebremst.',
      },
    ],
    practice: 'jupiter',
    missions: ['jupiter'],
  },
];

export function lessonById(id) {
  return LESSONS.find((l) => l.id === id) || null;
}

export function lessonsInTrack(trackId) {
  return LESSONS.filter((l) => l.track === trackId);
}
