/** Fächer und Schultypen aus der Datenbank (für Formulare und Filter) */
import type { Db } from './supabase';

export interface Fach {
  slug: string;
  titel: string;
  /** Schultypen, in denen das Fach vorkommt (leer = alle) */
  schultypen: string[];
  aktiv: boolean;
}

export interface Stammdaten {
  faecher: Fach[];
  schultypen: { slug: string; titel: string; schulstufe_von: number; schulstufe_bis: number }[];
}

export async function ladeStammdaten(db: Db): Promise<Stammdaten> {
  const [f, s] = await Promise.all([
    db.from('faecher').select('slug, titel, schultypen, aktiv').order('reihenfolge').order('titel'),
    db.from('schultypen').select('slug, titel, schulstufe_von, schulstufe_bis').order('reihenfolge'),
  ]);
  return { faecher: f.data ?? [], schultypen: s.data ?? [] };
}

export const SCHULSTUFEN = Array.from({ length: 13 }, (_, i) => i + 1);

/** Passt ein Fach zu den Schultypen der Lehrkraft? (leere Liste auf einer Seite = passt immer) */
export function fachPasst(fach: Pick<Fach, 'schultypen'>, meineSchultypen: readonly string[]): boolean {
  if (fach.schultypen.length === 0 || meineSchultypen.length === 0) return true;
  return fach.schultypen.some((s) => meineSchultypen.includes(s));
}

/**
 * Teilt die Fächer für eine Auswahlliste auf:
 * - `passend`: aktive Fächer, die zu den Schultypen der Lehrkraft passen
 * - `weitere`: übrige aktive Fächer (sichtbar mit „alle Fächer anzeigen“)
 * Das bereits gewählte Fach wird immer in `passend` angezeigt – auch wenn es nicht passt
 * oder inzwischen ausgeblendet ist –, damit beim Bearbeiten nichts verloren geht.
 */
export function teileFaecher(
  faecher: readonly Fach[],
  meineSchultypen: readonly string[],
  gewaehlt?: string | null,
): { passend: Fach[]; weitere: Fach[] } {
  const passend: Fach[] = [];
  const weitere: Fach[] = [];
  for (const f of faecher) {
    if (f.slug === gewaehlt) passend.push(f);
    else if (!f.aktiv) continue;
    else if (fachPasst(f, meineSchultypen)) passend.push(f);
    else weitere.push(f);
  }
  return { passend, weitere };
}
