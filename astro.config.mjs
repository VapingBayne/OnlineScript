// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import svelte from '@astrojs/svelte';
import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

const env = loadEnv(process.env.NODE_ENV ?? 'development', process.cwd(), '');

export default defineConfig({
  // Basis-URL kommt aus der Umgebung (keine festen Adressen im Code).
  site: env.PUBLIC_SITE_URL || undefined,
  integrations: [svelte(), mdx()],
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
