import type { Frage } from '@kern/lib/quiz';

/** Zur Build-Zeit vorbereitete Texte (Markdown + Formeln → HTML). */
export interface FrageHtml {
  frage: string;
  erklaerung?: string;
  /** Antwortmöglichkeiten bei Einfach-/Mehrfachauswahl */
  optionen?: string[];
  /** linke Seite der Zuordnung */
  links?: string[];
}

export interface VorbereiteteFrage {
  daten: Frage;
  html: FrageHtml;
}
