/**
 * Lädt alle Inhalte, prüft Querverweise (Fach ↔ Kapitel ↔ Quiz/Übungen) und
 * bricht den Build mit verständlicher Meldung ab, wenn etwas nicht passt.
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { vergleicheKapitel, zerlegeKapitelId, zerlegeZuordnungsId } from './kapitel';

export type FachEintrag = CollectionEntry<'faecher'>;
export type QuizEintrag = CollectionEntry<'quizzes'>;
export type UebungenEintrag = CollectionEntry<'uebungen'>;

export interface KapitelInfo {
  eintrag: CollectionEntry<'kapitel'>;
  fach: string;
  slug: string;
  quiz?: QuizEintrag;
  uebungen?: UebungenEintrag;
}

export interface Inhalte {
  faecher: FachEintrag[];
  /** sichtbare Kapitel, sortiert nach Fach, Jahrgang und Nummer */
  kapitel: KapitelInfo[];
}

/** Entwürfe sind nur im Entwicklungsmodus sichtbar. */
export const zeigeEntwuerfe = import.meta.env.DEV;

let cache: Promise<Inhalte> | undefined;

export function ladeInhalte(): Promise<Inhalte> {
  cache ??= lade();
  return cache;
}

async function lade(): Promise<Inhalte> {
  const [faecher, alleKapitel, quizzes, uebungen] = await Promise.all([
    getCollection('faecher'),
    getCollection('kapitel'),
    getCollection('quizzes'),
    getCollection('uebungen'),
  ]);

  faecher.sort((a, b) => a.data.reihenfolge - b.data.reihenfolge);
  const fachIds = new Set(faecher.map((f) => f.id));

  const kapitelNachSchluessel = new Map<string, KapitelInfo>();
  for (const eintrag of alleKapitel) {
    const { fach, slug } = zerlegeKapitelId(eintrag.id);
    const datei = `src/content/kapitel/${eintrag.id}.mdx`;
    if (!fachIds.has(fach)) {
      throw new Error(`${datei}: Das Fach „${fach}“ gibt es nicht in src/content/faecher/.`);
    }
    if (eintrag.data.fach !== fach) {
      throw new Error(`${datei}: „fach: ${eintrag.data.fach}“ passt nicht zum Ordner „${fach}“.`);
    }
    const schluessel = `${fach}/${slug}`;
    if (kapitelNachSchluessel.has(schluessel)) {
      throw new Error(`${datei}: Den Kapitel-Slug „${slug}“ gibt es im Fach „${fach}“ bereits.`);
    }
    kapitelNachSchluessel.set(schluessel, { eintrag, fach, slug });
  }

  for (const quiz of quizzes) {
    const k = finde(kapitelNachSchluessel, quiz.id, quiz.data.kapitel, 'Quiz', 'quizzes');
    k.quiz = quiz;
  }
  for (const u of uebungen) {
    const k = finde(kapitelNachSchluessel, u.id, u.data.kapitel, 'Übungen', 'uebungen');
    k.uebungen = u;
  }

  const fachReihenfolge = new Map(faecher.map((f, i) => [f.id, i]));
  const kapitel = [...kapitelNachSchluessel.values()]
    .filter((k) => zeigeEntwuerfe || k.eintrag.data.status === 'fertig')
    .sort(
      (a, b) =>
        fachReihenfolge.get(a.fach)! - fachReihenfolge.get(b.fach)! ||
        vergleicheKapitel(a.eintrag.data, b.eintrag.data),
    );

  return { faecher, kapitel };
}

function finde(
  kapitel: Map<string, KapitelInfo>,
  id: string,
  kapitelFeld: string,
  art: string,
  ordner: string,
): KapitelInfo {
  const { fach, slug } = zerlegeZuordnungsId(id, art);
  const datei = `src/content/${ordner}/${id}.yaml`;
  if (slug !== kapitelFeld) {
    throw new Error(`${datei}: „kapitel: ${kapitelFeld}“ passt nicht zum Dateinamen „${slug}“.`);
  }
  const k = kapitel.get(`${fach}/${slug}`);
  if (!k) {
    throw new Error(`${datei}: Es gibt kein Kapitel „${slug}“ im Fach „${fach}“.`);
  }
  return k;
}

export async function kapitelDesFachs(fach: string): Promise<KapitelInfo[]> {
  return (await ladeInhalte()).kapitel.filter((k) => k.fach === fach);
}

/** Für getStaticPaths der Kapitel-Unterseiten. */
export async function kapitelSeiten(bedingung: (k: KapitelInfo) => boolean = () => true) {
  const { kapitel } = await ladeInhalte();
  return kapitel.filter(bedingung).map((k) => ({
    params: { fach: k.fach, kapitel: k.slug },
    props: { k },
  }));
}

export async function fachZu(id: string): Promise<FachEintrag> {
  const fach = (await ladeInhalte()).faecher.find((f) => f.id === id);
  if (!fach) throw new Error(`Unbekanntes Fach „${id}“.`);
  return fach;
}
