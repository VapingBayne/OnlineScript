import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import {
  fachSchema,
  kapitelSchema,
  quizSchema,
  uebungenSchema,
  unterkapitelSchema,
} from '@kern/schemas/inhalte';

// Die Schemas liegen in packages/kern (gemeinsam mit Autoren-App und Datenbank-Import).

// src/content/faecher/<fach>.yaml
const faecher = defineCollection({
  loader: glob({ pattern: '*.{yaml,yml}', base: './src/content/faecher' }),
  schema: fachSchema,
});

// src/content/kapitel/<fach>/<nr>-<kapitel>/kapitel.yaml
const kapitel = defineCollection({
  loader: glob({ pattern: '*/*/kapitel.{yaml,yml}', base: './src/content/kapitel' }),
  schema: kapitelSchema,
});

// src/content/kapitel/<fach>/<nr>-<kapitel>/<nr>-<unterkapitel>.mdx
const unterkapitel = defineCollection({
  loader: glob({ pattern: '*/*/*.mdx', base: './src/content/kapitel' }),
  schema: unterkapitelSchema,
});

// src/content/quizzes/<fach>/<kapitel>/<unterkapitel>.yaml
const quizzes = defineCollection({
  loader: glob({ pattern: '*/*/*.{yaml,yml}', base: './src/content/quizzes' }),
  schema: quizSchema,
});

// src/content/uebungen/<fach>/<kapitel>/<unterkapitel>.yaml
const uebungen = defineCollection({
  loader: glob({ pattern: '*/*/*.{yaml,yml}', base: './src/content/uebungen' }),
  schema: uebungenSchema,
});

export const collections = { faecher, kapitel, unterkapitel, quizzes, uebungen };
