// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import svelte from '@astrojs/svelte';
import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { katexOptionen, remarkBruecheGross } from '../../packages/core/src/lib/katex-optionen.ts';

import { readFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Eine gemeinsame .env im Projektordner (Monorepo-Wurzel) für alle Apps.
const ENV_DIR = fileURLToPath(new URL('../../', import.meta.url));
const env = loadEnv(process.env.NODE_ENV ?? 'development', ENV_DIR, '');

/**
 * Abbildungen unter public/bilder-pruefen/ (vermutlich aus Büchern) dürfen
 * nie veröffentlicht werden: nach dem Build aus dem Ausgabeordner entfernen.
 * @type {import('astro').AstroIntegration}
 */
const pruefbilderEntfernen = {
  name: 'pruefbilder-entfernen',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      await rm(new URL('bilder-pruefen/', dir), { recursive: true, force: true });
      logger.info(`bilder-pruefen/ aus ${fileURLToPath(dir)} entfernt`);
    },
  },
};

/**
 * Dateitypen des Pagefind-Index (für die Auslieferung im Entwicklungsmodus)
 * @type {Record<string, string>}
 */
const PAGEFIND_TYPEN = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
};

/**
 * Volltextsuche mit Pagefind: Nach dem Build wird aus den fertigen HTML-Seiten ein
 * statischer Suchindex nach dist/pagefind/ geschrieben (läuft komplett im Browser,
 * kein externer Dienst). Im Entwicklungsmodus wird der Index des letzten Builds
 * ausgeliefert, falls vorhanden.
 * @type {import('astro').AstroIntegration}
 */
const suchindex = (() => {
  /** @type {URL | undefined} */
  let ausgabe;
  return {
    name: 'suchindex',
    hooks: {
      'astro:config:done': ({ config }) => {
        ausgabe = config.outDir;
      },
      'astro:build:done': async ({ dir, logger }) => {
        const pagefind = await import('pagefind');
        const { index, errors } = await pagefind.createIndex({
          forceLanguage: 'de',
          // Formeln (KaTeX-Markup), Simulationen und Navigationselemente nicht indizieren
          excludeSelectors: ['.katex', '.simulation', '.toc', '.abschluss', 'figure.pruefen'],
        });
        if (!index) throw new Error(`Pagefind: ${errors.join(', ')}`);
        const { page_count } = await index.addDirectory({ path: fileURLToPath(dir) });
        await index.writeFiles({ outputPath: fileURLToPath(new URL('pagefind/', dir)) });
        await pagefind.close();
        logger.info(`Suchindex mit ${page_count} Seiten erstellt`);
      },
      'astro:server:setup': ({ server }) => {
        server.middlewares.use(async (req, res, next) => {
          const url = (req.url ?? '').split('?')[0];
          const i = url.indexOf('/pagefind/');
          if (i < 0 || !ausgabe) return next();
          const datei = decodeURIComponent(url.slice(i + '/pagefind/'.length));
          if (datei.includes('..')) return next();
          try {
            const inhalt = await readFile(new URL(`pagefind/${datei}`, ausgabe));
            const endung = datei.slice(datei.lastIndexOf('.'));
            res.setHeader('Content-Type', PAGEFIND_TYPEN[endung] ?? 'application/octet-stream');
            res.end(inhalt);
          } catch {
            res.statusCode = 404;
            res.end();
          }
        });
      },
    },
  };
})();

export default defineConfig({
  // Basis-URL kommt aus der Umgebung (keine festen Adressen im Code).
  site: env.PUBLIC_SITE_URL || undefined,
  integrations: [svelte(), mdx(), pruefbilderEntfernen, suchindex],
  vite: {
    envDir: ENV_DIR,
    // Rohunterlagen nicht beobachten (gehören nicht zur Seite)
    server: { watch: { ignored: ['**/unterlagen/**'] } },
  },
  markdown: {
    // Der Standard-Prozessor (Sätteri) kennt keine Formeln → unified mit remark-math/KaTeX.
    processor: unified({
      remarkPlugins: [remarkMath, remarkBruecheGross],
      rehypePlugins: [[rehypeKatex, katexOptionen()]],
    }),
  },
});
