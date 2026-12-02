import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import {
  fachSchema,
  kapitelSchema,
  quizSchema,
  uebungenSchema,
  unterkapitelSchema,
} from '@core/schemas/inhalte';

// Die Schemas liegen in packages/core (gemeinsam mit Autoren-App und Datenbank-Import).

// src/content/subjects/<fach>.yaml
const faecher = defineCollection({
  loader: glob({ pattern: '*.{yaml,yml}', base: './src/content/subjects' }),
  schema: fachSchema,
});

// src/content/chapters/<fach>/<nr>-<kapitel>/kapitel.yaml
const kapitel = defineCollection({
  loader: glob({ pattern: '*/*/kapitel.{yaml,yml}', base: './src/content/chapters' }),
  schema: kapitelSchema,
});

// src/content/chapters/<fach>/<nr>-<kapitel>/<nr>-<unterkapitel>.mdx
const unterkapitel = defineCollection({
  loader: glob({ pattern: '*/*/*.mdx', base: './src/content/chapters' }),
  schema: unterkapitelSchema,
});

// src/content/quizzes/<fach>/<kapitel>/<unterkapitel>.yaml
const quizzes = defineCollection({
  loader: glob({ pattern: '*/*/*.{yaml,yml}', base: './src/content/quizzes' }),
  schema: quizSchema,
});

// src/content/exercises/<fach>/<kapitel>/<unterkapitel>.yaml
const uebungen = defineCollection({
  loader: glob({ pattern: '*/*/*.{yaml,yml}', base: './src/content/exercises' }),
  schema: uebungenSchema,
});

export const collections = { faecher, kapitel, unterkapitel, quizzes, uebungen };
