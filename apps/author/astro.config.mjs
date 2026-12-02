// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import node from '@astrojs/node';
import svelte from '@astrojs/svelte';
import { fileURLToPath } from 'node:url';

// Eine gemeinsame .env im Projektordner (Monorepo-Wurzel) für alle Apps.
const ENV_DIR = fileURLToPath(new URL('../../', import.meta.url));
const env = loadEnv(process.env.NODE_ENV ?? 'development', ENV_DIR, '');

/**
 * Autoren-App: läuft als eigener Node-Server (selbst betreibbar, kein Hoster-spezifischer Code).
 * Alle Seiten werden serverseitig mit der Sitzung des angemeldeten Lehrers gerendert;
 * Zugriffsrechte prüft die Datenbank (Row Level Security).
 */
export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  site: env.AUTOR_SITE_URL || undefined,
  server: { port: Number(env.AUTOR_PORT || 4322), host: env.AUTOR_HOST || 'localhost' },
  integrations: [svelte()],
  security: {
    checkOrigin: true,
    // hinter Caddy (Reverse Proxy): X-Forwarded-Host/-Proto nur für die eigene Adresse vertrauen
    allowedDomains: env.AUTOR_SITE_URL
      ? [{ hostname: new URL(env.AUTOR_SITE_URL).hostname, protocol: new URL(env.AUTOR_SITE_URL).protocol.replace(':', '') }]
      : [],
  },
  vite: {
    envDir: ENV_DIR,
  },
});
