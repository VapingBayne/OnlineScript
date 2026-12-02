/**
 * Metadaten für Bausteine, Aufgaben und Kurse – vorerst abgestimmt auf das
 * österreichische Schulsystem. In der Datenbank liegen die Schultypen in einer
 * eigenen Tabelle (erweiterbar, z. B. für andere Länder); diese Liste ist die
 * Vorbelegung und dient zugleich der Prüfung.
 */
import { z } from 'astro/zod';

export interface Schultyp {
  slug: string;
  titel: string;
  /** Schulstufen, die dieser Schultyp umfasst (1 = 1. Klasse Volksschule) */
  von: number;
  bis: number;
}

export const SCHULTYPEN_AT: readonly Schultyp[] = [
  { slug: 'volksschule', titel: 'Volksschule', von: 1, bis: 4 },
  { slug: 'mittelschule', titel: 'Mittelschule', von: 5, bis: 8 },
  { slug: 'ahs-unterstufe', titel: 'AHS-Unterstufe', von: 5, bis: 8 },
  { slug: 'ahs-oberstufe', titel: 'AHS-Oberstufe', von: 9, bis: 12 },
  { slug: 'polytechnische-schule', titel: 'Polytechnische Schule', von: 9, bis: 9 },
  { slug: 'berufsschule', titel: 'Berufsschule', von: 10, bis: 13 },
  { slug: 'fachschule', titel: 'Fachschule (BMS)', von: 9, bis: 12 },
  { slug: 'htl', titel: 'HTL', von: 9, bis: 13 },
  { slug: 'hak', titel: 'HAK', von: 9, bis: 13 },
  { slug: 'hlw', titel: 'HLW / HUM', von: 9, bis: 13 },
  { slug: 'bafep', titel: 'BAfEP', von: 9, bis: 13 },
];

export interface FachVorbelegung {
  slug: string;
  titel: string;
  /** Schultypen, in denen das Fach typischerweise vorkommt (Vorschlag beim Anlegen) */
  schultypen: readonly string[];
}

/** Vorbelegung der Fächer (in der Datenbank erweiterbar) */
export const FAECHER_AT: readonly FachVorbelegung[] = [
  // Volksschule (Lehrplan 2023)
  { slug: 'deutsch', titel: 'Deutsch', schultypen: ['volksschule', 'mittelschule', 'ahs-unterstufe', 'ahs-oberstufe'] },
  { slug: 'mathematik', titel: 'Mathematik', schultypen: ['volksschule', 'mittelschule', 'ahs-unterstufe', 'ahs-oberstufe'] },
  { slug: 'sachunterricht', titel: 'Sachunterricht', schultypen: ['volksschule'] },
  { slug: 'englisch', titel: 'Englisch', schultypen: ['volksschule', 'mittelschule', 'ahs-unterstufe', 'ahs-oberstufe'] },
  { slug: 'musik', titel: 'Musik', schultypen: ['volksschule', 'mittelschule', 'ahs-unterstufe'] },
  { slug: 'kunst-und-gestaltung', titel: 'Kunst und Gestaltung', schultypen: ['volksschule', 'mittelschule', 'ahs-unterstufe'] },
  { slug: 'technik-und-design', titel: 'Technik und Design', schultypen: ['volksschule', 'mittelschule', 'ahs-unterstufe'] },
  { slug: 'bewegung-und-sport', titel: 'Bewegung und Sport', schultypen: ['volksschule', 'mittelschule', 'ahs-unterstufe', 'ahs-oberstufe'] },
  // HTL Maschinenbau / Informatik (bisherige Fächer der Plattform)
  { slug: 'technische-mechanik', titel: 'Technische Mechanik und Berechnung', schultypen: ['htl'] },
  { slug: 'maschinenelemente', titel: 'Maschinenelemente', schultypen: ['htl'] },
  { slug: 'angewandte-informatik', titel: 'Angewandte Informatik', schultypen: ['htl'] },
];

export const SCHULSTUFE_MIN = 1;
export const SCHULSTUFE_MAX = 13;

export const schulstufeSchema = z
  .number()
  .int()
  .min(SCHULSTUFE_MIN, `Schulstufe ${SCHULSTUFE_MIN} bis ${SCHULSTUFE_MAX}.`)
  .max(SCHULSTUFE_MAX, `Schulstufe ${SCHULSTUFE_MIN} bis ${SCHULSTUFE_MAX}.`);

export const schultypSlugSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Ungültiger Schultyp.');

/** Schlagwort: kurz, ohne Satzzeichen am Rand */
const schlagwort = z.string().trim().min(2).max(40);

export const metadatenSchema = z.object({
  schulstufen: z.array(schulstufeSchema).default([]),
  schultypen: z.array(schultypSlugSchema).default([]),
  fach: z.string().optional(),
  schlagworte: z.array(schlagwort).default([]),
  lehrplanbezug: z.string().trim().optional(),
  dauer_min: z.number().int().positive().optional(),
  /** 1 leicht – 3 schwer */
  schwierigkeit: z.number().int().min(1).max(3).optional(),
});

export type Metadaten = z.infer<typeof metadatenSchema>;

/** Jahrgang einer berufsbildenden höheren Schule (1–5) → Schulstufe (9–13) */
export function jahrgangZuSchulstufe(jahrgang: number): number {
  if (!Number.isInteger(jahrgang) || jahrgang < 1 || jahrgang > 5) {
    throw new RangeError('Jahrgang muss zwischen 1 und 5 liegen.');
  }
  return jahrgang + 8;
}

/** Schultypen, die eine Schulstufe umfassen (für Filter in der Bibliothek) */
export function schultypenFuerStufe(stufe: number, liste: readonly Schultyp[] = SCHULTYPEN_AT): Schultyp[] {
  return liste.filter((t) => stufe >= t.von && stufe <= t.bis);
}
