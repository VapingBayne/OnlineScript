# CLAUDE.md – Interaktive Unterrichtsskripte

## Projektüberblick

Web-Plattform für interaktive Unterrichtsskripte einer HTL (Maschinenbau / Informatik).
Ersetzt bzw. ergänzt bisherige OneNote-Skripte durch Kapitel mit Theorie, interaktiven
Simulationen, Abschlussquizzes und Übungsbeispielen (online + Druckversion, mit Lösungen).

**Fächer (Start):**
- Maschinenelemente (`maschinenelemente`)
- Angewandte Informatik (`angewandte-informatik`)
- Technische Mechanik und Berechnung (`technische-mechanik`)

**Nutzung:**
1. Zuerst nur der Autor selbst (Lehrer) im Unterricht.
2. Danach Kolleg:innen mit eigenen Klassen.
3. Mittelfristig Abo-Modell für externe Lehrer:innen und Nachhilfe-Schüler:innen (Kursteilnehmer).

**Sprache:** Gesamte Oberfläche, Inhalte, Kommentare in Commit-Messages: **Deutsch** (österreichisches
Deutsch, z. B. „Jänner“, „Hausübung“). Code-Bezeichner (Variablen, Funktionen) auf Englisch,
Datenbank-Tabellen und Inhalts-Slugs auf Deutsch ohne Umlaute (`ue`, `ae`, `oe`, `ss`).

---

## Entwicklungsphasen – WICHTIG

Immer nur die aktuelle Phase umsetzen. Nichts aus späteren Phasen vorbauen, außer es wird
ausdrücklich verlangt. Architektur aber so halten, dass spätere Phasen ohne Umbau möglich sind.

**Aktuelle Phase: 2 (Autorensystem)** – Phase 1 ist abgeschlossen (Inhalte als Dateien im Repo).

| Phase | Inhalt |
|-------|--------|
| 1 | Statische Seite: Fachauswahl, Fachseiten, Kapitel, Simulationen, Quizzes (Auswertung im Browser), Übungen mit Druck- und Lösungsansicht. Kein Login. ✔ |
| 2 | **Autorensystem:** Inhalte in Supabase, Web-App für Lehrer (Login, Block-Editor, Medien, Simulationen aus Bibliothek, Quiz-/Übungseditor, Zeichen-Editor für Schemaskizzen), Prüfung und Freigabe durch Admin, Lernseite wird bei Freigabe neu gebaut. |
| 3 | Schulen, Klassen, Speicherung von Quiz-Ergebnissen, Freigabe von Lösungen/Kapiteln pro Klasse, Lehrer-Dashboard. |
| 4 | Stripe-Abos für Kursteilnehmer und Lehrerlizenzen, geschützte Premium-Inhalte. |

### Phase 2 – Architektur (Kurzfassung, Details im Abschnitt „Autorensystem“)

- Monorepo (npm workspaces): `apps/learn` (Lernseite, statisch), `apps/author` (Autoren-App, SSR),
  `packages/core` (Schemas, Block-Renderer, Simulationen + Registry, Berechnungen, Styles).
- Supabase ist die einzige Quelle der Inhalte. Die Lernseite lädt beim Build über einen
  Content-Layer-Loader nur **freigegebene** Versionen; Freigabe löst einen Build-Hook aus.
- Unterkapitel bestehen aus typisierten **Blöcken** (jsonb, zod-validiert) statt MDX.
- Simulationen bleiben Code: Svelte-Komponente + Eintrag in der Registry mit Props-Schema.
  Lehrer wählen sie aus der Bibliothek und stellen Startwerte im Formular ein.
- Veröffentlichen nur nach Prüfung durch den Admin (`entwurf → eingereicht → freigegeben`).
- Bis die Migration abgeschlossen ist, bleiben die Dateien in `src/content/` die Quelle; danach werden
  Inhalte nur noch über die Autoren-App (bzw. das Migrationsskript) geändert.
- **Selbst betreibbar:** Alles muss auf einem eigenen Server laufen. Supabase self-hosted (Docker Compose),
  Autoren-App mit `@astrojs/node`, Lernseite statisch über Caddy, Build-Dienst für den Neubau nach Freigabe.
  Kein Hoster-spezifischer Code (keine Netlify-/Cloudflare-Funktionen); Konfiguration in `deploy/`.
- **Bausteine und Kurse:** Ein Baustein (bisher Unterkapitel) ist eine wiederverwendbare Lerneinheit.
  Kurse sind Zusammenstellungen von Bausteinen. Jeder Lehrer kann eigene Kurse bauen; die bisherigen
  Fächer werden offizielle Kurse. Klassen und Kurszuweisung folgen in Phase 3.
