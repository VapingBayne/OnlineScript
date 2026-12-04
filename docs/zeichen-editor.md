# Zeichen-Editor für Schemaskizzen – Anforderungen

Stand: 04.12.2026 · Status: **Etappen 1–4 umgesetzt** (Grundgerüst, Mechanik, Bauteile, Elektrotechnik)

**Zeitpunkt:** in Phase 2 vorgezogen (Entscheidung 04.12.2026). Die erste Installation erfolgt in der
HTL in einem gesperrten Umfeld; deren Prüfung dauert ohnehin länger, der Editor wird parallel gebaut.

## Ziel

Ein Editor in der Autoren-App, mit dem Lehrer:innen einfache **Schemaskizzen** zeichnen:

- **Mechanik:** Lageskizzen, Freikörperbilder, Aufgabenskizzen und einfache Bauteile
  (z. B. Welle, Bolzen, Niet im Schnitt).
- **Elektrotechnik:** einfache Schaltungen für Beispiele und Erklärbilder.

Ergebnis ist ein SVG im einheitlichen Stil der Plattform (wie die neu gezeichneten Abbildungen).
Die Skizze bleibt bearbeitbar.

**Kein CAD:** keine normgerechte Zeichnung, keine Ansichten/Schnitte nach Norm, keine Toleranzen,
keine Berechnung, kein 3D, kein Freihandzeichnen.

## Nutzer:innen

- Vorerst nur Lehrer:innen in der Autoren-App (vor allem der Autor selbst).
- **Später (frühestens Phase 3):** Schüler:innen zeichnen Freikörperbilder als Aufgabe
  („Freimachen“). Deshalb muss die Skizze **semantisch** gespeichert werden: Eine Kraft ist ein
  Objekt „Kraft“ mit Angriffspunkt, Richtung und Name, nicht bloß ein roter Pfeil. Nur so lässt sich
  eine Lösung später automatisch vergleichen. Die Schülerfunktion selbst wird jetzt **nicht** gebaut.

## Inhalt – Mechanik

| Gruppe | Elemente |
|---|---|
| Körper | Balken/Träger, Stab, Seil, Rolle, Klotz, Rechteck, Kreis, Polygon |
| Lager | Festlager, Loslager, Einspannung, Gelenk, Boden und Wand mit Schraffur |
| Kräfte | Einzelkraft (frei lang, **nicht maßstäblich**), Streckenlast (konstant, linear), Moment (Drehpfeil) |
| Hilfsmittel | Maß (waagrecht, senkrecht, schräg; kleine Maße mit Pfeilen von außen), Winkelbogen, Mittellinie, Wirklinie (strichliert), Punkt mit Beschriftung (A, B, S …) |
| Bauteile (einfach) | Welle/Achse, Bolzen, Niet, Schraube mit Mutter, Scheibe, Platte/Blech – in Ansicht oder im Schnitt mit Schraffur |
| Beschriftung | Formelzeichen mit Index (F_A, M_b, σ), Text, Hinweislinie |

## Inhalt – Elektrotechnik (Grundausstattung)

- Widerstand, Spannungsquelle (Gleich-/Wechselspannung), Batterie, Kondensator, Spule, Lampe,
  Schalter, Diode, LED, Masse, Amperemeter, Voltmeter.
- Leitungen nur rechtwinklig, Knotenpunkt, Kreuzung ohne Verbindung.
- Zählpfeile für U und I, Beschriftung mit Wert (R₁ = 100 Ω).
- Schaltzeichen nach IEC 60617 (in Europa üblich).

## Erweiterbarkeit

- Jedes Symbol ist ein eigener Eintrag in einer **Symbol-Registry** (wie die Simulationen):
  Zeichenfunktion, Anschlusspunkte, einstellbare Eigenschaften (zod-Schema), Vorschaubild.
- Neues Symbol = neuer Registry-Eintrag, ohne Änderung am Editor selbst.
- Spätere Kandidaten ET: Transistor, Motor, Sicherung, Relais, Logikgatter.

## Bedienung

- Symbol aus einer Leiste auf die Zeichenfläche ziehen; Einrasten am Raster sowie an Punkten,
  Kanten und Anschlüssen.
- Eigenschaften seitlich bearbeiten (Länge, Winkel, Beschriftung, Wert).
- Verschieben, Drehen in 15°-Schritten (frei mit Umschalttaste), Spiegeln, Kopieren, Rückgängig/Wiederholen.
- Mit Maus und Touch bedienbar (Tablet), Tastaturkürzel für Häufiges.
- Hell/Dunkel: Die Skizze wird im Dunkelmodus der Lernseite lesbar dargestellt.

## Speicherung und Einbindung

- Skizze als JSON (Elemente mit Typ und Eigenschaften, zod-validiert) in der Datenbank,
  zusätzlich als SVG für die Lernseite und den Druck.
- Einbindung als `abbildung`-Block über die Medienverwaltung, Alternativtext Pflicht.
- Selbst erstellte Skizzen gelten als eigene Werke (kein Urheberrechtsproblem).

