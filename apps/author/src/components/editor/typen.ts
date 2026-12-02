/** gemeinsame Typen und Helfer des Editors (läuft im Browser) */
import type { Block, BlockTyp, Unterblock } from '@core/schemas/bloecke';
import { SIMULATIONSNAMEN, standardProps, type SimulationName } from '@core/components/simulations/registry';

export type { Block, BlockTyp, Unterblock };

export interface MediumKurz {
  id: string;
  alt: string;
  mime_typ: string | null;
  pruefen: boolean;
  bucket: string;
  url: string;
}

export interface Fehler {
  pfad: (string | number)[];
  meldung: string;
}

/**
 * Bearbeitungszustand eines Blocks: alle Felder aller Typen, optional – beim Tippen darf ein
 * Block unvollständig sein (geprüft wird beim Speichern mit dem Block-Schema).
 */
export interface EditorBlock {
  id: string;
  typ: BlockTyp;
  markdown?: string;
  titel?: string;
  inhalt?: EditorBlock[];
  medium?: string;
  beschreibung?: string;
  breite?: number | null;
  pruefen?: boolean;
  name?: SimulationName;
  props?: Record<string, string | number>;
}

export const neueId = () => `b${crypto.randomUUID().replace(/-/g, '').slice(0, 10)}`;

export function neuerBlock(typ: BlockTyp): EditorBlock {
  const id = neueId();
  switch (typ) {
    case 'text':
      return { id, typ, markdown: '' };
    case 'merksatz':
      return { id, typ, markdown: '' };
    case 'beispiel':
      return { id, typ, titel: '', inhalt: [{ id: neueId(), typ: 'text', markdown: '' }] };
    case 'abbildung':
      return { id, typ, beschreibung: '', pruefen: false };
    case 'simulation': {
      const name = SIMULATIONSNAMEN[0]!;
      return { id, typ, name, props: standardProps(name) };
    }
    case 'tabelle':
      return { id, typ, markdown: '| Größe | Wert |\n|---|---|\n|  |  |' };
    case 'download':
      return { id, typ, medium: '', titel: '' };
  }
}

/** leere optionale Felder entfernen, damit das Schema sie nicht als Fehler meldet */
export function bereinigen(b: EditorBlock): EditorBlock {
  const kopie: EditorBlock = { ...b };
  if ('titel' in kopie && kopie.typ !== 'download' && !String(kopie.titel ?? '').trim()) delete kopie.titel;
  if (kopie.typ === 'abbildung') {
    if (!kopie.medium) delete kopie.medium;
    if (!kopie.breite) delete kopie.breite;
  }
  if (kopie.typ === 'beispiel') kopie.inhalt = (kopie.inhalt ?? []).map(bereinigen);
  return kopie;
}

export const BLOCK_LABEL: Record<BlockTyp, string> = {
  text: 'Text',
  merksatz: 'Merksatz',
  beispiel: 'Beispiel',
  abbildung: 'Abbildung',
  simulation: 'Simulation',
  tabelle: 'Tabelle',
  download: 'Download',
};

/* ---------------------------------------------------------------- Quiz */

export type FrageTyp = 'einfachauswahl' | 'mehrfachauswahl' | 'zahl' | 'wahrfalsch' | 'zuordnung';

/** Bearbeitungszustand einer Frage (Felder aller Typen, geprüft beim Speichern) */
export interface EditorFrage {
  typ: FrageTyp;
  frage: string;
  erklaerung?: string;
  punkte?: number;
  antworten?: string[];
  richtig?: number | number[] | boolean;
  toleranz?: number;
  einheit?: string;
  paare?: { links: string; rechts: string }[];
}

export interface EditorQuiz {
  bestehensgrenze: number;
  mischen: boolean;
  fragen: EditorFrage[];
}

/** lesbare Beschreibung eines Fehlerpfads innerhalb eines Blocks */
export function feldName(pfad: (string | number)[]): string {
  const namen: Record<string, string> = {
    markdown: 'Text',
    beschreibung: 'Beschreibung',
    titel: 'Titel',
    medium: 'Datei',
    props: 'Startwerte',
    inhalt: 'Inhalt',
  };
  return pfad
    .map((p) => (typeof p === 'number' ? `Teil ${p + 1}` : namen[p] ?? p))
    .join(' › ');
}