- **Metadaten** an Bausteinen und Aufgaben (österreichisches Schulsystem): Schulstufe 1–13, Schultyp
  (Volksschule, Mittelschule, AHS-Unterstufe/-Oberstufe, PTS, Berufsschule, HTL, HAK, HLW, BAfEP,
  Fachschule …, erweiterbare Tabelle), Fach, Schlagworte, Lehrplanbezug, Dauer, Schwierigkeit.
- **Zeichen-Editor** (Anforderungen `docs/zeichen-editor.md`): einfache Schemaskizzen für Mechanik
  (Lageskizzen, Freikörperbilder, einfache Bauteile) und ET-Grundschaltungen, **kein CAD**. Skizze
  semantisch als JSON (zod) + SVG, Symbole über eine erweiterbare Registry. Teil von Phase 2, weil die
  erste Installation in der HTL (gesperrtes Umfeld) ohnehin eine längere Prüfung braucht. Die
  Schülerfunktion „Freimachen“ folgt frühestens in Phase 3.

---

## Tech-Stack

- **Astro** (aktuelle stabile Version) mit Content Collections, TypeScript (strict)
- **Svelte** für interaktive Komponenten (Islands: `client:visible` bevorzugen)
- **Styling:** schlichtes, eigenes CSS mit CSS-Variablen (`packages/core/src/styles/`), kein schweres UI-Framework.
  Hell/Dunkel-Modus über `prefers-color-scheme`, per Umschalter (Auto/Hell/Dunkel) überschreibbar.
- **Mathematik:** KaTeX (remark-math / rehype-katex) für Formeln in Markdown
- **Simulationen:**
  - JSXGraph – Geometrie, Kräfte, Diagramme (Technische Mechanik)
  - SVG/Canvas mit Svelte – Animationen (Maschinenelemente)
  - Pyodide – Python im Browser (Angewandte Informatik), nur bei Bedarf lazy laden
- **Suche:** Pagefind – statischer Volltextindex, wird in `astro:build:done` nach `dist/pagefind/`
  geschrieben (Integration in `astro.config.mjs`), indiziert nur Elemente mit `data-pagefind-body`
  (Theorieseiten der Unterkapitel). Suchseite `/suche/`, Suchfeld im Header. Im Dev-Modus wird der
  Index des letzten Builds ausgeliefert.
- **Ab Phase 2:** Supabase (Postgres, Auth, Storage, Row Level Security), Region EU (Frankfurt); lokal über
  Supabase CLI + Docker. Autoren-App als Astro-SSR-App (`@astrojs/node`, standalone), Editor in Svelte,
  Sitzung über `@supabase/ssr` (httpOnly-Cookies, alle Datenzugriffe serverseitig mit der Sitzung des Lehrers).
- **Phase 4:** Stripe Billing (lokal im Testmodus, Webhooks über `stripe listen`)
- **Hosting:** eigener Linux-Server mit Docker (Anleitung `deploy/README.md`): Supabase self-hosted,
  Autoren-App (Node), Build-Dienst (baut die Lernseite nach Freigaben neu), Caddy (HTTPS, statische Lernseite).
- **Zwei Instanzen** (Details und offene Punkte `docs/instanzen.md`): eine private Instanz online und eine
  auf dem KI-Server der HTL (nur im Schulnetz, Anmeldung über Active Directory, eigenes Branding, nur die
  benötigten Schulstufen/-typen). Für die HTL ist ein Fork angedacht. Instanzspezifisches deshalb über
  Konfiguration lösen (Umgebungsvariablen, Stammdaten, Theme-CSS), damit der Fork leicht abgleichbar bleibt.

Neue Abhängigkeiten nur hinzufügen, wenn sie klar nötig sind – vorher kurz begründen.

---

## Ordnerstruktur

Monorepo mit npm workspaces. Aliase: `@/…` = `apps/learn/src/…`, `@core/…` = `packages/core/src/…`.
Eine gemeinsame `.env` im Projektordner für alle Apps. `npm run dev|build|test` im Projektordner.

**Ordnernamen im Backend auf Englisch.** Deutsch bleiben nur Ordner, die eine URL der Lernseite
bilden (`pages/[fach]/…`, `suche.astro`, `public/bilder/…`) oder Inhalts-Slugs sind
(`technische-mechanik/`, `03-analytische-methoden/`). Datei- und Bezeichnernamen werden bei neuem Code
englisch vergeben; bestehende deutsche Namen werden nur bei ohnehin nötigen Änderungen angepasst.

