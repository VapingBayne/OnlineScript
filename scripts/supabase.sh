#!/usr/bin/env bash
# Supabase-CLI in fester Version. Läuft unter Linux (WSL lokal, später auf dem Server).
# Unter Windows über `npm run supabase -- <befehl>` aufrufen (startet dieses Skript in WSL).
set -euo pipefail
cd "$(dirname "$0")/.."
exec npx --yes supabase@3.4.0 "$@"
