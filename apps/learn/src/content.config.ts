import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import {
  fachSchema,
  kapitelSchema,
  quizSchema,
  uebungenSchema,
  unterkapitelSchema,
} from '@core/schemas/inhalte';
import { bloeckeSchema } from '@core/schemas/bloecke';
import { datenbankLoader } from '@/lib/database-loader';

// Die Schemas liegen in packages/core (gemeinsam mit Autoren-App und Datenbank-Import).
//
// Quelle der Inhalte (INHALTE_QUELLE in der .env):
//   dateien   – src/content (Standard, bis die Umstellung abgeschlossen ist)
//   datenbank – Supabase (freigegebene Inhalte; siehe src/lib/database-loader.ts)
const quelle =
  (import.meta.env as Record<string, string | undefined>).INHALTE_QUELLE ?? process.env.INHALTE_QUELLE ?? 'dateien';
const ausDatenbank = quelle === 'datenbank';

// Unterkapitel aus der Datenbank bringen ihre Inhaltsblöcke mit (statt eines MDX-Körpers)
const unterkapitelMitBloecken = unterkapitelSchema.extend({ bloecke: bloeckeSchema.optional() });

const faecher = defineCollection({
  // src/content/subjects/<fach>.yaml
  loader: ausDatenbank ? datenbankLoader('faecher') : glob({ pattern: '*.{yaml,yml}', base: './src/content/subjects' }),
  schema: fachSchema,
});

const kapitel = defineCollection({
  // src/content/chapters/<fach>/<nr>-<kapitel>/kapitel.yaml
  loader: ausDatenbank
    ? datenbankLoader('kapitel')
    : glob({ pattern: '*/*/kapitel.{yaml,yml}', base: './src/content/chapters' }),
  schema: kapitelSchema,
});

const unterkapitel = defineCollection({
  // src/content/chapters/<fach>/<nr>-<kapitel>/<nr>-<unterkapitel>.mdx
  loader: ausDatenbank ? datenbankLoader('unterkapitel') : glob({ pattern: '*/*/*.mdx', base: './src/content/chapters' }),
  schema: unterkapitelMitBloecken,
});

const quizzes = defineCollection({
  // src/content/quizzes/<fach>/<kapitel>/<unterkapitel>.yaml
  loader: ausDatenbank ? datenbankLoader('quizzes') : glob({ pattern: '*/*/*.{yaml,yml}', base: './src/content/quizzes' }),
  schema: quizSchema,
});

const uebungen = defineCollection({
  // src/content/exercises/<fach>/<kapitel>/<unterkapitel>.yaml
  loader: ausDatenbank
    ? datenbankLoader('uebungen')
    : glob({ pattern: '*/*/*.{yaml,yml}', base: './src/content/exercises' }),
  schema: uebungenSchema,
});

export const collections = { faecher, kapitel, unterkapitel, quizzes, uebungen };
