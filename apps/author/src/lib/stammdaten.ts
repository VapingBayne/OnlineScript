/** Fächer und Schultypen aus der Datenbank (für Formulare und Filter) */
import type { Db } from './supabase';

export interface Stammdaten {
  faecher: { slug: string; titel: string }[];
  schultypen: { slug: string; titel: string; schulstufe_von: number; schulstufe_bis: number }[];
}

export async function ladeStammdaten(db: Db): Promise<Stammdaten> {
  const [f, s] = await Promise.all([
    db.from('faecher').select('slug, titel').order('reihenfolge').order('titel'),
    db.from('schultypen').select('slug, titel, schulstufe_von, schulstufe_bis').order('reihenfolge'),
  ]);
  return { faecher: f.data ?? [], schultypen: s.data ?? [] };
}

export const SCHULSTUFEN = Array.from({ length: 13 }, (_, i) => i + 1);
