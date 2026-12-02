#!/usr/bin/env bash
# Update auf dem Server: neuen Stand von GitHub holen, Datenbank-Migrationen einspielen,
# Image neu bauen und Dienste neu starten. Aufruf im Projektordner: bash deploy/update.sh
set -euo pipefail
cd "$(dirname "$0")/.."

echo "▸ Neuen Stand holen"
git pull --ff-only

echo "▸ Datenbank sichern (vor den Migrationen)"
bash deploy/backup.sh

echo "▸ Migrationen einspielen"
# DB_URL steht in deploy/.env, z. B. postgres://postgres:<passwort>@localhost:5432/postgres
set -a; source deploy/.env; set +a
npx --yes supabase@3.4.0 db push --db-url "$DB_URL"

echo "▸ Dienste bauen und neu starten"
cd deploy
docker compose up -d --build

echo "✔ Fertig. Die Lernseite wird im Hintergrund neu gebaut (Status: docker compose logs -f build)."
