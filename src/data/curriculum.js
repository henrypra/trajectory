/** The difficulty ladder and the symbol glossary — the academy's reference shelf. */

export const LEVELS = [
  'v = s/t — reine Weg-Zeit-Rechnung',
  'Kreisbahngeschwindigkeit v = 2πr/T',
  'Fluchtgeschwindigkeit und 3. Keplersches Gesetz',
  'Hohmann-Transfer: große Halbachse und Flugdauer',
  'Vis-Viva-Gleichung und Δv-Budget',
  'Phasenwinkel und Startfenster (synodische Periode)',
  'Patched Conics mit hyperbolischer Exzessgeschwindigkeit v∞',
  'Energiereiche Transferbahnen mit frei gewählter Flugzeit',
  'Lambert-Problem numerisch lösen, Porkchop-Plot',
  'Echte Ephemeriden, N-Körper-Störungen, Bahnebenenwechsel',
];

export const LEVELS_NOTE =
  'Stufe 1–5 ist Schul- und Grundstudiumsniveau. Ab Stufe 6 beginnt echte Missionsplanung: '
  + 'Ab da hängt das Ergebnis nicht mehr nur von der Rakete ab, sondern davon, <i>wann</i> man startet. '
  + 'Dieses Spiel rechnet intern auf Stufe 10 (Runge-Kutta-Integration im N-Körper-Feld) — die Formeln '
  + 'in den Lektionen sind die Papierversion davon.';

export const GLOSSARY = [
  ['μ (mü)', 'Gravitationsparameter = G · M. Für die Erde 398.600 km³/s², für die Sonne 1,327·10¹¹, für den Mond 4.902,8. Ersetzt in allen Formeln das Produkt aus Gravitationskonstante und Masse.'],
  ['r', 'Aktueller Abstand vom Mittelpunkt des Zentralkörpers — nicht die Höhe über der Oberfläche! In 300 km Höhe ist r = 6.371 + 300 = 6.671 km.'],
  ['a', 'Große Halbachse: der halbe längste Durchmesser der Bahnellipse. Bei einer Kreisbahn ist a = r. Sie allein bestimmt die Umlaufzeit.'],
  ['e', 'Exzentrizität: 0 = Kreis, zwischen 0 und 1 = Ellipse, 1 = Parabel, über 1 = Hyperbel (offene Bahn).'],
  ['ε (epsilon)', 'Spezifische Bahnenergie = v²/2 − μ/r. Das Vorzeichen entscheidet alles: negativ = gebunden, positiv = du kommst nie zurück.'],
  ['v∞', 'Hyperbolische Exzessgeschwindigkeit: was von deiner Startgeschwindigkeit übrig bleibt, wenn die Erde fertig an dir gezogen hat.'],
  ['C3', 'v∞ zum Quadrat. Die Kennzahl, in der Trägerraketen ihre Leistung angeben.'],
  ['Δv (Delta v)', 'Geschwindigkeitsänderung eines Manövers. Die eigentliche Währung der Raumfahrt — jedes Δv kostet Treibstoff.'],
  ['AE', 'Astronomische Einheit = mittlerer Abstand Erde–Sonne = 149,6 Millionen km.'],
  ['Perigäum / Apogäum', 'Erdnächster bzw. erdfernster Punkt einer Bahn. Bei der Sonne heißt es Perihel und Aphel.'],
];

export const OMISSIONS = {
  title: 'Was hier weggelassen wurde',
  list: 'Luftwiderstand und Gravitationsverluste beim Aufstieg · Treibstoffmasse (Raketengleichung) · '
    + 'Bahnneigungen (die Marsbahn liegt 1,85° schief) · Störungen durch Jupiter · Kurskorrekturen unterwegs · '
    + 'endliche Brenndauern statt sofortiger Geschwindigkeitssprünge',
  note: 'Diese Vereinfachungen kosten bei einer Mondmission Stunden, bei einer Marsmission Tage. '
    + 'Für das Verständnis der Mechanik kosten sie nichts.',
};
