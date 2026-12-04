/**
 * Zählt die Simulationen eines Unterkapitels (Bausteins) – für Hinweise in Übersichten.
 *
 * - Inhalte aus der Datenbank: Blöcke vom Typ `simulation`.
 * - Inhalte aus MDX-Dateien: verschiedene importierte Simulationskomponenten.
 */
const SIMULATION_IMPORT = /^\s*import\s+\w+\s+from\s+['"]@core\/components\/simulations\/[^'"]+['"]/gm;

export function countSimulations(source: { bloecke?: readonly { typ: string }[]; body?: string }): number {
  if (source.bloecke) return source.bloecke.filter((b) => b.typ === 'simulation').length;
  return source.body?.match(SIMULATION_IMPORT)?.length ?? 0;
}
