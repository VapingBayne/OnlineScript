/**
 * Einfacher Zeilen-Vergleich (längste gemeinsame Teilfolge) für die Prüfansicht:
 * zeigt, was sich zwischen der veröffentlichten und der eingereichten Version geändert hat.
 */
export type DiffZeile = { art: 'gleich' | 'neu' | 'weg'; text: string };

export function zeilenDiff(alt: string, neu: string): DiffZeile[] {
  const a = alt === '' ? [] : alt.split('\n');
  const b = neu === '' ? [] : neu.split('\n');
  const n = a.length;
  const m = b.length;
  // Tabelle der LCS-Längen von hinten
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i]![j] = a[i] === b[j] ? lcs[i + 1]![j + 1]! + 1 : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!);
    }
  }
  const ergebnis: DiffZeile[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      ergebnis.push({ art: 'gleich', text: a[i]! });
      i++;
      j++;
    } else if (lcs[i + 1]![j]! >= lcs[i]![j + 1]!) {
      ergebnis.push({ art: 'weg', text: a[i++]! });
    } else {
      ergebnis.push({ art: 'neu', text: b[j++]! });
    }
  }
  while (i < n) ergebnis.push({ art: 'weg', text: a[i++]! });
  while (j < m) ergebnis.push({ art: 'neu', text: b[j++]! });
  return ergebnis;
}

export interface BlockAenderung<T> {
  art: 'neu' | 'weg' | 'geaendert' | 'gleich';
  alt?: T;
  neu?: T;
}

/**
 * Blöcke über ihre ID zuordnen: neue, entfernte, geänderte und unveränderte Blöcke
 * in der Reihenfolge der neuen Version (entfernte an ihrer alten Stelle).
 */
export function blockDiff<T extends { id: string }>(alt: readonly T[], neu: readonly T[]): BlockAenderung<T>[] {
  const altNachId = new Map(alt.map((b) => [b.id, b]));
  const neuIds = new Set(neu.map((b) => b.id));
  const ergebnis: BlockAenderung<T>[] = [];
  let ai = 0;
  for (const b of neu) {
    // entfernte Blöcke, die in der alten Version vor diesem standen
    while (ai < alt.length && !neuIds.has(alt[ai]!.id)) ergebnis.push({ art: 'weg', alt: alt[ai++] });
    const vorher = altNachId.get(b.id);
    if (vorher && alt[ai]?.id === b.id) ai++;
    if (!vorher) ergebnis.push({ art: 'neu', neu: b });
    else ergebnis.push({ art: JSON.stringify(vorher) === JSON.stringify(b) ? 'gleich' : 'geaendert', alt: vorher, neu: b });
  }
  while (ai < alt.length) {
    if (!neuIds.has(alt[ai]!.id)) ergebnis.push({ art: 'weg', alt: alt[ai] });
    ai++;
  }
  return ergebnis;
}