```
/
├─ CLAUDE.md
├─ package.json              # Workspaces, Skripte leiten an apps/learn weiter
├─ vitest.config.ts          # Tests aller Pakete
├─ .env.example              # alle Variablen mit Platzhaltern, OHNE echte Werte
├─ packages/core/src/        # gemeinsam für Lernseite und Autoren-App
│  ├─ schemas/               # inhalte.ts (Fach, Kapitel, Quiz, Übungen), bloecke.ts, metadaten.ts
│  ├─ components/            # content/ (Merksatz, Beispiel, Abbildung), blocks/ (Block-Renderer),
│  │                         # quiz/, exercises/, simulations/<fach>/<Name>.svelte + registry.ts
│  ├─ lib/                   # Berechnungen (mechanics/, machine-elements/), quiz, format, markdown, tex, urls
│  ├─ sketch/                # Zeichen-Editor: schema, registry + symbols/<gebiet>.ts, render (SVG), edit, geometry
│  └─ styles/                # global.css, print.css, simulation.css
├─ apps/author/src/          # Autoren-App (SSR): pages/ (bausteine, aufgaben, kurse, arbeitsblaetter,
│                            # medien, skizzen, pruefung, benutzer, api/), components/editor/ (Svelte-Editoren,
│                            # sketch/ = Zeichen-Editor),
│                            # lib/ (supabase, auth, freigabe, medien …), middleware.ts (Anmeldung, Rollen)
├─ deploy/                   # Dockerfile, docker-compose.yml, Caddyfile, build-service/, update.sh, backup.sh
├─ apps/learn/               # Lernseite (statisch)
│  ├─ astro.config.mjs
│  ├─ scripts/abbildungen-pruefen.mjs
│  ├─ public/bilder/<fach>/…, public/bilder-pruefen/… (nicht in Git)
│  └─ src/
│  ├─ content/
│  │  ├─ subjects/           # ein YAML pro Fach (Titel, Beschreibung, Reihenfolge, Farbe)
│  │  ├─ chapters/
│  │  │  └─ <fach>/<nr>-<kapitel>/
│  │  │     ├─ kapitel.yaml               # Titel, Nummer, Jahrgang des Kapitels
│  │  │     └─ <nr>-<unterkapitel>.mdx    # eine Seite pro Unterkapitel
│  │  ├─ quizzes/
│  │  │  └─ <fach>/<kapitel>/<unterkapitel>.yaml   # Slugs ohne Nummern
│  │  └─ exercises/
│  │     └─ <fach>/<kapitel>/<unterkapitel>.yaml
│  ├─ content.config.ts      # Collections (Schemas aus @core/schemas/inhalte)
│  ├─ components/
│  │  ├─ layout/             # Header, Sidebar, Breadcrumbs, Footer, Farbschema-Umschalter
│  │  └─ search/
│  ├─ layouts/
│  ├─ pages/
│  │  ├─ index.astro                         # Fachauswahl
│  │  ├─ [fach]/index.astro                               # Kapitelübersicht des Fachs
│  │  ├─ [fach]/[kapitel]/index.astro                     # Kapitelübersicht (Unterkapitel)
│  │  ├─ [fach]/[kapitel]/[unterkapitel]/index.astro      # Theorie + Simulationen
│  │  ├─ [fach]/[kapitel]/[unterkapitel]/quiz.astro       # Quiz
│  │  ├─ [fach]/[kapitel]/[unterkapitel]/uebungen.astro   # Übungen online
│  │  └─ [fach]/[kapitel]/[unterkapitel]/druck.astro      # Druck (?loesungen=1 für Lösungsblatt)
│  └─ lib/                   # inhalte.ts (Inhaltsbaum), krumen.ts (Brotkrumen)
└─ supabase/                 # ab Phase 2
   ├─ migrations/
   └─ seed.sql
```

---

## Inhaltsformate

Inhalte sind gegliedert in **Fach → Kapitel → Unterkapitel**. Jedes Unterkapitel ist eine eigene
Seite (Nummerierung z. B. „3.6“). Quiz und Übungen gehören zu einem Unterkapitel.

### Kapitel (`src/content/chapters/<fach>/<nr>-<kapitel>/kapitel.yaml`)

```yaml
titel: Analytische Methoden
nummer: 3
jahrgang: 1           # Jahrgang laut Lehrplan
lehrplanbezug: "Statik – rechnerische Lösung von Kräftesystemen"   # optional
beschreibung: Kraftmoment, Zerlegen von Kräften, …                   # optional
```

### Unterkapitel (`src/content/chapters/<fach>/<nr>-<kapitel>/<nr>-<unterkapitel>.mdx`)

