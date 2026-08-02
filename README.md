# TRAJECTORY

Ein lebendes Sonnensystem, das im echten Datum und in echter Zeit tickt. Bahnmechanik lernen,
indem man sie fliegt — mit echten Ephemeriden, einem N-Körper-Integrator und zwölf Missionen von
der ersten Umlaufbahn bis in die Sonnenkorona.

## Starten

Die App besteht aus nativen ES-Modulen und braucht deshalb einen HTTP-Server —
ein Doppelklick auf `index.html` funktioniert nicht (`file://` blockiert Modul-Importe).

```bash
python3 -m http.server 8080     # oder: npx serve .
# → http://localhost:8080
```

Es gibt keinen Build-Schritt und keine Abhängigkeiten. Was im Browser läuft, ist der Quelltext.

## Tests

```bash
npm test                # alle drei
npm run test:physics    # fliegt jede Mission und prüft das Ergebnis
npm run test:reports    # rendert jede Ergebniskarte samt Mathe-Report
npm run test:wiring     # bootet die App gegen ein DOM-Stub und läuft alle Screens ab
```

`test:physics` ist das Sicherheitsnetz für den Kern: Es fliegt jede geprüfte Vorlage durch den
echten Integrator und besteht nur, wenn sie das dokumentierte Ergebnis erreicht.

## Architektur

Die Schichten kennen nur die jeweils tiefere. `src/main.js` ist der einzige Ort, an dem alles
zusammenläuft — dort steht bewusst keine Fachlogik.

```
src/
  core/       reine Physik und Mathematik, kein DOM
    constants.js      Konstanten, JPL-Bahnelemente, Körperdaten
    time.js           Julianisches Datum, Gültigkeitsbereich der Ephemeriden
    ephemeris.js      Positionen und Geschwindigkeiten von Sonne, Planeten, Mond
    integrator.js     RK4 mit adaptiver Schrittweite im N-Körper-Feld
    spacecraft.js     das Fluggerät: Start, Schritt, Zustand zu jeder Zeit
    missionRules.js   Missionsregeln als Tabelle — jede liefert ein Urteil
    orbitalMath.js    Vis-Viva, Hohmann, Kepler-Gleichung, v∞

  sim/        die veränderliche Simulationswelt (Uhr + Schiff), frame-getrieben
  data/       Inhalte: Missionen, Lektionen, Aufgaben, Glossar
  state/      reaktiver UI-Store + Fortschritt in localStorage
  render/     Canvas: Kamera, Zeichenprimitive, drei Ansichten, Menü-Hintergrund
  ui/         Screens (Menü, Missionen, Akademie, Einstellungen) und Flug-Widgets
  util/       DOM- und Formatierungshelfer

styles/       Design-Tokens, Basis, Komponenten, Screens
tools/        die drei Prüfskripte
```

### Zwei Arten von Zustand

Das ist die zentrale Entscheidung im Aufbau:

- **`state/store.js`** hält, worauf die Oberfläche reagieren muss — aktueller Screen, gewählte
  Mission, Modus, Einstellungen. Änderungen sind selten und lösen ein Neuzeichnen aus.
- **`sim/world.js`** hält die Simulation. Sie ist absichtlich veränderlich und *nicht* reaktiv:
  Der Renderer liest sie sechzig Mal pro Sekunde. Durch einen Observable-Store gedrückt wäre das
  ein Benachrichtigungssturm ohne jeden Nutzen.

### Die Regel, die alles zusammenhält

Die Physik gibt das Tempo vor. Hat der Integrator die Uhr noch nicht eingeholt, wird die Uhr
zurückgehalten (`sim/world.js`). Das Schiff wird deshalb nie auf extrapolierten Koordinaten
gezeichnet — man sieht die Integration selbst, keine vorberechnete Bahn.

### Missionen erweitern

Eine neue Mission braucht zwei Einträge:

1. `src/data/missions.js` — Katalogeintrag mit Kapitel, Stufe, Ziel, Tipps und einer geprüften
   Vorlage.
2. `src/core/missionRules.js` — eine Regel unter demselben Schlüssel (oder `kind`), die den
   Verlauf beobachtet und irgendwann `ship.done` setzt.

Danach `npm run test:physics` laufen lassen und die erwartete Auflösung in `tools/smoke.mjs`
eintragen.

## Das Modell

Der Integrator rechnet mit Sonne, allen acht Planeten und dem Mond gleichzeitig — kein
Patched-Conics irgendwo im Flugweg. Planetenpositionen stammen aus den *approximate Keplerian
elements* des JPL (Standish), gültig 1800–2050; deshalb endet der Kalender am 30-12-2049.

Vereinfacht sind: alles liegt in der Ekliptik (keine Bahnneigungen), der Aufstieg durch die
Atmosphäre ist Animation, Manöver sind sofortige Geschwindigkeitssprünge, und es gibt keine
Treibstoffmasse. Startfenster, Phasenwinkel, Swing-bys und die Tatsache, dass der Merkur teurer
ist als der Mars, sind dagegen echt.

Alle Zeitangaben sind UTC.
