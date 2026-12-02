/**
 * Startet die Supabase-CLI plattformunabhängig:
 * - unter Windows in WSL (Docker läuft dort, siehe CLAUDE.md),
 * - unter Linux/macOS direkt.
 *
 * Aufruf: npm run supabase -- start | stop | status | db reset | migration new <name> …
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const skript = 'scripts/supabase.sh';
const wurzel = fileURLToPath(new URL('..', import.meta.url));

const ergebnis =
  process.platform === 'win32'
    ? spawnSync('wsl.exe', ['bash', skript, ...args], { cwd: wurzel, stdio: 'inherit' })
    : spawnSync('bash', [skript, ...args], { cwd: wurzel, stdio: 'inherit' });

if (ergebnis.error) {
  console.error(
    process.platform === 'win32'
      ? 'WSL konnte nicht gestartet werden. Ist Ubuntu (WSL 2) mit Docker eingerichtet?'
      : 'bash konnte nicht gestartet werden.',
    ergebnis.error.message,
  );
  process.exit(1);
}
process.exit(ergebnis.status ?? 1);
