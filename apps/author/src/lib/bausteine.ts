/** Laden eines Bausteins mit aktueller Version und Prüfungen vor dem Einreichen/Freigeben */
import type { Db } from './supabase';
import { istBild, medienUrl, type MediumKurz } from './medien';
import type { Block } from '@core/schemas/bloecke';
import type { Quiz } from '@core/schemas/inhalte';

export const BAUSTEIN_FELDER =
  'id, slug, titel, fach, lernziele, dauer_min, schulstufen, schultypen, schlagworte, lehrplanbezug, schwierigkeit, quelle, eigentuemer_id, status, aktuelle_version_id, veroeffentlichte_version_id, erstellt_am, geaendert_am';

export async function ladeBaustein(db: Db, id: string) {
  const { data: b } = await db.from('bausteine').select(BAUSTEIN_FELDER).eq('id', id).maybeSingle();
  if (!b) return null;
  const [version, darf, eigentuemer, eintraege] = await Promise.all([
    b.aktuelle_version_id
      ? db.from('baustein_versionen').select('id, nummer, bloecke, quiz, erstellt_am').eq('id', b.aktuelle_version_id).single()
      : Promise.resolve({ data: null }),
    db.rpc('darf_baustein_bearbeiten', { p_baustein: id }),
    db.from('profile').select('anzeigename').eq('id', b.eigentuemer_id).maybeSingle(),
    db
      .from('kurs_eintraege')
      .select('nummer, abschnitt:kurs_abschnitte(id, nummer, titel, kurs:kurse(id, titel, offiziell))')
      .eq('baustein_id', id),
  ]);
  return {
    ...b,
    version: version.data as { id: string; nummer: number; bloecke: Block[]; quiz: Quiz | null; erstellt_am: string } | null,
    darfBearbeiten: darf.data === true,
    eigentuemerName: eigentuemer.data?.anzeigename ?? '–',
    eintraege: (eintraege.data ?? []) as unknown as {
      nummer: number;
      abschnitt: { id: string; nummer: number; titel: string; kurs: { id: string; titel: string; offiziell: boolean } };
    }[],
  };
}

export type GeladenerBaustein = NonNullable<Awaited<ReturnType<typeof ladeBaustein>>>;

/** Was fehlt, damit der Baustein eingereicht bzw. veröffentlicht werden kann? */
export function maengel(b: GeladenerBaustein): string[] {
  const liste: string[] = [];
  if (!b.version || b.version.bloecke.length === 0) liste.push('Der Baustein hat noch keinen Inhalt.');
  if (b.lernziele.length === 0) liste.push('Mindestens ein Lernziel angeben (Metadaten).');
  if (!b.fach) liste.push('Ein Fach wählen (Metadaten).');
  return liste;
}

/** Medien für die Auswahl im Editor: eigene und veröffentlichte (RLS), neueste zuerst */
export async function ladeMedienListe(db: Db): Promise<MediumKurz[]> {
  const { data } = await db
    .from('medien')
    .select('id, alt, mime_typ, pruefen, bucket')
    .is('geloescht_am', null)
    .order('hochgeladen_am', { ascending: false })
    .limit(1000);
  return (data ?? []).map((m) => ({ ...m, url: medienUrl(m.id) }));
}

/** alle Medien-IDs in Blöcken (auch in Beispielen) */
export function medienIn(bloecke: readonly Block[]): string[] {
  const ids: string[] = [];
  for (const b of bloecke) {
    if ((b.typ === 'abbildung' || b.typ === 'download') && b.medium) ids.push(b.medium);
    if (b.typ === 'beispiel') for (const u of b.inhalt) if (u.typ === 'abbildung' && u.medium) ids.push(u.medium);
  }
  return ids;
}

export { istBild };
