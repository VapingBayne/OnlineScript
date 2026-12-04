# Import von Unterlagen (PDF, Word …) im Live-Betrieb – Anforderung

Stand: 04.12.2026 · Status: **Anforderung festgehalten, Umsetzung noch offen**

## Problem

Viele Kolleg:innen werden den Block-Editor nicht nutzen: Ein PDF hochzuladen ist für sie viel einfacher,
als einen Baustein Block für Block aufzubauen. Bisher gibt es nur den Umweg über die Hilfeseite
„Formeln und Text“ (Text in eine externe KI kopieren, Ergebnis zurück in den Editor kopieren).

## Ziel

In der Autoren-App Unterlagen **hochladen** und daraus automatisch einen **Baustein-Entwurf** erzeugen –
so wie die Skripte des Autors aus `unterlagen/` aufbereitet und importiert wurden:

1. Lehrer:in lädt eine Datei hoch (zuerst PDF, später ggf. Word/OneNote-Export) und wählt Fach und
   Metadaten.
2. Der Server zerlegt die Datei: Text, Formeln, Tabellen, Abbildungen (Poppler: `pdftotext`,
   `pdfimages`/`pdftoppm`).
3. Ein Sprachmodell wandelt den Text in Blöcke um (Text mit KaTeX-Formeln, Merksätze, Beispiele,
   Tabellen; Rechenwege Schritt für Schritt), nach denselben Regeln wie `apps/author/src/lib/help/ki-anleitung.md`.
   Optional schlägt es Quizfragen und Übungsaufgaben (Aufgabenpool) vor.
4. Ergebnis ist ein **Entwurf**, den die Lehrkraft in der gewohnten Vorschau ansieht, bei Bedarf im
   Editor korrigiert und dann wie jeden Baustein **einreicht** (Prüfung und Freigabe durch den Admin bleiben).

Stufe 0 (ohne KI, sofort möglich): PDF als Baustein mit einem `download`-Block veröffentlichen.
Der Block-Typ existiert bereits; braucht nur einen vereinfachten Ablauf „PDF hochladen und fertig“.

## Zwischenlösung (nächster Schritt): Admin-Upload, Aufbereitung am Entwicklungsrechner

Beschlossen am 04.12.2026. **Umgesetzt: Punkte 1–3** (Migration `20261204140000_unterlagen.sql`, Seite
`/unterlagen`, `npm run unterlagen:holen`); offen: Punkt 5 (Import).
**Änderung 04.12.2026:** Die Lehrkräfte laden ihre Unterlagen selbst hoch (Migration
`20261204220000_unterlagen_selbst_hochladen.sql`): Urheber:in = wer hochlädt, sieht nur die eigenen; der
Admin sieht alle und setzt den Status. Das Einverständnis (Nutzung durch die Schule zeitlich unbegrenzt,
auch nach Ausscheiden oder Schulwechsel, keine entgeltliche Weitergabe) wird mit seiner Fassung gespeichert.
Die Felder Urheber:in/Name im Formular entfallen; alte Einträge behalten `urheber_name`. Für PDFs von Kolleg:innen, bevor die automatische
Umwandlung existiert. Gleicher Weg wie bei den eigenen Skripten, nur mit Upload in der Autoren-App.

1. **Migration `unterlagen`** (nur Admin, RLS): `titel`, `fach_id`, Urheber:in (`profil_id` oder
   freier Name, falls noch kein Konto), Ziel-Kurs (`kurs_id` oder „neuer Kurs aus dem Fach“),
   `einverstaendnis` (Häkchen: Urheber:in ist mit der Veröffentlichung einverstanden) + Notiz,
   Dateipfad im **privaten** Bucket, `status` (`offen | in_arbeit | uebernommen | verworfen`),
   `hochgeladen_von`, Zeitstempel.
2. **Seite „Unterlagen“** in der Autoren-App (Admin-Navigation): PDF hochladen mit Fach, Urheber:in und
   Feld **„In Kurs“** (bestehender Kurs oder „neuer Kurs aus dem Fach“); Liste mit Status, Download.
