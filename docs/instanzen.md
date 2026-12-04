# Betrieb in zwei Instanzen

Stand: 04.12.2026 · Status: **Entscheidung festgehalten, einige Punkte offen**

## Entscheidung

Die Plattform läuft in **zwei voneinander unabhängigen Instanzen**:

| | Privat | HTL |
|---|---|---|
| Ort | eigener Server im Internet | KI-Server der Schule (Ubuntu, dort läuft bereits ein Gemma-Docker) |
| Erreichbarkeit | öffentlich | **nur im Schulnetz** |
| Anmeldung | wie bisher (Supabase Auth, E-Mail/Passwort) | **Active Directory** der Schule |
| Branding | OnlineScript | **eigenes Branding** (Name, Logo, Farben) |
| Schulstufen/-typen | alle (Volksschule bis HTL) | **nur die benötigten** (z. B. HTL) |

Jede Instanz ist eine vollständige Installation nach `deploy/README.md` mit eigener Supabase,
Autoren-App, Build-Dienst, Lernseite, eigener `deploy/.env` und eigener Sicherung.

## Code: Fork oder eine Codebasis?

**Tendenz: Fork** für die HTL-Instanz (noch nicht entschieden).

Damit Verbesserungen trotzdem leicht in beide Richtungen übernommen werden können:
- Instanzspezifisches (Branding, Anmeldeart, angebotene Schulstufen/-typen, Domains) möglichst über
  Konfiguration (`.env`, Stammdaten in der Datenbank, Theme-CSS) statt über Codeänderungen lösen.
  Dann bleibt der Fork nah am Hauptprojekt und `git merge` vom Hauptprojekt bleibt einfach.
- Die Schultypen sind bereits eine erweiterbare Tabelle (`schultypen`) → die HTL-Instanz legt nur die
  benötigten an, ohne Code zu ändern.

## Zu klären

### Technik

1. **Fork oder eine Codebasis mit Konfiguration?** (siehe oben)
2. **Inhalte zwischen den Instanzen:** noch offen. Abgleich (z. B. Export/Import freigegebener
   Bausteine, Aufgaben, Kurse, Medien) oder getrennte Pflege?
3. **Active-Directory-Anmeldung:** Wie wird das AD angebunden? Supabase Auth spricht OIDC/SAML, aber
   kein LDAP direkt. Klären mit der Schul-IT: Gibt es Microsoft Entra ID (Azure AD), ADFS oder einen
   anderen Identity-Provider? Welche Gruppen bestimmen die Rollen (Admin, Lehrer, Schüler)?
4. **HTTPS im Schulnetz:** Let's Encrypt geht ohne öffentliche Domain nicht → Zertifikat der Schule
   oder interne CA von Caddy (dann muss das Zertifikat auf den Geräten vertrauenswürdig sein).
   Interner Hostname/DNS-Eintrag durch die Schul-IT.
5. **HTL-Server:** Ressourcen (RAM, CPU, Platte) neben dem Gemma-Container ausreichend? Docker
   Compose vorhanden? Wer administriert, spielt Updates ein und macht Sicherungen?
6. **Branding konfigurierbar machen:** Name, Logo, Farben (und ggf. Footer/Impressum) je Instanz
   einstellbar statt fest im Code (aktuell steht „OnlineScript“ fest im Header).

### Recht und Organisation

7. **Datenschutz an der HTL:** Ab Phase 3 liegen Daten von (meist minderjährigen) Schüler:innen auf
   dem Schulserver. Verantwortlicher im Sinne der DSGVO ist dann vermutlich die Schule →
   Verarbeitungsverzeichnis, ggf. Datenschutz-Folgenabschätzung, Rolle des Autors (Auftragsverarbeiter?),
   Abstimmung mit Direktion/Schulerhalter. Klären, wenn es so weit ist.
8. **Nutzungsrechte an Skripten der Kolleg:innen:** Darf der Autor Inhalte, die Kolleg:innen auf der
   HTL-Instanz erstellen, **auch kommerziell** (private Instanz, Abo-Modell Phase 4) nutzen, weil er die
   Software zur Verfügung stellt? Ohne ausdrückliche Vereinbarung **nein** – die Rechte bleiben bei den
   Urheber:innen. In Österreich ist jede Lehrkraft Urheber:in ihrer Unterlagen, dem Dienstgeber (Staat)
   gehört daran nichts – das gilt für die Skripte des Autors ebenso wie für die der Kolleg:innen.
   Zu klären:
   - Nutzungsbedingungen, in denen Kolleg:innen dem Autor Nutzungsrechte einräumen (welche Inhalte,
     kommerziell ja/nein, Vergütung/Beteiligung, Namensnennung, Widerruf).
   - Freiwilligkeit: Zustimmung pro Inhalt bzw. pro Person, nachvollziehbar protokolliert.
   - Rechtlich prüfen lassen (Anwalt, ggf. Wirtschaftskammer, Personalvertretung/Bildungsdirektion),
     zusammen mit dem offenen Punkt „Haftung für Uploads anderer“ in `CLAUDE.md`.
