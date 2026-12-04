/**
 * Symbol-Registry des Zeichen-Editors. Jedes Symbol beschreibt Zeichenfunktion, Griffpunkte,
 * Einrast-Punkte und einstellbare Eigenschaften (daraus entstehen Formular und Prüfschema).
 *
 * Neues Symbol: Eintrag in einer Datei unter symbols/ anlegen und hier in SYMBOLE aufnehmen –
 * der Editor selbst muss dafür nicht geändert werden.
 */
import { z } from 'astro/zod';
import { MECHANIK } from './symbols/mechanics';
import type { Feld, Gruppe, Props, SymbolDef, Wert } from './types';

export const SYMBOLE: readonly SymbolDef[] = [...MECHANIK];

const NACH_TYP = new Map(SYMBOLE.map((s) => [s.typ, s]));

export const symbolDef = (typ: string): SymbolDef | undefined => NACH_TYP.get(typ);

export const GRUPPEN: readonly { id: Gruppe; label: string }[] = [
  { id: 'koerper', label: 'Körper' },
  { id: 'lager', label: 'Lager' },
  { id: 'kraefte', label: 'Kräfte' },
  { id: 'hilfsmittel', label: 'Hilfsmittel' },
  { id: 'beschriftung', label: 'Beschriftung' },
];

/** Prüfschema eines Feldes (mit Standardwert) */
function feldSchema(f: Feld) {
  switch (f.art) {
    case 'zahl':
      return z.number().min(f.min).max(f.max).default(f.standard);
    case 'auswahl': {
      const werte = f.optionen.map(([w]) => w);
      return z
        .string()
        .refine((w) => werte.includes(w), { message: `${f.label}: unbekannter Wert` })
        .default(f.standard);
    }
    case 'text':
      return z.string().max(200).default(f.standard);
    case 'schalter':
      return z.boolean().default(f.standard);
  }
}

const SCHEMAS = new Map(SYMBOLE.map((s) => [s.typ, z.object(Object.fromEntries(s.felder.map((f) => [f.name, feldSchema(f)])))]));

/** Prüfschema der Eigenschaften eines Symbols */
export const propsSchema = (typ: string) => SCHEMAS.get(typ);

export const standardProps = (def: SymbolDef): Props =>
  Object.fromEntries(def.felder.map((f) => [f.name, f.standard as Wert]));

function gueltig(f: Feld, v: Wert | undefined): boolean {
  switch (f.art) {
    case 'zahl':
      return typeof v === 'number' && Number.isFinite(v) && v >= f.min && v <= f.max;
    case 'auswahl':
      return typeof v === 'string' && f.optionen.some(([w]) => w === v);
    case 'text':
      return typeof v === 'string' && v.length <= 200;
    case 'schalter':
      return typeof v === 'boolean';
  }
}

/**
 * Eigenschaften mit Standardwerten ergänzen; ungültige Werte durch den Standard ersetzen
 * (schnell, ohne zod – läuft beim Ziehen für jedes Element).
 */
export function vollstaendig(def: SymbolDef, props: Props): Props {
  const aus: Props = {};
  for (const f of def.felder) {
    const v = props[f.name];
    aus[f.name] = gueltig(f, v) ? v! : (f.standard as Wert);
  }
  return aus;
}
