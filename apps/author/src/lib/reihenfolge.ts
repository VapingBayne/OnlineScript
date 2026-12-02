/**
 * Reihenfolge ändern bei eindeutigen Nummern (unique (eltern, nummer), nummer > 0):
 * zwei Einträge über eine freie Zwischennummer tauschen.
 */
import type { Db } from './supabase';

type Tabelle = 'kurs_abschnitte' | 'kurs_eintraege' | 'arbeitsblatt_aufgaben';

const ZWISCHEN = 1_000_000;

/**
 * Tauscht den Eintrag (schluessel) mit seinem Nachbarn in Richtung -1/+1.
 * `eltern` = Spalte und Wert der Gruppe (z. B. kurs_id), `schluessel` = Filter für den Eintrag.
 */
export async function verschieben(
  db: Db,
  tabelle: Tabelle,
  eltern: [string, string],
  schluessel: Record<string, string>,
  richtung: -1 | 1,
): Promise<string | null> {
  const { data: liste, error } = await db.from(tabelle).select('*').eq(eltern[0], eltern[1]).order('nummer');
  if (error) return error.message;
  const zeilen = (liste ?? []) as unknown as Record<string, unknown>[];
  const i = zeilen.findIndex((z) => Object.entries(schluessel).every(([k, v]) => z[k] === v));
  const j = i + richtung;
  if (i < 0 || j < 0 || j >= zeilen.length) return null;
  const a = zeilen[i]!;
  const b = zeilen[j]!;
  const filter = (z: Record<string, unknown>) => {
    const s = Object.keys(schluessel);
    return Object.fromEntries(s.map((k) => [k, z[k] as string]));
  };
  const setze = async (z: Record<string, unknown>, nummer: number) => {
    let q = db.from(tabelle).update({ nummer } as never);
    for (const [k, v] of Object.entries(filter(z))) q = q.eq(k, v);
    const { error: e } = await q;
    if (e) throw new Error(e.message);
  };
  try {
    await setze(a, ZWISCHEN + Number(a.nummer));
    await setze(b, Number(a.nummer));
    await setze(a, Number(b.nummer));
  } catch (e) {
    return (e as Error).message;
  }
  return null;
}

/** Nummern lückenlos 1, 2, 3 … vergeben (nach dem Entfernen eines Eintrags) */
export async function neuNummerieren(db: Db, tabelle: Tabelle, eltern: [string, string], schluesselSpalten: string[]): Promise<void> {
  const { data } = await db.from(tabelle).select('*').eq(eltern[0], eltern[1]).order('nummer');
  const zeilen = (data ?? []) as unknown as Record<string, unknown>[];
  for (const [i, z] of zeilen.entries()) {
    if (Number(z.nummer) === i + 1) continue;
    let q = db.from(tabelle).update({ nummer: i + 1 } as never);
    for (const k of schluesselSpalten) q = q.eq(k, z[k] as string);
    await q;
  }
}
