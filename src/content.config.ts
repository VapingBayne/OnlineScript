import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Nur Kleinbuchstaben, Ziffern und Bindestriche (keine Umlaute: ue, ae, oe, ss).');

const text = z.string().trim().min(1, 'Darf nicht leer sein.');

// ---------------------------------------------------------------- Fächer
const faecher = defineCollection({
  loader: glob({ pattern: '*.{yaml,yml}', base: './src/content/faecher' }),
  schema: z.object({
    titel: text,
    kurztitel: text.optional(),
    beschreibung: text,
    reihenfolge: z.number().int(),
    farbe: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Farbe als Hex-Wert, z. B. "#1f6fb2".'),
  }),
});

// ---------------------------------------------------------------- Kapitel
// src/content/kapitel/<fach>/<nr>-<kapitel>/kapitel.yaml
const kapitel = defineCollection({
  loader: glob({ pattern: '*/*/kapitel.{yaml,yml}', base: './src/content/kapitel' }),
  schema: z.object({
    titel: text,
    nummer: z.number().int().positive(),
    jahrgang: z.number().int().min(1).max(5),
    lehrplanbezug: text.optional(),
    beschreibung: text.optional(),
  }),
});

// ---------------------------------------------------------------- Unterkapitel
// src/content/kapitel/<fach>/<nr>-<kapitel>/<nr>-<unterkapitel>.mdx
const unterkapitel = defineCollection({
  loader: glob({ pattern: '*/*/*.mdx', base: './src/content/kapitel' }),
  schema: z.object({
    titel: text,
    nummer: z.number().int().positive(),
    lernziele: z.array(text).min(1, 'Mindestens ein Lernziel angeben.'),
    dauer_min: z.number().int().positive().optional(),
    status: z.enum(['entwurf', 'fertig']),
  }),
});

// ---------------------------------------------------------------- Quizzes
const frageBasis = {
  frage: text,
  erklaerung: text.optional(),
  punkte: z.number().positive().optional(),
};

const frage = z.discriminatedUnion('typ', [
  z.object({
    typ: z.literal('einfachauswahl'),
    ...frageBasis,
    antworten: z.array(text).min(2, 'Mindestens zwei Antworten angeben.'),
    richtig: z.number().int().min(0),
  }),
  z.object({
    typ: z.literal('mehrfachauswahl'),
    ...frageBasis,
    antworten: z.array(text).min(2, 'Mindestens zwei Antworten angeben.'),
    richtig: z.array(z.number().int().min(0)).min(1, 'Mindestens eine richtige Antwort angeben.'),
  }),
  z.object({
    typ: z.literal('zahl'),
    ...frageBasis,
    richtig: z.number(),
    toleranz: z.number().min(0).max(1).optional(),
    einheit: z.string().optional(),
  }),
  z.object({
    typ: z.literal('wahrfalsch'),
    ...frageBasis,
    richtig: z.boolean(),
  }),
  z.object({
    typ: z.literal('zuordnung'),
    ...frageBasis,
    paare: z.array(z.object({ links: text, rechts: text })).min(2, 'Mindestens zwei Paare angeben.'),
  }),
]);

// src/content/quizzes/<fach>/<kapitel>/<unterkapitel>.yaml
const quizzes = defineCollection({
  loader: glob({ pattern: '*/*/*.{yaml,yml}', base: './src/content/quizzes' }),
  schema: z
    .object({
      bestehensgrenze: z.number().min(0).max(1).default(0.7),
      mischen: z.boolean().default(false),
      fragen: z.array(frage).min(1),
    })
    .superRefine((quiz, ctx) => {
      quiz.fragen.forEach((f, i) => {
        const pfad = ['fragen', i, 'richtig'];
        if (f.typ === 'einfachauswahl' && f.richtig >= f.antworten.length) {
          ctx.addIssue({
            code: 'custom',
            path: pfad,
            message: `Frage ${i + 1}: „richtig“ = ${f.richtig}, es gibt aber nur ${f.antworten.length} Antworten (Zählung beginnt bei 0).`,
          });
        }
        if (f.typ === 'mehrfachauswahl') {
          const ungueltig = f.richtig.filter((r) => r >= f.antworten.length);
          if (ungueltig.length > 0) {
            ctx.addIssue({
              code: 'custom',
              path: pfad,
              message: `Frage ${i + 1}: Index ${ungueltig.join(', ')} gibt es nicht (Zählung beginnt bei 0).`,
            });
          }
        }
        if (f.typ === 'zuordnung') {
          const rechts = f.paare.map((p) => p.rechts);
          if (new Set(rechts).size !== rechts.length) {
            ctx.addIssue({
              code: 'custom',
              path: ['fragen', i, 'paare'],
              message: `Frage ${i + 1}: Die rechten Seiten der Zuordnung müssen eindeutig sein.`,
            });
          }
        }
      });
    }),
});

// ---------------------------------------------------------------- Übungen
// src/content/uebungen/<fach>/<kapitel>/<unterkapitel>.yaml
const uebungen = defineCollection({
  loader: glob({ pattern: '*/*/*.{yaml,yml}', base: './src/content/uebungen' }),
  schema: z
    .object({
      beispiele: z
        .array(
          z.object({
            id: slug,
            titel: text,
            schwierigkeit: z.number().int().min(1).max(3),
            angabe: text,
            bild: z.string().startsWith('/', 'Bildpfad relativ zu public/, beginnend mit „/“.').optional(),
            bild_alt: text.optional(),
            /** Skizze vermutlich aus einem Buch → nur lokal anzeigen (siehe CLAUDE.md, Urheberrecht) */
            bild_pruefen: z.boolean().default(false),
            /** interne Herkunftsangabe (z. B. „Kabus 2.17“), nur im Entwicklungsmodus sichtbar */
            quelle: z.string().optional(),
            ergebnis: text,
            loesungsweg: text,
          }),
        )
        .min(1),
    })
    .superRefine((u, ctx) => {
      const ids = new Set<string>();
      u.beispiele.forEach((b, i) => {
        if (ids.has(b.id)) {
          ctx.addIssue({ code: 'custom', path: ['beispiele', i, 'id'], message: `Die ID „${b.id}“ kommt mehrfach vor.` });
        }
        ids.add(b.id);
        if (b.bild && !b.bild_alt) {
          ctx.addIssue({
            code: 'custom',
            path: ['beispiele', i, 'bild_alt'],
            message: `Beispiel „${b.id}“: Zu jedem Bild ist ein Alternativtext („bild_alt“) nötig.`,
          });
        }
      });
    }),
});

export const collections = { faecher, kapitel, unterkapitel, quizzes, uebungen };