```mdx
---
titel: Auflagerreaktionen am Einfeldträger
nummer: 6
lernziele:
  - Gleichgewichtsbedingungen am Balken anwenden
  - Auflagerkräfte für Einzellasten berechnen
dauer_min: 50         # optional
status: entwurf       # entwurf | fertig
---

import Balkenlager from '@core/components/simulations/technische-mechanik/Balkenlager.svelte';

## Gleichgewichtsbedingungen

$\sum F_x = 0,\quad \sum F_y = 0,\quad \sum M = 0$

<Merksatz>Wichtiger Satz …</Merksatz>
<Beispiel titel="…">Durchgerechnetes Beispiel …</Beispiel>
<Abbildung beschreibung="Was die Abbildung zeigt" />   {/* ohne src = Platzhalter */}
<Abbildung src="/bilder/technische-mechanik/…/x.png" beschreibung="…" />
<Abbildung src="/bilder-pruefen/technische-mechanik/…/y.png" beschreibung="…" pruefen />

<Balkenlager client:visible laenge={6} last={10} />
```

`Merksatz`, `Beispiel` und `Abbildung` sind in jeder MDX-Datei ohne Import verfügbar.
Entwürfe sind nur mit `npm run dev` sichtbar (oder im Build mit `PUBLIC_ENTWUERFE_ZEIGEN=true`).

### Quiz (`src/content/quizzes/<fach>/<kapitel>/<unterkapitel>.yaml`)

Ordner- und Dateiname = Slugs ohne Nummern (z. B. `technische-mechanik/analytische-methoden/einfeldtraeger.yaml`).

```yaml
bestehensgrenze: 0.7
fragen:
  - typ: einfachauswahl        # einfachauswahl | mehrfachauswahl | zahl | wahrfalsch | zuordnung
    frage: "Wie viele Gleichgewichtsbedingungen gibt es in der ebenen Statik?"
    antworten: ["2", "3", "6"]
    richtig: 1
    erklaerung: "ΣFx, ΣFy und ΣM."
  - typ: zahl
    frage: "Balken 6 m, Last 12 kN in der Mitte. Wie groß ist F_A in kN?"
    richtig: 6
    toleranz: 0.01             # relative Toleranz
    einheit: kN
    erklaerung: "Symmetrische Last → F_A = F_B = F/2."
```

### Übungen (`src/content/exercises/<fach>/<kapitel>/<unterkapitel>.yaml`)

```yaml
beispiele:
  - id: ue-01
    titel: Einzellast außermittig
    schwierigkeit: 1           # 1 leicht – 3 schwer
    angabe: |
      Ein Balken der Länge $l = 5\,\text{m}$ trägt eine Last $F = 8\,\text{kN}$ bei $a = 2\,\text{m}$.
      Berechne die Auflagerkräfte.
    bild: /bilder/technische-mechanik/ue-01.svg   # optional
    bild_alt: "Skizze: …"                         # Pflicht, wenn bild gesetzt
    ergebnis: "F_A = 4{,}8 kN, F_B = 3{,}2 kN"
    loesungsweg: |
      $\sum M_A = 0: F_B \cdot l - F \cdot a = 0 \Rightarrow F_B = 3{,}2\,\text{kN}$
      ...
```

Alle Formate werden in `src/content.config.ts` mit zod validiert. Fehlerhafte Inhalte sollen
den Build mit verständlicher Fehlermeldung abbrechen.

---

## Funktionale Anforderungen

### Navigation
- Startseite: Kacheln pro Fach.
- Fachseite: Kapitel nach Jahrgang gruppiert und nach `nummer` sortiert, mit ihren Unterkapiteln.
  Unterkapitel mit Status `entwurf` nur im Entwicklungsmodus sichtbar.
- Sidebar links (auf Fach- und Kapitelseiten): Kapitel aufklappbar, darunter Unterkapitel, beim
  aktuellen Unterkapitel Links zu Quiz/Übungen. Am Handy über „☰ Kapitel“ einklappbar.
- Kapitelseite: Übersicht der Unterkapitel mit Lernzielen.
- Unterkapitelseite: Lernziele oben, Inhaltsverzeichnis, am Ende Links zu Quiz und Übungen,
  Vor/Zurück-Navigation über alle Unterkapitel des Fachs.

### Quiz (Phase 1)
- Auswertung im Browser, Feedback pro Frage mit Erklärung, Gesamtergebnis und „bestanden“.
- Fragen optional mischen. Komma als Dezimaltrennzeichen bei Zahleneingaben akzeptieren.
- Die Auswertungslogik liegt in `packages/core/src/lib/quiz.ts`, damit sie ab Phase 3 auch serverseitig nutzbar ist.