3. **Skript `npm run unterlagen:holen`**: lädt offene PDFs nach `unterlagen/eingang/<id>/` (mit
   `info.json`: Fach, Urheber:in, Kurs) und setzt den Status auf `in_arbeit`. `unterlagen/` ist nicht in Git.
4. **Aufbereiten mit Claude** am Entwicklungsrechner in das bestehende Dateiformat unter
   `unterlagen/aufbereitet/<id>/` (Kapitel → `kapitel.yaml`, Themen → MDX, Quiz/Übungen → YAML).
   Große Skripte **Kapitel für Kapitel**; Jahrgang fragen, nicht raten; Abbildungen immer `pruefen`.
5. **Import erweitern** (`scripts/migration/import-content.ts`):
   - `--quelle <ordner>` statt `apps/learn/src/content`
   - Eigentümer der Bausteine/Aufgaben = Urheber:in (nicht der erste Admin), Kurs gehört dem Admin
   - immer Status **entwurf** → normale Prüfung und Freigabe
   - an bestehenden Kurs **anhängen**, nichts überschreiben; mehrfach ausführbar ohne Duplikate
   - danach Status der Unterlage auf `uebernommen` setzen

Zuordnung bei einem ganzen Fach in einem PDF: Skript → (offizieller) Kurs, Kapitel → Abschnitte
mit Jahrgang, Unterkapitel/Themen → Bausteine, Übungsbeispiele → Aufgaben. Ein Kurs kann Bausteine
mehrerer Urheber:innen enthalten.

## Rahmenbedingungen

- **Urheberrecht:** Abbildungen aus hochgeladenen Unterlagen werden immer als `pruefen` übernommen
  (privater Bucket), bis die Lehrkraft die Rechte bestätigt bzw. sie neu gezeichnet sind. Die
  Rechtebestätigung beim Hochladen ist Pflicht wie beim Medien-Upload.
- **Datenschutz:** Unterlagen dürfen nur an ein Sprachmodell gehen, dessen Betrieb geklärt ist.
  - HTL-Instanz: lokales Modell auf dem KI-Server der Schule (dort läuft bereits Gemma) – Daten
    verlassen die Schule nicht.
  - Private Instanz: lokales Modell oder externer Dienst (z. B. Claude-API) – Entscheidung offen.
  - Anbindung daher **konfigurierbar** über Umgebungsvariablen (Endpunkt, Modell, Schlüssel), am besten
    über eine OpenAI-kompatible Schnittstelle, die auch lokale Server (Ollama, vLLM …) anbieten.
- **Lange Laufzeit:** Die Umwandlung dauert Sekunden bis Minuten → als Hintergrundauftrag mit
  Statusanzeige („wird umgewandelt …“), nicht im Request.
- **Qualität prüfen:** Formeln und Rechenwege aus der automatischen Umwandlung sind fehleranfällig →
  Vorschau mit Hinweisen auf unsichere Stellen, Original-PDF im Entwurf zum Vergleichen verfügbar.
- Bestehender Code wird wiederverwendet: Block-Schema (`bloecke.ts`), Medien-Upload,
  `scripts/migration/mdx-to-blocks.ts` (Markdown → Blöcke).

## Offene Fragen

- Welche Formate außer PDF (Word, PowerPoint, OneNote-Export, Fotos/Scans → OCR)?
- Welches Modell für die private Instanz? Reicht Gemma auf dem HTL-Server für Formeln/LaTeX in
  ausreichender Qualität (Probelauf mit echten Skripten)?
- Ein PDF = ein Baustein, oder ein ganzes Skript automatisch in mehrere Bausteine/Kurs-Abschnitte teilen?
- Quiz- und Übungsvorschläge gleich mit erzeugen oder erst in einer späteren Ausbaustufe?
- Zeitpunkt: noch in Phase 2 (vor dem Live-Betrieb mit Kolleg:innen) oder danach?
