/**
 * Build-Dienst: baut die Lernseite aus der Datenbank neu, wenn die Autoren-App das nach einer
 * Freigabe anfordert (POST /build mit Bearer-Token). Ohne Abhängigkeiten, nur Node.
 *
 * - Läuft gerade ein Build, wird genau ein weiterer vorgemerkt (mehrere Freigaben → ein Neubau).
 * - Das Ergebnis wird in einen neuen Ordner kopiert und dann per Symlink-Tausch aktiviert
 *   (Caddy liefert immer eine vollständige Version aus, nie eine halbfertige).
 * - GET /status liefert den Zustand und das Ende des letzten Protokolls.
 */
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { cp, mkdir, readdir, rename, rm, symlink, readlink } from 'node:fs/promises';
import path from 'node:path';

const PORT = Number(process.env.BUILD_PORT ?? 8787);
const TOKEN = process.env.BUILD_HOOK_TOKEN ?? '';
const REPO = process.env.REPO_DIR ?? '/app';
const ZIEL = process.env.SITE_DIR ?? '/srv/lernseite';
const BEHALTEN = 3; // so viele ältere Stände bleiben für ein schnelles Zurück liegen

if (!TOKEN) {
  console.error('BUILD_HOOK_TOKEN fehlt – ohne Token startet der Build-Dienst nicht.');
  process.exit(1);
}

const zustand = { laeuft: false, vorgemerkt: false, letzter: null, protokoll: '' };

function ausfuehren(befehl, args, cwd) {
  return new Promise((resolve, reject) => {
    const p = spawn(befehl, args, { cwd, env: { ...process.env, INHALTE_QUELLE: 'datenbank' }, stdio: ['ignore', 'pipe', 'pipe'] });
    const merken = (d) => {
      zustand.protokoll = (zustand.protokoll + d.toString()).slice(-20_000);
    };
    p.stdout.on('data', merken);
    p.stderr.on('data', merken);
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${befehl} ${args.join(' ')} → Exit-Code ${code}`))));
  });
}

async function aktivieren(dist) {
  await mkdir(ZIEL, { recursive: true });
  const name = `stand-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  await cp(dist, path.join(ZIEL, name), { recursive: true });
  // Symlink „aktuell“ atomar austauschen
  const tmp = path.join(ZIEL, `aktuell-${process.pid}`);
  await rm(tmp, { force: true });
  await symlink(name, tmp);
  await rename(tmp, path.join(ZIEL, 'aktuell'));
  // ältere Stände aufräumen
  const aktiv = await readlink(path.join(ZIEL, 'aktuell'));
  const staende = (await readdir(ZIEL)).filter((n) => n.startsWith('stand-') && n !== aktiv).sort();
  for (const alt of staende.slice(0, Math.max(0, staende.length - BEHALTEN))) {
    await rm(path.join(ZIEL, alt), { recursive: true, force: true });
  }
  return name;
}

async function bauen() {
  if (zustand.laeuft) {
    zustand.vorgemerkt = true;
    return;
  }
  zustand.laeuft = true;
  zustand.protokoll = '';
  const start = Date.now();
  try {
    const lernseite = path.join(REPO, 'apps/learn');
    await ausfuehren('npx', ['astro', 'build'], lernseite);
    const stand = await aktivieren(path.join(lernseite, 'dist'));
    zustand.letzter = { ok: true, stand, sekunden: Math.round((Date.now() - start) / 1000), am: new Date().toISOString() };
    console.log(`Build fertig: ${stand}`);
  } catch (e) {
    zustand.letzter = { ok: false, fehler: e.message, am: new Date().toISOString() };
    console.error(`Build fehlgeschlagen: ${e.message}`);
  } finally {
    zustand.laeuft = false;
    if (zustand.vorgemerkt) {
      zustand.vorgemerkt = false;
      void bauen();
    }
  }
}

createServer((req, res) => {
  const antwort = (status, daten) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(daten));
  };
  if ((req.headers.authorization ?? '') !== `Bearer ${TOKEN}`) return antwort(401, { fehler: 'nicht berechtigt' });
  if (req.method === 'POST' && req.url === '/build') {
    void bauen();
    return antwort(202, { angenommen: true, laeuft: zustand.laeuft, vorgemerkt: zustand.vorgemerkt });
  }
  if (req.method === 'GET' && req.url === '/status') {
    return antwort(200, { ...zustand, protokoll: zustand.protokoll.slice(-4000) });
  }
  antwort(404, { fehler: 'unbekannt' });
}).listen(PORT, () => console.log(`Build-Dienst auf Port ${PORT}`));

// beim Start einmal bauen, damit nach einem Update sofort eine aktuelle Seite da ist
if (process.env.BUILD_BEIM_START !== 'nein') void bauen();
