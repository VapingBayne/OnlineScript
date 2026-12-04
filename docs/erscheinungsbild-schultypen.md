# Erscheinungsbild je Schultyp/Schulstufe – Idee

Stand: 04.12.2026 · Status: **Idee festgehalten, noch nicht ausgearbeitet**

## Ziel

Die Plattform ist für Schüler:innen von der Volksschule bis zur HTL gedacht (Schulstufe 1–13,
verschiedene Schultypen). Je nach Alter brauchen sie ein anderes Design und eine andere Darstellung
der Abbildungen. Eine Volksschülerin braucht z. B. größere Schrift, mehr Farbe und anschaulichere
Bilder als ein HTL-Schüler, der sachliche, technische Skizzen gewohnt ist.

## Ansatz (vorläufig)

- Pro Schultyp oder Schulstufe ein eigenes **Theme-CSS**, das zusätzlich zu `global.css` geladen
  wird und vor allem die CSS-Variablen überschreibt (Farben, Schriftgrößen, Abstände, Rundungen).
  Die Grundlage passt dazu: Farben und Schriften liegen in `packages/core/src/styles/global.css`
  schon als Variablen vor.
- Auch die Abbildungen (SVG) sollen je Theme anders aussehen können, z. B. Strichstärke, Farben
  und Beschriftung über CSS-Variablen bzw. Klassen statt fest im SVG.
- Hell/Dunkel-Modus und Druckansicht müssen in jedem Theme funktionieren.
- Die HTL-Ansicht ist das erste Theme (Ausgangspunkt: das heutige Design).

## Offene Fragen

- Woran hängt das Theme? Am **Kurs** (Metadaten `schulstufen`/`schultypen`, beim statischen Build
  bekannt) oder ab Phase 3 an der **Klasse** des Schülers (`klassen.schulstufe`, `klassen.schultyp`)?
- Theme je Schultyp, je Altersgruppe (z. B. Volksschule / Sek I / Sek II) oder je Schulstufe?
- Dürfen Schüler:innen bzw. Lehrer:innen das Theme selbst umschalten?
