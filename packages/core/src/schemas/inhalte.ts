/**
 * Schemas aller Inhalte (Fächer, Kapitel, Unterkapitel/Bausteine, Quizzes, Übungen).
 * Gemeinsam genutzt von der Lernseite (Content Collections) und – ab Phase 2 – der
 * Autoren-App und dem Datenbank-Import. Fehlerhafte Inhalte sollen mit verständlicher
 * Meldung abgelehnt werden.
 */
import { z } from 'astro/zod';

export const slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Nur Kleinbuchstaben, Ziffern und Bindestriche (keine Umlaute: ue, ae, oe, ss).');

export const text = z.string().trim().min(1, 'Darf nicht leer sein.');

// ---------------------------------------------------------------- Fächer
export const fachSchema = z.object({
  titel: text,
  kurztitel: text.optional(),
  beschreibung: text,
  reihenfolge: z.number().int(),
  farbe: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Farbe als Hex-Wert, z. B. "#1f6fb2".'),
});

// ---------------------------------------------------------------- Kapitel
export const kapitelSchema = z.object({
  titel: text,
  nummer: z.number().int().positive(),
  jahrgang: z.number().int().min(1).max(5),
  lehrplanbezug: text.optional(),
  beschreibung: text.optional(),
});

// ---------------------------------------------------------------- Unterkapitel
export const unterkapitelSchema = z.object({
  titel: text,
  nummer: z.number().int().positive(),
  lernziele: z.array(text).min(1, 'Mindestens ein Lernziel angeben.'),
  dauer_min: z.number().int().positive().optional(),
  status: z.enum(['entwurf', 'fertig']),
});

// ---------------------------------------------------------------- Quizzes
const frageBasis = {
  frage: text,
  erklaerung: text.optional(),
  punkte: z.number().positive().optional(),
};

export const frageSchema = z.discriminatedUnion('typ', [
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

export const quizSchema = z
  .object({
    bestehensgrenze: z.number().min(0).max(1).default(0.7),
    mischen: z.boolean().default(false),
    fragen: z.array(frageSchema).min(1),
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
  });

// ---------------------------------------------------------------- Übungen
export const uebungBeispielSchema = z.object({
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
});

export const uebungenSchema = z
  .object({
    beispiele: z.array(uebungBeispielSchema).min(1),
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
  });

/** Inhalt einer Aufgabe aus dem Aufgabenpool (Version in der Datenbank; bild = Medien-ID) */
export const aufgabeInhaltSchema = z
  .object({
    titel: text,
    angabe: text,
    ergebnis: text,
    loesungsweg: text,
    bild: z.string().min(1).optional(),
    bild_alt: text.optional(),
  })
  .strict()
  .refine((a) => !a.bild || (a.bild_alt && a.bild_alt.length >= 5), {
    path: ['bild_alt'],
    message: 'Zum Bild ist eine Beschreibung (Alternativtext, mindestens 5 Zeichen) nötig.',
  });

export type AufgabeInhalt = z.infer<typeof aufgabeInhaltSchema>;
export type Frage = z.infer<typeof frageSchema>;
export type Quiz = z.infer<typeof quizSchema>;
export type UebungBeispiel = z.infer<typeof uebungBeispielSchema>;
