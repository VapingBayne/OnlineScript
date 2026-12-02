#!/usr/bin/env bash
# Sicherung von Datenbank und Dateien (Storage). Ab dem Live-Betrieb liegen die Inhalte NUR
# noch hier – regelmäßig ausführen (z. B. täglich per cron) und die Sicherung zusätzlich
# auf einen anderen Rechner kopieren.
#   0 3 * * * cd /opt/onlinescript && bash deploy/backup.sh >> /var/log/onlinescript-backup.log 2>&1
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; source deploy/.env; set +a

ZIEL="${BACKUP_DIR:-/var/backups/onlinescript}"
STAND="$(date +%Y-%m-%d_%H%M)"
mkdir -p "$ZIEL"

echo "▸ Datenbank → $ZIEL/datenbank-$STAND.sql.gz"
docker exec "${SUPABASE_DB_CONTAINER:-supabase-db}" pg_dump -U postgres --clean --if-exists postgres | gzip > "$ZIEL/datenbank-$STAND.sql.gz"

echo "▸ Dateien (Storage) → $ZIEL/dateien-$STAND.tar.gz"
tar -czf "$ZIEL/dateien-$STAND.tar.gz" -C "${SUPABASE_STORAGE_DIR:?SUPABASE_STORAGE_DIR in deploy/.env setzen}" .

echo "▸ Alte Sicherungen löschen (älter als ${BACKUP_TAGE:-30} Tage)"
find "$ZIEL" -name '*.gz' -mtime +"${BACKUP_TAGE:-30}" -delete

echo "✔ Sicherung fertig"
