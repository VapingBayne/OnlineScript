/** Speichert den Inhalt einer Aufgabe als neue Version (nur wenn geändert; Rechte prüft RLS) */
import type { APIRoute } from 'astro';
import { z } from 'astro/zod';
import { aufgabeInhaltSchema } from '@core/schemas/inhalte';
import { fehlerListe, json, kanonisch } from '../../../../lib/pruefen';

const anfrageSchema = z.object({ inhalt: aufgabeInhaltSchema, kommentar: z.string().trim().max(500).optional() });

export const POST: APIRoute = async ({ params, request, locals }) => {
  const { db, benutzer } = locals;
  const id = params.id!;
  let roh: unknown;
  try {
    roh = await request.json();
  } catch {
    return json({ fehler: [{ pfad: [], meldung: 'Ungültige Anfrage.' }] }, 400);
  }
  const ergebnis = anfrageSchema.safeParse(roh);
  if (!ergebnis.success) return json({ fehler: fehlerListe(ergebnis.error) }, 422);

  const { data: a } = await db
    .from('aufgaben')
    .select('status, aktuelle:aufgabe_versionen!aufgaben_aktuelle_version_fk(inhalt)')
    .eq('id', id)
    .maybeSingle();
  if (!a) return json({ fehler: [{ pfad: [], meldung: 'Aufgabe nicht gefunden.' }] }, 404);
  if (a.status === 'gesperrt') return json({ fehler: [{ pfad: [], meldung: 'Die Aufgabe ist gesperrt.' }] }, 409);
  const aktuell = a.aktuelle as { inhalt: unknown } | null;
  if (aktuell && kanonisch(aktuell.inhalt) === kanonisch(ergebnis.data.inhalt)) return json({ unveraendert: true });

  const { data: version, error } = await db
    .from('aufgabe_versionen')
    .insert({ aufgabe_id: id, inhalt: ergebnis.data.inhalt, autor_id: benutzer!.id, kommentar: ergebnis.data.kommentar || null, nummer: 0 })
    .select('id, nummer')
    .single();
  if (error) return json({ fehler: [{ pfad: [], meldung: error.code === '42501' ? 'Du darfst diese Aufgabe nicht bearbeiten.' : error.message }] }, 403);
  return json({ version });
};
