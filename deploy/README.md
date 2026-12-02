# Betrieb auf dem eigenen Server

Alles läuft mit Docker auf einem Linux-Server (z. B. Ubuntu 24.04 bei Hetzner, netcup o. Ä.,
Standort EU, mind. 4 GB RAM, 2 vCPU, 40 GB SSD).

```
Internet ──► Caddy (HTTPS, automatisch)
               ├─ lernen.<domain>  → Lernseite (statische Dateien)
               ├─ autor.<domain>   → Autoren-App (Node, Port 4322)
               └─ api.<domain>     → Supabase-API (Auth-Links, Dateien)
Autoren-App ──► Build-Dienst (nach Freigabe) ──► baut Lernseite aus der Datenbank neu
Supabase (offizielle Docker-Installation): Postgres, Auth, Storage, Studio (nur intern)
```

## 1. Server vorbereiten (einmalig)

```bash
# Docker installieren (offizielle Anleitung: https://docs.docker.com/engine/install/ubuntu/)
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER   # danach neu anmelden
sudo apt install -y git nodejs npm   # Node nur für die Supabase-CLI (Migrationen)
```

DNS: `lernen.`, `autor.` und `api.<domain>` als A-Einträge auf die IP des Servers.
Firewall: nur 22 (SSH), 80 und 443 öffnen – **nicht** 5432, 8000 oder 3000 (Studio).

## 2. Supabase installieren (einmalig)

Offizielle Anleitung: <https://supabase.com/docs/guides/self-hosting/docker>

```bash
sudo mkdir -p /opt/supabase && sudo chown $USER /opt/supabase
git clone --depth 1 https://github.com/supabase/supabase /opt/supabase/repo
cp -r /opt/supabase/repo/docker /opt/supabase/docker && cd /opt/supabase/docker
cp .env.example .env
```

In `/opt/supabase/docker/.env` **alle** Geheimnisse neu setzen (Anleitung oben: `POSTGRES_PASSWORD`,
`JWT_SECRET`, `ANON_KEY`, `SERVICE_ROLE_KEY`, `DASHBOARD_PASSWORD` …) und außerdem:

| Variable | Wert |
|---|---|
| `SITE_URL` | `https://autor.<domain>` |
| `ADDITIONAL_REDIRECT_URLS` | `https://autor.<domain>/**` |
| `API_EXTERNAL_URL`, `SUPABASE_PUBLIC_URL` | `https://api.<domain>` |
| `ENABLE_EMAIL_SIGNUP` | `true` (neue Konten sind erst nach Freischaltung durch den Admin Autoren) |
| `ENABLE_EMAIL_AUTOCONFIRM` | `false` |
| `SMTP_*` | Zugang eines Mail-Anbieters (für Bestätigung und „Passwort vergessen“) |
| `GOTRUE_PASSWORD_MIN_LENGTH` | `10` (in `docker-compose.yml` beim Dienst `auth` ergänzen) |

Die Ports von Kong (8000) und Postgres (5432) in der Supabase-`docker-compose.yml` nur an
`127.0.0.1` binden (z. B. `"127.0.0.1:8000:8000"`), damit sie nicht öffentlich erreichbar sind.

```bash
docker compose up -d     # Netzwerk heißt danach „supabase_default“
```

## 3. Plattform installieren (einmalig)

```bash
sudo mkdir -p /opt/onlinescript && sudo chown $USER /opt/onlinescript
git clone https://github.com/<konto>/OnlineScript.git /opt/onlinescript
cd /opt/onlinescript
cp deploy/.env.example deploy/.env && nano deploy/.env   # Domains, Schlüssel, Token eintragen

# Datenbankschema einspielen (Migrationen aus supabase/migrations)
set -a; source deploy/.env; set +a
npx --yes supabase@3.4.0 db push --db-url "$DB_URL"

# Dienste starten (baut das Image, startet Autoren-App, Build-Dienst und Caddy)
cd deploy && docker compose up -d --build
```

### Ersten Admin anlegen

1. Unter `https://autor.<domain>/registrieren` ein Konto anlegen und die E-Mail bestätigen.
2. Rolle setzen (einmalig direkt in der Datenbank, danach über die Seite „Benutzer“):

```bash
docker exec -it supabase-db psql -U postgres -c \
  "update public.profile set rolle = 'admin' where id = (select id from auth.users where email = 'DEINE@ADRESSE');"
```

### Inhalte übernehmen (einmalig)

Vom eigenen Rechner aus (mit SSH-Tunnel zur Supabase-API des Servers):

```bash
ssh -L 8000:127.0.0.1:8000 benutzer@server
# zweites Terminal, im Projektordner – .env vorübergehend auf den Server zeigen lassen:
#   PUBLIC_SUPABASE_URL=http://localhost:8000, SUPABASE_SECRET_KEY=<SERVICE_ROLE_KEY des Servers>
npm run import:inhalte
```

Danach entstehen Inhalte nur noch in der Autoren-App.

## 4. Updates

Lokal entwickeln → `git push` → auf dem Server:

```bash
cd /opt/onlinescript && bash deploy/update.sh
```

Das Skript sichert die Datenbank, holt den neuen Stand, spielt Migrationen ein, baut das Image
neu und startet die Dienste. Die Lernseite wird danach automatisch neu gebaut.

## 5. Sicherung

```bash
bash deploy/backup.sh          # Datenbank + Dateien nach /var/backups/onlinescript
crontab -e                     # täglich um 3 Uhr:
# 0 3 * * * cd /opt/onlinescript && bash deploy/backup.sh >> /var/log/onlinescript-backup.log 2>&1
```

Die Sicherungen zusätzlich regelmäßig auf einen anderen Rechner kopieren (z. B. `rsync`).
Wiederherstellen: `gunzip -c datenbank-….sql.gz | docker exec -i supabase-db psql -U postgres`
und das Datei-Archiv in den Storage-Ordner entpacken.

## Nützliche Befehle

```bash
cd /opt/onlinescript/deploy
docker compose ps                    # läuft alles?
docker compose logs -f autor         # Protokoll der Autoren-App
docker compose logs -f build         # Protokoll des Build-Dienstes
docker compose exec build sh -c 'wget -qO- --header "Authorization: Bearer $BUILD_HOOK_TOKEN" http://localhost:8787/status'
# Supabase Studio nur über SSH-Tunnel öffnen:
ssh -L 3000:127.0.0.1:3000 benutzer@server   # dann http://localhost:3000
```