### Übungen
- Online: Lösung und Lösungsweg pro Beispiel ein-/ausklappbar.
- Druck: eigene Seite mit `print.css`, A4, sauberer Seitenumbruch (`break-inside: avoid`),
  Kopfzeile mit Fach/Kapitel/Name/Datum-Feld, Platz zum Rechnen. Mit `?loesungen=1` Lösungsblatt.
- Ab Phase 3: Lösungen nur sichtbar, wenn für die Klasse freigegeben (bis dahin immer sichtbar).

### Simulationen
- Jede Simulation ist eine eigenständige Svelte-Komponente mit Props für Startwerte.
- Eingaben über Schieberegler **und** Zahlenfelder, Einheiten immer anzeigen.
- Ergebnisse live, Formeln mit eingesetzten Werten anzeigen (Lerneffekt!).
- Physik/Berechnung in reine TS-Funktionen auslagern (`packages/core/src/lib/`) und mit Vitest testen.
- Muss auf Tablet/Handy bedienbar sein (Touch).

---

## Autorensystem (Phase 2)

### Inhaltsmodell – Blöcke

Ein Unterkapitel ist eine Liste typisierter Blöcke (zod-Schema in `packages/core/src/schemas/bloecke.ts`):

| Block | Felder |
|---|---|
| `text` | Markdown mit `$…$`/`$$…$$` |
| `merksatz` | `titel?`, Markdown |
| `beispiel` | `titel?`, `inhalt` (Unterblöcke: `text`, `abbildung`, `tabelle` – Skizzen im Beispiel) |
| `abbildung` | `medium` (Medien-ID), `beschreibung` (Pflicht), `breite?`, `pruefen` |
| `simulation` | `name` (Registry), `props` (geprüft mit dem Props-Schema der Simulation) |
| `tabelle` | Markdown-Tabelle |
| `download` | `medium`, `titel` (Handouts, Arbeitsblätter als PDF) |

Quizzes und Übungen behalten ihre bisherigen Felder (eigene Tabellen, versioniert).

### Datenmodell Autorensystem

```
profile(id = auth.users.id, anzeigename, rolle_global, schultypen text[])  -- admin | autor | nutzer
faecher(id, slug, titel, farbe, schultypen text[], aktiv)        -- Metadatum, z. B. maschinenelemente, deutsch
schultypen(id, slug, titel, land, schulstufe_von, schulstufe_bis, reihenfolge)  -- AT vorbelegt, erweiterbar

-- Bausteine: wiederverwendbare Lerneinheiten (bisher Unterkapitel)
bausteine(id, slug, titel, fach_id, lernziele text[], dauer_min,
          schulstufen int[], schultypen text[], schlagworte text[], lehrplanbezug, schwierigkeit,
          eigentuemer_id, status, veroeffentlichte_version_id)    -- entwurf | eingereicht | freigegeben
baustein_versionen(id, baustein_id, bloecke jsonb, quiz jsonb, autor_id, kommentar, erstellt_am)

-- Aufgabenpool (Übungsbeispiele einzeln, mit denselben Metadaten)
aufgaben(id, baustein_id null, titel, angabe, ergebnis, loesungsweg, bild_medium, schwierigkeit,
         schulstufen int[], schultypen text[], schlagworte text[], eigentuemer_id, status)

-- Kurse: Zusammenstellung von Bausteinen durch Lehrer (offizielle Kurse = bisherige Fächer)
kurse(id, slug, titel, beschreibung, fach_id, schulstufen int[], schultypen text[],
      eigentuemer_id, sichtbarkeit, status)                     -- privat | schule | oeffentlich
kurs_abschnitte(id, kurs_id, nummer, titel, jahrgang)            -- bisher Kapitel
kurs_eintraege(abschnitt_id, baustein_id, nummer)                -- Reihenfolge der Bausteine
arbeitsblaetter(id, titel, eigentuemer_id) / arbeitsblatt_aufgaben(arbeitsblatt_id, aufgabe_id, nummer)

medien(id, pfad, bucket, alt, urheber, rechte_bestaetigt, pruefen, hochgeladen_von)
```

- Storage: Bucket `oeffentlich` (freigegebene Bilder/Downloads) und `privat` (Entwürfe, `pruefen`-Bilder).
- RLS: Autoren bearbeiten nur eigene Entwürfe (bzw. die von Mitautoren); nur `admin` setzt `freigegeben`;
  eigene, private Kurse aus freigegebenen Bausteinen darf jeder Lehrer ohne Freigabe zusammenstellen.
  Der Build liest mit dem Service-Key ausschließlich freigegebene Inhalte. Service-Key nie im Browser.
- **Offizielle Kurse** erscheinen auf der Lernseite als Fächer. Nur der Admin setzt `offiziell`
  (Knopf auf der Kursseite, Trigger `kurs_schuetzen`).
