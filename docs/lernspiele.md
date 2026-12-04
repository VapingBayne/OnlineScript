# HTML-Lernspiele – Idee

Stand: 04.12.2026 · Status: **Idee festgehalten, noch nicht ausgearbeitet**

## Ziel

Zusätzlich zu Theorie, Simulationen, Quiz und Übungen sollen **HTML-basierte Lernspiele** in die
Lernseite eingebunden werden, damit Schüler:innen spielerisch üben.

## Rahmen (aus den bestehenden Regeln)

- Läuft vollständig im Browser, ohne externe Dienste, Tracker oder CDN (Datenschutz, Minderjährige).
- Bedienbar mit Touch (Tablet/Handy) und Tastatur, Barrierefreiheit beachten.
- Passt sich an das Theme des Schultyps an (siehe `erscheinungsbild-schultypen.md`).
- Spiellogik als reine TS-Funktionen in `packages/core/src/lib/`, mit Vitest getestet,
  wie bei Simulationen und Quiz.

## Offene Fragen

- Welche Spieltypen (z. B. Zuordnen, Memory, Lückentext, Reaktions-/Rechenspiele …)?
- Eigener Block-Typ (`spiel`) mit Registry und Props-Schema wie bei den Simulationen, damit
  Lehrer:innen Spiele im Block-Editor auswählen und mit eigenen Inhalten befüllen können?
- Ab Phase 3: Spielstände/Ergebnisse speichern?
