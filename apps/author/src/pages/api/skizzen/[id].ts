/** Speichert eine Skizze aus dem Zeichen-Editor (JSON geprüft, SVG wird serverseitig erzeugt) */
import type { APIRoute } from 'astro';
import { z } from 'astro/zod';
import { normalisieren, skizzeSchema } from '@core/sketch/schema';
import { skizzeSpeichern } from '../../../lib/skizzen';
import { fehlerListe, json } from '../../../lib/pruefen';

const anfrageSchema = z.object({
  titel: z.string().trim().min(1, 'Bitte einen Titel angeben.').max(120),
  alt: z.string().trim().max(500),
  daten: skizzeSchema,
});

export const POST: APIRoute = async ({ params, request, locals }) => {
  let roh: unknown;
  try {
    roh = await request.json();
  } catch {
    return json({ fehler: [{ pfad: [], meldung: 'Ungültige Anfrage.' }] }, 400);
  }
  const ergebnis = anfrageSchema.safeParse(roh);
  if (!ergebnis.success) return json({ fehler: fehlerListe(ergebnis.error) }, 422);
  const { titel, alt, daten } = ergebnis.data;
  try {
    const r = await skizzeSpeichern(
      locals.db,
      { id: locals.benutzer!.id, anzeigename: locals.profil!.anzeigename },
      params.id!,
      { titel, alt, daten: normalisieren(daten) },
    );
    return json(r);
  } catch (e) {
    return json({ fehler: [{ pfad: [], meldung: (e as Error).message }] }, 500);
  }
};
