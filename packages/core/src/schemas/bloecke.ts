/**
 * Inhaltsblöcke eines Bausteins (ab Phase 2 statt MDX). Ein Baustein ist eine Liste
 * solcher Blöcke; gespeichert als jsonb, gerendert von Bloecke.astro.
 */
import { z } from 'astro/zod';
import { SIMULATIONSNAMEN, propsSchema, type SimulationName } from '../components/simulations/registry';

const markdown = z.string().trim().min(1, 'Der Text darf nicht leer sein.');

/** stabile ID je Block (für Editor, Verlauf und Anker) */
const blockId = z.string().min(1).max(64);

const textBlock = z.object({ id: blockId, typ: z.literal('text'), markdown });

const merksatzBlock = z.object({
  id: blockId,
  typ: z.literal('merksatz'),
  titel: z.string().trim().min(1).optional(),
  markdown,
});

const abbildungBlock = z.object({
  id: blockId,
  typ: z.literal('abbildung'),
  /** Medien-ID aus der Datenbank bzw. bis zur Migration ein Pfad in public/ (beginnend mit „/“) */
  medium: z.string().min(1).optional(),
  beschreibung: z.string().trim().min(5, 'Bitte die Abbildung beschreiben (Alternativtext).'),
  breite: z.number().int().positive().max(1200).optional(),
  pruefen: z.boolean().default(false),
});

const simulationBlock = z
  .object({
    id: blockId,
    typ: z.literal('simulation'),
    name: z.enum(SIMULATIONSNAMEN as [SimulationName, ...SimulationName[]]),
    props: z.record(z.string(), z.union([z.number(), z.string()])).default({}),
  })
  .superRefine((b, ctx) => {
    const ergebnis = propsSchema(b.name).safeParse(b.props);
    if (!ergebnis.success) {
      for (const fehler of ergebnis.error.issues) {
        ctx.addIssue({ code: 'custom', path: ['props', ...fehler.path], message: fehler.message });
      }
    }
  });

const tabelleBlock = z.object({ id: blockId, typ: z.literal('tabelle'), markdown });

/** Ein Beispiel kann außer Text auch Skizzen und Tabellen enthalten (Unterblöcke). */
export const unterblockSchema = z.union([textBlock, abbildungBlock, tabelleBlock]);

const beispielBlock = z.object({
  id: blockId,
  typ: z.literal('beispiel'),
  /** ohne Titel steht nur „Beispiel“ über dem Kasten */
  titel: z.string().trim().min(1).optional(),
  inhalt: z.array(unterblockSchema).min(1, 'Das Beispiel ist leer.'),
});

const downloadBlock = z.object({
  id: blockId,
  typ: z.literal('download'),
  medium: z.string().min(1),
  titel: z.string().trim().min(1, 'Bitte einen Titel für den Download angeben.'),
});

export const blockSchema = z.union([
  textBlock,
  merksatzBlock,
  beispielBlock,
  abbildungBlock,
  simulationBlock,
  tabelleBlock,
  downloadBlock,
]);

export const bloeckeSchema = z.array(blockSchema).superRefine((liste, ctx) => {
  const ids = new Set<string>();
  liste.forEach((b, i) => {
    if (ids.has(b.id)) ctx.addIssue({ code: 'custom', path: [i, 'id'], message: `Block-ID „${b.id}“ doppelt.` });
    ids.add(b.id);
  });
});

export type Block = z.infer<typeof blockSchema>;
export type Unterblock = z.infer<typeof unterblockSchema>;
export type BlockTyp = Block['typ'];

export const BLOCKTYPEN: readonly { typ: BlockTyp; label: string }[] = [
  { typ: 'text', label: 'Text' },
  { typ: 'merksatz', label: 'Merksatz' },
  { typ: 'beispiel', label: 'Beispiel' },
  { typ: 'abbildung', label: 'Abbildung' },
  { typ: 'simulation', label: 'Simulation' },
  { typ: 'tabelle', label: 'Tabelle' },
  { typ: 'download', label: 'Download (Handout, Arbeitsblatt)' },
];
