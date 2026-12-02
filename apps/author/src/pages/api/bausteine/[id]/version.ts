/**
 * Speichert den Inhalt eines Bausteins (Blöcke + Quiz) als neue, unveränderliche Version.
 * Ist der Inhalt gleich wie die aktuelle Version, wird nichts gespeichert.
 * Rechte prüft die Datenbank (RLS: nur Eigentümer, Mitautoren, Admin).
 */
import type { APIRoute } from 'astro';
import { z } from 'astro/zod';
import { bloeckeSchema } from '@core/schemas/bloecke';
import { quizSchema } from '@core/schemas/inhalte';
import { fehlerListe, json, kanonisch } from '../../../../lib/pruefen';

const anfrageSchema = z.object({
  bloecke: bloeckeSchema,
  quiz: quizSchema.nullable(),
  kommentar: z.string().trim().max(500).optional(),
});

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
  const { bloecke, quiz, kommentar } = ergebnis.data;

  const { data: baustein, error } = await db
    .from('bausteine')
    .select('id, status, aktuelle:baustein_versionen!bausteine_aktuelle_version_fk(bloecke, quiz)')
    .eq('id', id)
    .single();
  if (error || !baustein) return json({ fehler: [{ pfad: [], meldung: 'Baustein nicht gefunden.' }] }, 404);
  if (baustein.status === 'gesperrt') {
    return json({ fehler: [{ pfad: [], meldung: 'Der Baustein ist gesperrt und kann nicht bearbeitet werden.' }] }, 409);
  }

  const aktuell = baustein.aktuelle as { bloecke: unknown; quiz: unknown } | null;
  if (aktuell && kanonisch({ b: aktuell.bloecke, q: aktuell.quiz ?? null }) === kanonisch({ b: bloecke, q: quiz })) {
    return json({ unveraendert: true });
  }

  const { data: version, error: fehler } = await db
    .from('baustein_versionen')
    .insert({ baustein_id: id, bloecke, quiz, autor_id: benutzer!.id, kommentar: kommentar || null, nummer: 0 })
    .select('id, nummer, erstellt_am')
    .single();
  if (fehler) {
    const meldung = fehler.code === '42501' ? 'Du darfst diesen Baustein nicht bearbeiten.' : fehler.message;
    return json({ fehler: [{ pfad: [], meldung }] }, fehler.code === '42501' ? 403 : 500);
  }
  return json({ version });
};
