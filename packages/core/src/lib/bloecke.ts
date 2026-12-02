/**
 * Hilfen für Inhaltsblöcke, die Lernseite und Autoren-App gemeinsam nutzen.
 */
import GithubSlugger from 'github-slugger';
import type { Block } from '../schemas/bloecke';
import { ueberschriftenAusMarkdown, type Slugger, type Ueberschrift } from './markdown';

export function neuerSlugger(): Slugger {
  return new GithubSlugger();
}

/**
 * Alle Markdown-Texte in Darstellungsreihenfolge (auch in Beispielen), jeweils mit der Block-ID.
 * Bloecke.astro rendert genau in dieser Reihenfolge – dadurch stimmen die Überschriften-IDs
 * mit dem Inhaltsverzeichnis überein.
 */
export function texteInReihenfolge(bloecke: readonly Block[]): { id: string; markdown: string }[] {
  const liste: { id: string; markdown: string }[] = [];
  for (const b of bloecke) {
    if (b.typ === 'beispiel') {
      for (const u of b.inhalt) if ('markdown' in u) liste.push({ id: u.id, markdown: u.markdown });
    } else if ('markdown' in b) {
      liste.push({ id: b.id, markdown: b.markdown });
    }
  }
  return liste;
}

/** Überschriften eines Bausteins (für das Inhaltsverzeichnis) */
export function ueberschriften(bloecke: readonly Block[]): Ueberschrift[] {
  const slugger = neuerSlugger();
  return texteInReihenfolge(bloecke).flatMap((t) => ueberschriftenAusMarkdown(t.markdown, slugger));
}
