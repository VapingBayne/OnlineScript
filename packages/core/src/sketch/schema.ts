/**
 * Prüfschema einer Skizze (gespeichert als jsonb in „skizzen.daten“). Eigenschaften werden mit
 * dem Schema des jeweiligen Symbols geprüft.
 */
import { z } from 'astro/zod';
import { propsSchema, symbolDef, vollstaendig } from './registry';
import type { Skizze } from './types';

const koordinate = z.number().min(-10000).max(10000);
const punkt = z.tuple([koordinate, koordinate]);

export const elementSchema = z.object({
  id: z.string().min(1).max(40),
  typ: z.string().min(1).max(40),
  punkte: z.array(punkt).min(1).max(200),
  drehung: z.number().min(-360).max(360).default(0),
  spiegeln: z.boolean().default(false),
  props: z.record(z.string(), z.union([z.string().max(200), z.number(), z.boolean()])).default({}),
});

export const skizzeSchema = z
  .object({
    version: z.literal(1),
    // ältere Skizzen ohne Angabe sind Mechanik-Skizzen
    bereich: z.enum(['mechanik', 'elektrotechnik', 'bauteile']).default('mechanik'),
    breite: z.number().int().min(200).max(4000).default(800),
    hoehe: z.number().int().min(150).max(4000).default(500),
    raster: z.number().int().min(5).max(50).default(10),
    elemente: z.array(elementSchema).max(1000),
  })
  .superRefine((s, ctx) => {
    const ids = new Set<string>();
    s.elemente.forEach((el, i) => {
      if (ids.has(el.id)) ctx.addIssue({ code: 'custom', path: ['elemente', i, 'id'], message: 'Doppelte Element-ID.' });
      ids.add(el.id);
      const def = symbolDef(el.typ);
      if (!def) {
        ctx.addIssue({ code: 'custom', path: ['elemente', i, 'typ'], message: `Unbekanntes Symbol „${el.typ}“.` });
        return;
      }
      const soll = def.punkte;
      const min = def.minPunkte ?? 3;
      if (soll === 'n' ? el.punkte.length < min : el.punkte.length !== soll) {
        ctx.addIssue({
          code: 'custom',
          path: ['elemente', i, 'punkte'],
          message: `${def.label}: ${soll === 'n' ? `mindestens ${min}` : soll} Punkt(e) erwartet.`,
        });
      }
      const p = propsSchema(el.typ)!.safeParse(el.props);
      if (!p.success) {
        for (const issue of p.error.issues) {
          ctx.addIssue({ code: 'custom', path: ['elemente', i, 'props', ...issue.path.map(String)], message: `${def.label}: ${issue.message}` });
        }
      }
    });
  });

export const LEERE_SKIZZE: Skizze = { version: 1, bereich: 'mechanik', breite: 800, hoehe: 500, raster: 10, elemente: [] };

/** geprüfte Skizze mit vollständigen Eigenschaften (Standardwerte ergänzt) */
export function normalisieren(s: z.infer<typeof skizzeSchema>): Skizze {
  return {
    ...s,
    elemente: s.elemente.map((el) => ({ ...el, props: vollstaendig(symbolDef(el.typ)!, el.props) })),
  };
}

/** liest gespeicherte Daten; ungültige oder alte Daten ergeben eine leere Skizze */
export function skizzeLesen(daten: unknown): Skizze {
  const r = skizzeSchema.safeParse(daten);
  return r.success ? normalisieren(r.data) : structuredClone(LEERE_SKIZZE);
}