- **Fächer** verwaltet der Admin unter `/faecher`. Die Schultypen eines Fachs und die Schultypen der
  Lehrkraft (Konto → „Ich unterrichte an“) grenzen die Fachauswahl ein (`FachAuswahl.astro`,
  `teileFaecher` in `lib/stammdaten.ts`). Leere Liste = passt überall.
- **Unterlagen** (PDFs von Kolleg:innen) lädt jede Lehrkraft unter `/unterlagen` **selbst** hoch
  (seit 04.12.2026; Urheber:in = wer hochlädt, sieht nur die eigenen; Admin sieht alle und setzt den Status).
  Datei im privaten Bucket unter `<benutzer-id>/unterlagen/`. Einverständnis: Nutzung durch die Schule
  zeitlich unbegrenzt, auch nach Ausscheiden oder Schulwechsel; **keine** entgeltliche Weitergabe
  (kommerzielle Seite nur mit eigenen bzw. neu erstellten Inhalten). Wortlaut und Fassung in
  `apps/author/src/lib/unterlagen.ts` (`UNTERLAGEN_FASSUNG` bei Textänderung erhöhen, wird je Unterlage
  gespeichert). `npm run unterlagen:holen` lädt
  offene Unterlagen nach `unterlagen/eingang/<id>/` (PDF + `info.json`) und setzt sie auf `in_arbeit`.
- **Nächster Schritt:** Import aus `unterlagen/aufbereitet/<id>/` (Plan in `docs/import.md`,
  Abschnitt „Zwischenlösung“, Punkt 5).

## Geplante Erweiterungen (Ideen, Details in `docs/`)

- `docs/zeichen-editor.md` – Zeichen-Editor für Schemaskizzen (in Phase 2 vorgezogen, Anforderungen bestätigt)
- `docs/erscheinungsbild-schultypen.md` – eigenes Erscheinungsbild (Theme-CSS, Abbildungen) je Schultyp/Schulstufe
- `docs/lernspiele.md` – HTML-basierte Lernspiele auf der Lernseite
- `docs/instanzen.md` – Betrieb in zwei Instanzen (privat online, HTL-KI-Server)
- `docs/import.md` – Unterlagen (PDF …) hochladen und per Sprachmodell automatisch in einen Baustein-Entwurf umwandeln
- **Git-Arbeitsablauf für den Live-Betrieb – VOR dem ersten Deployment einrichten** (egal ob private
  Instanz oder HTL-Server): Der Autor arbeitet an 3 PCs und will jederzeit pushen/pullen können, auch
  wenn eine Version live läuft. Geplant: Server spielt nur `main` ein (`deploy/update.sh`), täglicher
  Austausch zwischen den PCs über einen Zweig `entwicklung`, Übernahme nach `main` erst nach
  `build` + `test`, dringende Fixes direkt auf `main` und zurück nach `entwicklung` mergen. Bis dahin
  wird weiter direkt auf `main` gearbeitet. Beim ersten Deployment aktiv darauf hinweisen und einrichten.

## Datenmodell (Phase 3/4 – nur zur Orientierung, noch NICHT umsetzen)

```
schulen(id, name, ort)
schul_mitglieder(schule_id, profil_id, rolle)        -- lehrer | schueler
klassen(id, schule_id, name, schuljahr, schulstufe, schultyp, lehrer_id)  -- z. B. "2AHMBT", "2026/27"
klassen_kurse(klasse_id, kurs_id)                    -- Lehrer weist seiner Klasse Kurse zu
klassen_mitglieder(klasse_id, profil_id, rolle)      -- lehrer | schueler
einladungen(code, klasse_id, gueltig_bis)            -- Beitritt per Klassencode
abos(profil_id, typ, status, stripe_customer_id, laeuft_bis)  -- Phase 4: kursteilnehmer | lehrerlizenz
freigaben(klasse_id, fach, kapitel_slug, loesungen_sichtbar, quiz_aktiv)
quiz_versuche(id, profil_id, klasse_id null, fach, kapitel_slug, punkte, max_punkte, antworten jsonb, erstellt_am)
```

**Rollen:**
- **Admin:** alles (Autor der Plattform)
- **Lehrer:** gehört zu Schulen; legt Klassen an, sieht Ergebnisse nur der eigenen Klassen, setzt Freigaben
- **Schüler:** gehört zu Schule/Klassen; sieht nur eigene Ergebnisse
- **Kursteilnehmer:** keine Schule/Klasse nötig; Zugang über aktives Abo

Zugriffsrechte ausschließlich über **Row Level Security** in Postgres, nicht nur im Frontend.

---

