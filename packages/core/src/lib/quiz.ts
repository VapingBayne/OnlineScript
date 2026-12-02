/**
 * Quiz-Auswertung. Bewusst ohne Abhängigkeiten zu Astro oder dem Browser,
 * damit dieselbe Logik ab Phase 2 auch serverseitig laufen kann.
 *
 * Antworten werden als `unknown` entgegengenommen und zur Laufzeit geprüft,
 * weil sie später auch aus gespeicherten JSON-Daten kommen können.
 */
import { parseZahl } from './format';

export const STANDARD_TOLERANZ = 0.01;

interface FrageBasis {
  frage: string;
  erklaerung?: string;
  punkte?: number;
}

export interface EinfachauswahlFrage extends FrageBasis {
  typ: 'einfachauswahl';
  antworten: string[];
  /** Index der richtigen Antwort (0-basiert) */
  richtig: number;
}

export interface MehrfachauswahlFrage extends FrageBasis {
  typ: 'mehrfachauswahl';
  antworten: string[];
  /** Indizes aller richtigen Antworten (0-basiert) */
  richtig: number[];
}

export interface ZahlFrage extends FrageBasis {
  typ: 'zahl';
  richtig: number;
  /** relative Toleranz, z. B. 0.01 = ±1 % */
  toleranz?: number;
  einheit?: string;
}

export interface WahrFalschFrage extends FrageBasis {
  typ: 'wahrfalsch';
  richtig: boolean;
}

export interface ZuordnungFrage extends FrageBasis {
  typ: 'zuordnung';
  /** Jedes `links` gehört zum `rechts` desselben Paares. */
  paare: { links: string; rechts: string }[];
}

export type Frage =
  | EinfachauswahlFrage
  | MehrfachauswahlFrage
  | ZahlFrage
  | WahrFalschFrage
  | ZuordnungFrage;

export type FrageTyp = Frage['typ'];

export interface QuizDefinition {
  bestehensgrenze: number;
  fragen: Frage[];
}

export interface FrageErgebnis {
  beantwortet: boolean;
  richtig: boolean;
  punkte: number;
  maxPunkte: number;
}

export interface QuizErgebnis {
  punkte: number;
  maxPunkte: number;
  /** Anteil der erreichten Punkte (0 … 1) */
  anteil: number;
  bestanden: boolean;
  fragen: FrageErgebnis[];
}

/** Prüft, ob `wert` innerhalb der relativen Toleranz um `soll` liegt. */
export function imToleranzbereich(wert: number, soll: number, toleranz = STANDARD_TOLERANZ): boolean {
  const abweichung = Math.abs(wert - soll);
  // Bei Sollwert 0 ist eine relative Toleranz sinnlos → absolut prüfen.
  const erlaubt = soll === 0 ? toleranz : Math.abs(soll) * toleranz;
  return abweichung <= erlaubt + 1e-12;
}

function istIndex(x: unknown): x is number {
  return typeof x === 'number' && Number.isInteger(x) && x >= 0;
}

function alsZahl(antwort: unknown): number | null {
  if (typeof antwort === 'number') return Number.isFinite(antwort) ? antwort : null;
  if (typeof antwort === 'string') return parseZahl(antwort);
  return null;
}

/** Wurde die Frage (vollständig) beantwortet? */
export function istBeantwortet(frage: Frage, antwort: unknown): boolean {
  switch (frage.typ) {
    case 'einfachauswahl':
      return istIndex(antwort);
    case 'mehrfachauswahl':
      return Array.isArray(antwort) && antwort.length > 0;
    case 'zahl':
      return alsZahl(antwort) !== null;
    case 'wahrfalsch':
      return typeof antwort === 'boolean';
    case 'zuordnung':
      return (
        Array.isArray(antwort) &&
        antwort.length === frage.paare.length &&
        antwort.every((a) => istIndex(a))
      );
  }
}

/** Ist die Antwort richtig? Unbeantwortete Fragen sind nie richtig. */
export function istRichtig(frage: Frage, antwort: unknown): boolean {
  if (!istBeantwortet(frage, antwort)) return false;

  switch (frage.typ) {
    case 'einfachauswahl':
      return antwort === frage.richtig;
    case 'mehrfachauswahl': {
      const gewaehlt = new Set(antwort as unknown[]);
      const soll = new Set(frage.richtig);
      if (gewaehlt.size !== soll.size) return false;
      for (const i of soll) if (!gewaehlt.has(i)) return false;
      return true;
    }
    case 'zahl': {
      const wert = alsZahl(antwort);
      return wert !== null && imToleranzbereich(wert, frage.richtig, frage.toleranz);
    }
    case 'wahrfalsch':
      return antwort === frage.richtig;
    case 'zuordnung':
      // Antwort[i] = Index des gewählten Paares für die linke Seite i
      return (antwort as number[]).every((gewaehlt, i) => gewaehlt === i);
  }
}

export function bewerteFrage(frage: Frage, antwort: unknown): FrageErgebnis {
  const maxPunkte = frage.punkte ?? 1;
  const beantwortet = istBeantwortet(frage, antwort);
  const richtig = beantwortet && istRichtig(frage, antwort);
  return { beantwortet, richtig, punkte: richtig ? maxPunkte : 0, maxPunkte };
}

/**
 * Bewertet ein ganzes Quiz. `antworten[i]` gehört zu `quiz.fragen[i]`.
 */
export function bewerteQuiz(quiz: QuizDefinition, antworten: readonly unknown[]): QuizErgebnis {
  const fragen = quiz.fragen.map((f, i) => bewerteFrage(f, antworten[i]));
  const punkte = fragen.reduce((s, f) => s + f.punkte, 0);
  const maxPunkte = fragen.reduce((s, f) => s + f.maxPunkte, 0);
  const anteil = maxPunkte > 0 ? punkte / maxPunkte : 0;
  return {
    punkte,
    maxPunkte,
    anteil,
    bestanden: maxPunkte > 0 && anteil >= quiz.bestehensgrenze - 1e-9,
    fragen,
  };
}

/** Mischt eine Liste (Fisher-Yates) und gibt eine neue Liste zurück. */
export function mische<T>(liste: readonly T[], zufall: () => number = Math.random): T[] {
  const kopie = [...liste];
  for (let i = kopie.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [kopie[i], kopie[j]] = [kopie[j]!, kopie[i]!];
  }
  return kopie;
}
