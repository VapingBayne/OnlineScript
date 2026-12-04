/** Typen des Zeichen-Editors (Skizze, Element, Symbol-Definition) */
import type { Box, P } from './geometry';

export type Wert = string | number | boolean;
export type Props = Record<string, Wert>;

/** ein Element der Skizze: Typ aus der Symbol-Registry, Griffpunkte, Lage und Eigenschaften */
export interface SkizzenElement {
  id: string;
  typ: string;
  /** Griffpunkte (absolut); bei Symbolen mit einem Punkt ist das der Bezugspunkt */
  punkte: P[];
  /** Drehung in Grad (im Uhrzeigersinn) – nur bei Symbolen mit einem Punkt */
  drehung: number;
  /** waagrecht gespiegelt – nur bei Symbolen mit einem Punkt */
  spiegeln: boolean;
  props: Props;
}

/** Fachgebiet der Skizze: bestimmt, welche Symbole die Leiste zuerst anbietet */
export type Bereich = 'mechanik' | 'elektrotechnik' | 'bauteile';

export interface Skizze {
  version: 1;
  bereich: Bereich;
  /** Größe der Zeichenfläche im Editor (das SVG wird auf den Inhalt zugeschnitten) */
  breite: number;
  hoehe: number;
  raster: number;
  elemente: SkizzenElement[];
}

export type Feld =
  | { art: 'zahl'; name: string; label: string; min: number; max: number; schritt?: number; standard: number; einheit?: string }
  | { art: 'auswahl'; name: string; label: string; optionen: readonly (readonly [string, string])[]; standard: string }
  | { art: 'text'; name: string; label: string; standard: string; hilfe?: string }
  | { art: 'schalter'; name: string; label: string; standard: boolean };

export type Gruppe =
  | 'koerper'
  | 'lager'
  | 'kraefte'
  | 'hilfsmittel'
  | 'et-bauteile'
  | 'et-quellen'
  | 'et-leitungen'
  | 'et-mess'
  | 'bt-teile'
  | 'bt-verbindung'
  | 'beschriftung';

/** Zeichenkontext: Punkte und Eigenschaften (mit Standardwerten ergänzt) */
export interface Kontext {
  punkte: P[];
  props: Props;
  /** lokale Koordinate → absolut (nur bei Symbolen mit einem Punkt nötig, sonst Identität) */
  abs: (p: P) => P;
}

export interface SymbolDef {
  typ: string;
  label: string;
  /** kürzerer Name für die Symbolleiste (Standard: label) */
  kurz?: string;
  gruppe: Gruppe;
  /** Anzahl der Griffpunkte; 'n' = beliebig viele (Polygon) */
  punkte: number | 'n';
  /** bei punkte 'n': Mindestanzahl (Standard 3) */
  minPunkte?: number;
  /** bei punkte 'n': im Editor Punkt für Punkt zeichnen (antippen, Startpunkt schließt, Doppelklick beendet) */
  punktweise?: boolean;
  /** Punkte beim Einfügen, relativ zum Einfügepunkt */
  start: P[];
  felder: readonly Feld[];
  /** Spiegeln erlaubt (nicht bei Texten); Standard: ja */
  spiegelbar?: boolean;
  /** Griffpunkte beim Ziehen auf 15°-Winkel einrasten (nicht bei rechtwinkligen Leitungen); Standard: ja */
  winkelRasten?: boolean;
  /** Linienzug für die Trefferfläche im Editor (Standard: die Griffpunkte) */
  trefferPunkte?: (k: Kontext) => P[];
  /**
   * SVG-Fragment. Symbole mit einem Punkt zeichnen lokal (Ursprung = Bezugspunkt, vor Drehung
   * und Spiegelung); alle anderen in absoluten Koordinaten.
   */
  zeichnen: (k: Kontext) => string;
  /** Beschriftung in absoluten Koordinaten (wird nicht mitgedreht) */
  text?: (k: Kontext) => string;
  /** Einrast-Punkte (im selben Koordinatensystem wie `zeichnen`) */
  anker: (k: Kontext) => P[];
  /** Kanten zum Einrasten (optional) */
  kanten?: (k: Kontext) => [P, P][];
  /** umschließendes Rechteck der Form (im selben Koordinatensystem wie `zeichnen`) */
  grenzen: (k: Kontext) => Box;
  /** umschließendes Rechteck der Beschriftung (absolut) */
  textGrenzen?: (k: Kontext) => Box | null;
}