## Regeln für die Entwicklung

1. **Git:** Kleine, sinnvolle Commits mit deutscher Commit-Message. Nie Secrets committen.
2. **Konfiguration:** Alles, was sich zwischen lokal und online unterscheidet (URLs, Keys, Domain),
   kommt aus Umgebungsvariablen. `.env` ist in `.gitignore`, `.env.example` wird gepflegt.
   Keine festen `localhost`-Adressen im Code.
3. **Datenbank (ab Phase 2):** Schemaänderungen nur über Migrationen
   (`supabase migration new <name>`), nie manuell im Dashboard. Testdaten in `supabase/seed.sql`.
4. **Datenschutz:** Schüler:innen sind meist minderjährig. So wenig personenbezogene Daten wie
   möglich (Datensparsamkeit), keine externen Tracker/Analytics, keine Google Fonts per CDN –
   Schriften lokal einbinden. Externe Bibliotheken lokal bündeln statt per CDN laden.
5. **Urheberrecht:** Keine Abbildungen aus Fachbüchern oder Normen veröffentlichen. Neue Grafiken
   selbst als SVG erstellen.
   - Abbildungen aus den Skripten (`unterlagen/`) werden beim Aufbereiten mit übernommen
     (`pdfimages`/`pdftoppm` aus Poppler).
   - Eigene Abbildungen des Autors → `public/bilder/<fach>/<kapitel>/…`
   - Alles, was aussieht, als stamme es aus einem Buch (Scans, Lehrbuch-Stil, Bildnummern wie
     „Bild 5.1“, fremde Beschriftungsstile) → `public/bilder-pruefen/<fach>/<kapitel>/…` und
     `<Abbildung … pruefen />`. Dieser Ordner ist nicht in Git, wird nach dem Build entfernt und
     nur im Entwicklungsmodus mit Warnhinweis angezeigt (im Build: Platzhalter).
   - Im Zweifel als `pruefen` markieren.
   - Ab der Migration in die Datenbank: `pruefen`-Bilder nur in den privaten Bucket, nie in `oeffentlich`.
     Beim Hochladen in der Autoren-App sind Alternativtext und die Bestätigung der Rechte Pflicht.
   - **OFFEN – vor dem Live-Betrieb mit fremden Autoren klären (Haftung für Uploads anderer):** Der
     Betreiber darf nicht für urheberrechtswidrige Inhalte haften, die andere Lehrer hochladen. Zu
     bedenken und rechtlich prüfen lassen (Anwalt, ggf. Wirtschaftskammer):
     - Nutzungsbedingungen für Autoren: Zusicherung, alle Rechte zu besitzen, und Freistellung des
       Betreibers von Ansprüchen Dritter. Zustimmung beim ersten Login protokollieren.
     - Pro Upload speichern, wer was wann hochgeladen und die Rechte bestätigt hat (`medien.hochgeladen_von`,
       `rechte_bestaetigt`, Zeitstempel). Löschen nur als Markierung, damit der Nachweis bleibt.
     - Meldefunktion („Inhalt melden“) auf der Lernseite und ein dokumentierter Ablauf, gemeldete Inhalte
       sofort zu sperren (Notice-and-Takedown, Host-Provider-Privileg nach ECG/DSA).
     - Achtung: Eine inhaltliche Prüfung durch den Admin vor der Freigabe kann dazu führen, dass der
       Betreiber sich die Inhalte „zu eigen macht“ und das Host-Provider-Privileg verliert → die Prüfung
       klar als fachliche Prüfung (Didaktik, Formeln) beschreiben, die Rechte bleiben beim Autor; die
       genaue Gestaltung von einem Anwalt bestätigen lassen.
     - Bei kommerziellem Betrieb (Abos) zusätzlich § 18c UrhG (Plattformen für geteilte Inhalte) prüfen.
     - Kommerzielle Nutzung von Inhalten der Kolleg:innen (z. B. von der HTL-Instanz) nur mit eingeräumten
       Nutzungsrechten – offene Punkte in `docs/instanzen.md`.
6. **Barrierefreiheit:** semantisches HTML, Tastaturbedienung, ausreichende Kontraste,
   Alternativtexte für Bilder.
7. **Qualität:** TypeScript strict, keine `any` ohne Begründung. Berechnungslogik mit Vitest
   testen. Vor Abschluss einer Aufgabe `npm run build` und `npm run test` ausführen.
8. **Einheiten & Zahlen:** Anzeige im österreichischen Format (Dezimalkomma, `Intl.NumberFormat('de-AT')`),
   SI-Einheiten, Formelzeichen nach üblicher HTL-Notation (F_A, M_b, σ, τ ...).
