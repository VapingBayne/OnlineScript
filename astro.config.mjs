// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import svelte from '@astrojs/svelte';
import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

import { rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const env = loadEnv(process.env.NODE_ENV ?? 'development', process.cwd(), '');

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

export default defineConfig({
  // Basis-URL kommt aus der Umgebung (keine festen Adressen im Code).
  site: env.PUBLIC_SITE_URL || undefined,
  integrations: [svelte(), mdx(), pruefbilderEntfernen],
  vite: {
    // Rohunterlagen nicht beobachten (gehören nicht zur Seite)
    server: { watch: { ignored: ['**/unterlagen/**'] } },
  },
  markdown: {
    // Der Standard-Prozessor (Sätteri) kennt keine Formeln → unified mit remark-math/KaTeX.
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex],
    }),
  },
});