## Umsetzung in Etappen

| Etappe | Inhalt | Stand |
|---|---|---|
| 1 | Grundgerüst: Menüpunkt „Skizzen“ mit Ordnern, Zeichenfläche, Raster, Einrasten, Auswahl, Drehen, Spiegeln, Rückgängig, Speichern als JSON + SVG-Medium | ✔ 04.12.2026 |
| 2 | Mechanik: Körper, Lager, Kräfte, Hilfsmittel, Beschriftung | ✔ 04.12.2026 |
| 3 | Einfache Bauteile (Welle, Bolzen, Niet, Schraube, Scheibe, Platte – Ansicht/Schnitt) | ✔ 04.12.2026 |
| 4 | Elektrotechnik-Grundausstattung (Zweipole, Quellen, rechtwinklige Leitungen, Knoten, Kreuzung, Messgeräte, Zählpfeile) | ✔ 04.12.2026 |

## Technik

- **Ein Editor für alle Fachgebiete:** Beim Anlegen wählt man Mechanik, Elektrotechnik oder Bauteile
  (`skizze.bereich`); die Symbolleiste zeigt dann nur dessen Gruppen (`GRUPPEN[].bereiche`),
  umschaltbar auf „alle Symbole“. Gleiche Bedienung, gemischte Skizzen möglich.
- **Bauteile** (Welle mit Absatz, Bolzen, Platte/Blech, Kugellager im Schnitt – ausführlich oder
  vereinfacht –, Niet, Schraube mit Mutter, Scheibe) sind
  Ein-Punkt-Symbole mit Maßen als Feldern; Ansicht oder Schnitt über die Füllung, für Nachbarteile
  im Schnitt die Gegenschraffur („schraffiert, Gegenrichtung“), Mittellinien zuschaltbar.
- **Einfügen:** Symbol aus der Leiste auf die Fläche ziehen (Zeiger-Ereignisse, funktioniert auch mit
  dem Finger, solange man seitlich aus der Leiste zieht) oder wählen und antippen.
  Symbole mit `punktweise` (Vieleck, Linienzug) zeichnet man Punkt für Punkt: Startpunkt antippen
  schließt, Doppelklick/Enter beendet, Rücktaste nimmt den letzten Punkt zurück.
- **Mechanik-Ergänzungen:** Körper in Kartoffelform (4 Varianten, Bezeichnung in der Mitte),
  offener Linienzug, Koordinatensystem (Beschriftung bleibt beim Drehen aufrecht).
- **ET-Zweipole** haben zwei Griffpunkte = Anschlüsse (Schaltzeichen in der Mitte, Zuleitungen füllen
  den Rest); Leitungen verlaufen immer rechtwinklig über einen Eckpunkt.
- **Kern** `packages/core/src/sketch/`: `schema.ts` (zod), `registry.ts` + `symbols/mechanics.ts`,
  `symbols/electrical.ts`, `symbols/machine-parts.ts` (Symbole), `render.ts` (Skizze → SVG, auf den Inhalt zugeschnitten, weißer Hintergrund),
  `edit.ts` (Drehen, Spiegeln, Duplizieren, Einrast-Ziele), `geometry.ts`. Tests: `sketch.test.ts`.
- **Neues Symbol:** Eintrag in `symbols/<gebiet>.ts` (Zeichenfunktion, Griffpunkte, Anker, Felder),
  in `SYMBOLE` aufnehmen – Formular, Prüfschema und Symbolleiste entstehen daraus.
- **Autoren-App:** `/skizzen` (Ordner, Papierkorb), `/skizzen/[id]` (Editor,
  `components/editor/sketch/`), Speichern über `/api/skizzen/[id]`. Das SVG erzeugt der Server aus
  dem geprüften JSON (nie vom Browser übernommen).
- **Datenbank:** `skizzen_ordner` (verschachtelt, nur leere Ordner löschbar) und `skizzen` (JSON,
  Alternativtext, `medium_id`), RLS: nur der Eigentümer bearbeitet; Löschen nur als Markierung.
- **Einbindung:** Das SVG ist ein normales Medium → im Baustein/in der Aufgabe über „Bild wählen“.
  Ohne Beschreibung (Alternativtext) wird nur die Skizze gespeichert, noch kein Bild. Ist das Bild
  bereits veröffentlicht, entsteht beim nächsten Speichern ein neues Medium (Änderungen gehen wieder
  durch die Prüfung).
- **Formelzeichen:** `F_A`, `M_b`, `F_{R0}`, griechisch mit `\sigma`, `\alpha`; einzelne Buchstaben
  kursiv, Einheiten nach Zahlen aufrecht.

## Speicherbedarf (Schätzung)

Eine Skizze belegt etwa 5 KB als SVG (gemessen: Durchschnitt der 107 neu gezeichneten Abbildungen)
plus 2–5 KB als JSON. 1.000 Skizzen sind also rund 10 MB – vernachlässigbar.