9. **Rechenwege (Theorie und Übungen):** Viele Schüler:innen tun sich mit der Mathematik schwer, deshalb
   jeden Schritt sichtbar machen:
   - Jede Umformung in eine eigene Zeile (`\begin{aligned} … \end{aligned}`, Gleichheitszeichen ausgerichtet),
     rechts daneben der Rechenschritt: `&= 0 && \mid + F \cdot a \\`, `\mid : l`, `\mid F_2 \text{ herausheben}`,
     `\mid \text{Klammer auflösen}`. Kein `\Rightarrow` mitten in einer Zeile.
   - Erst allgemein umformen, dann Zahlen einsetzen; Zwischenergebnisse (Produkte, Summen, Nenner) zeigen,
     Ergebnis in eigener Zeile.
   - Nicht mehrere Gleichungen mit `\qquad` nebeneinander, wenn die Zeile dadurch breit wird (Handy).
   - LaTeX in Inhaltsdateien nur mit dem Edit-/Write-Tool ändern, nicht mit `sed` oder Heredocs in der
     Bash (Backslashes und `$` werden dort verfälscht).
10. Bei Unklarheiten zu Inhalt oder Didaktik nachfragen statt raten.

---

## Befehle

```bash
npm install
npm run dev          # lokal: http://localhost:4321
npm run build        # Produktions-Build (muss fehlerfrei laufen)
npm run preview      # Build lokal ansehen
npm run test         # Vitest

# ab Phase 2 – Supabase-CLI 3.4.0 über scripts/supabase.sh (unter Windows automatisch in WSL/Ubuntu,
# dort laufen Docker Engine und Node; Studio: http://localhost:54323, Mails: http://localhost:54324)
npm run db:start     # lokale Supabase starten
npm run db:stop
npm run db:reset     # Migrationen + seed.sql neu einspielen (Testkonten *@lokal.test, siehe seed.sql)
npm run db:test      # RLS-Tests (supabase/tests/*.test.sql, pgTAP)
npm run import:inhalte [-- --trocken]   # Dateien aus apps/learn/src/content → Supabase (mehrfach ausführbar)
npm run unterlagen:holen [-- --trocken] [-- --id <id>]   # offene Unterlagen → unterlagen/eingang/<id>/
# Lernseite aus der Datenbank bauen: INHALTE_QUELLE=datenbank in der .env (Standard: dateien).
# Ergebnis ist seitengleich mit dem Build aus den Dateien (285 Seiten, geprüft am 02.12.2026).
npm run supabase -- migration new <name>
npm run supabase -- status   # URLs und lokale Schlüssel
npm run db:typen     # TypeScript-Typen aus dem Schema (packages/core/src/lib/database.types.ts) nach Migrationen
#   (entfernt die Kopfzeile „Automatisch erzeugt …“ – danach wieder einfügen)
npm run supabase -- migration up   # neue Migrationen einspielen, ohne die Datenbank zu leeren
# Neuer Rechner / nach git pull: npm install → .env aus .env.example (lokale Schlüssel: npm run supabase -- status)
#   → npm run db:start → npm run db:reset (oder migration up) → npm run import:inhalte
# WSL beendet sich im Leerlauf und stoppt damit Supabase → bei „fetch failed“ db:start erneut ausführen.
# db:test erwartet eine frische Datenbank (nach db:reset); danach Inhalte neu importieren.

# Autoren-App (http://localhost:4322, Anmeldung mit den Testkonten aus seed.sql)
npm run dev:autor
npm run build:autor
# Unter Git Bash findet Vitest seine Tests nicht (Laufwerksbuchstabe e: statt E:) → npm run test in PowerShell.

# ab Phase 4
stripe listen --forward-to localhost:4321/api/stripe/webhook
```

---

## Erste Aufgabe

1. Astro-Projekt mit TypeScript, Svelte, KaTeX und Vitest aufsetzen, Ordnerstruktur wie oben.
2. Content Collections mit Schemas für Fächer, Kapitel, Quizzes, Übungen anlegen.
3. Die drei Fächer anlegen, Startseite und Fachseiten bauen.
4. Ein Beispielkapitel „Auflagerreaktionen am Einfeldträger“ (Technische Mechanik) mit:
   - Theorieteil mit Formeln
   - Simulation `Balkenlager.svelte` (Last per Schieberegler verschieben/ändern → F_A, F_B live,
     Pfeile maßstäblich, Momentengleichung mit eingesetzten Werten)
   - Quiz mit 5 Fragen (verschiedene Typen)
   - 4 Übungsbeispiele mit Online-, Druck- und Lösungsansicht
5. Danach Ergebnis zusammenfassen und auf Feedback warten.
