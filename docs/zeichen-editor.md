# Zeichen-Editor für Schemaskizzen – Anforderungen

Stand: 03.12.2026 · Status: **Anforderungen festgelegt (vom Autor bestätigt)**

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

## Technik (Vorschlag)

- Svelte-Komponente in `packages/core` (Darstellung) und `apps/author` (Editor-Oberfläche).
- Darstellung als SVG, dieselbe Zeichenfunktion für Editor, Lernseite und Druck.
- Keine neue schwere Bibliothek; Stil aus den bestehenden SVG-Hilfen (Pfeilspitzen, Schraffur,
  Farben) übernehmen.

## Speicherbedarf (Schätzung)

Eine Skizze belegt etwa 5 KB als SVG (gemessen: Durchschnitt der 107 neu gezeichneten Abbildungen)
plus 2–5 KB als JSON. 1.000 Skizzen sind also rund 10 MB – vernachlässigbar.
