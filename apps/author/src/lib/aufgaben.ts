/** Laden einer Aufgabe aus dem Aufgabenpool mit aktueller Version */
import type { Db } from './supabase';
import type { AufgabeInhalt } from '@core/schemas/inhalte';

export const AUFGABE_FELDER =
  'id, slug, fach, baustein_id, nummer, schwierigkeit, schulstufen, schultypen, schlagworte, lehrplanbezug, quelle, eigentuemer_id, status, aktuelle_version_id, veroeffentlichte_version_id, geaendert_am';

export async function ladeAufgabe(db: Db, id: string) {
  const { data: a } = await db.from('aufgaben').select(AUFGABE_FELDER).eq('id', id).maybeSingle();
  if (!a) return null;
  const [version, darf, eigentuemer, baustein] = await Promise.all([
    a.aktuelle_version_id
      ? db.from('aufgabe_versionen').select('id, nummer, inhalt, erstellt_am').eq('id', a.aktuelle_version_id).single()
      : Promise.resolve({ data: null }),
    db.rpc('darf_aufgabe_bearbeiten', { p_aufgabe: id }),
    db.from('profile').select('anzeigename').eq('id', a.eigentuemer_id).maybeSingle(),
    a.baustein_id ? db.from('bausteine').select('id, titel').eq('id', a.baustein_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  return {
    ...a,
    version: version.data as { id: string; nummer: number; inhalt: AufgabeInhalt; erstellt_am: string } | null,
    darfBearbeiten: darf.data === true,
    eigentuemerName: eigentuemer.data?.anzeigename ?? '–',
    baustein: baustein.data as { id: string; titel: string } | null,
  };
}

export type GeladeneAufgabe = NonNullable<Awaited<ReturnType<typeof ladeAufgabe>>>;

export function aufgabeMaengel(a: GeladeneAufgabe): string[] {
  const liste: string[] = [];
  if (!a.version) liste.push('Die Aufgabe hat noch keinen gespeicherten Inhalt.');
  if (!a.fach) liste.push('Ein Fach wählen (Metadaten).');
  return liste;
}
