/** Prüfung von Editor-Eingaben mit den gemeinsamen zod-Schemas, Fehler als Liste für die Anzeige */
import type { z } from 'astro/zod';

export interface Fehler {
  /** Pfad im Objekt, z. B. [2, 'markdown'] = dritter Block, Feld markdown */
  pfad: (string | number)[];
  meldung: string;
}

export function fehlerListe(error: z.ZodError): Fehler[] {
  return error.issues.map((i) => ({ pfad: i.path.map((p) => (typeof p === 'symbol' ? String(p) : p)), meldung: i.message }));
}

/** JSON mit sortierten Schlüsseln (zum Vergleich, ob sich ein Inhalt geändert hat) */
export function kanonisch(wert: unknown): string {
  return JSON.stringify(wert, (_k, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)))
      : v,
  );
}

export const json = (daten: unknown, status = 200) =>
  new Response(JSON.stringify(daten), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
