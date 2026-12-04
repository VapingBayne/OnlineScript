/**
 * Lädt alle Inhalte, baut den Baum Fach → Kapitel → Unterkapitel, prüft
 * Querverweise und bricht den Build mit verständlicher Meldung ab, wenn
 * etwas nicht passt.
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import {
  vergleicheKapitel,
  zerlegeKapitelId,
  zerlegeUnterkapitelId,
  zerlegeZusatzId,
} from '@core/lib/kapitel';
import { countSimulations } from '@core/lib/simulations-count';

export type FachEintrag = CollectionEntry<'faecher'>;
export type QuizEintrag = CollectionEntry<'quizzes'>;
export type UebungenEintrag = CollectionEntry<'uebungen'>;

export interface UnterkapitelInfo {
  eintrag: CollectionEntry<'unterkapitel'>;
  fach: string;
  kapitel: string;
  slug: string;
  /** z. B. "3.6" */
  nummer: string;
  /** Anzahl der Simulationen auf der Theorieseite */
  simulationen: number;
  quiz?: QuizEintrag;
  uebungen?: UebungenEintrag;
}

export interface KapitelInfo {
  eintrag: CollectionEntry<'kapitel'>;
  fach: string;
  slug: string;
  /** sichtbare Unterkapitel, sortiert */
  unterkapitel: UnterkapitelInfo[];
}

export interface Inhalte {
  faecher: FachEintrag[];
  /** sichtbare Kapitel, sortiert nach Fach, Jahrgang, Nummer */
  kapitel: KapitelInfo[];
}

/**
 * Entwürfe sind im Entwicklungsmodus sichtbar – im Build nur, wenn
 * PUBLIC_ENTWUERFE_ZEIGEN=true gesetzt ist (z. B. für eine Vorschau-Version).
 */
export const zeigeEntwuerfe = import.meta.env.DEV || import.meta.env.PUBLIC_ENTWUERFE_ZEIGEN === 'true';

let cache: Promise<Inhalte> | undefined;

export function ladeInhalte(): Promise<Inhalte> {
  cache ??= lade();
  return cache;
}

async function lade(): Promise<Inhalte> {
  const [faecher, alleKapitel, alleUnterkapitel, quizzes, uebungen] = await Promise.all([
    getCollection('faecher'),
    getCollection('kapitel'),
    getCollection('unterkapitel'),
    getCollection('quizzes'),
    getCollection('uebungen'),
  ]);

  faecher.sort((a, b) => a.data.reihenfolge - b.data.reihenfolge);
  const fachIds = new Set(faecher.map((f) => f.id));

  // Kapitel
  const kapitelNach = new Map<string, KapitelInfo>();
  for (const eintrag of alleKapitel) {
    const { fach, kapitel } = zerlegeKapitelId(eintrag.id);
    const datei = `src/content/chapters/${eintrag.id}.yaml`;
    if (!fachIds.has(fach)) {
      throw new Error(`${datei}: Das Fach „${fach}“ gibt es nicht in src/content/subjects/.`);
    }
    const schluessel = `${fach}/${kapitel}`;
    if (kapitelNach.has(schluessel)) {
      throw new Error(`${datei}: Den Kapitel-Slug „${kapitel}“ gibt es im Fach „${fach}“ bereits.`);
    }
    kapitelNach.set(schluessel, { eintrag, fach, slug: kapitel, unterkapitel: [] });
  }

  // Unterkapitel
  const unterNach = new Map<string, UnterkapitelInfo>();
  for (const eintrag of alleUnterkapitel) {
    const { fach, kapitel, slug } = zerlegeUnterkapitelId(eintrag.id);
    const datei = `src/content/chapters/${eintrag.id}.mdx`;
    const k = kapitelNach.get(`${fach}/${kapitel}`);
    if (!k) {
      throw new Error(`${datei}: Im Ordner fehlt die Datei kapitel.yaml (Titel, Nummer, Jahrgang des Kapitels).`);
    }
    const schluessel = `${fach}/${kapitel}/${slug}`;
    if (unterNach.has(schluessel)) {
      throw new Error(`${datei}: Den Unterkapitel-Slug „${slug}“ gibt es in diesem Kapitel bereits.`);
    }
    const info: UnterkapitelInfo = {
      eintrag,
      fach,
      kapitel,
      slug,
      nummer: `${k.eintrag.data.nummer}.${eintrag.data.nummer}`,
      simulationen: countSimulations({ bloecke: eintrag.data.bloecke, body: eintrag.body }),
    };
    unterNach.set(schluessel, info);
    if (zeigeEntwuerfe || eintrag.data.status === 'fertig') k.unterkapitel.push(info);
  }

  // Quizzes und Übungen
  for (const quiz of quizzes) finde(unterNach, quiz.id, 'Quiz', 'quizzes').quiz = quiz;
  for (const u of uebungen) finde(unterNach, u.id, 'Übungen', 'uebungen').uebungen = u;

  const fachReihenfolge = new Map(faecher.map((f, i) => [f.id, i]));
  const kapitel = [...kapitelNach.values()]
    .filter((k) => zeigeEntwuerfe || k.unterkapitel.length > 0)
    .sort(
      (a, b) =>
        fachReihenfolge.get(a.fach)! - fachReihenfolge.get(b.fach)! ||
        vergleicheKapitel(a.eintrag.data, b.eintrag.data),
    );
  for (const k of kapitel) k.unterkapitel.sort((a, b) => a.eintrag.data.nummer - b.eintrag.data.nummer);

  return { faecher, kapitel };
}

function finde(unter: Map<string, UnterkapitelInfo>, id: string, art: string, ordner: string): UnterkapitelInfo {
  const { fach, kapitel, slug } = zerlegeZusatzId(id, art);
  const u = unter.get(`${fach}/${kapitel}/${slug}`);
  if (!u) {
    throw new Error(
      `src/content/${ordner}/${id}.yaml: Es gibt kein Unterkapitel „${slug}“ im Kapitel „${kapitel}“ (Fach „${fach}“). ` +
        'Ordner und Dateiname müssen den Slugs ohne Nummer entsprechen.',
    );
  }
  return u;
}

// ---------------------------------------------------------------- Abfragen

export async function fachZu(id: string): Promise<FachEintrag> {
  const fach = (await ladeInhalte()).faecher.find((f) => f.id === id);
  if (!fach) throw new Error(`Unbekanntes Fach „${id}“.`);
  return fach;
}

export async function kapitelDesFachs(fach: string): Promise<KapitelInfo[]> {
  return (await ladeInhalte()).kapitel.filter((k) => k.fach === fach);
}

/** Alle sichtbaren Unterkapitel eines Fachs in Lesereihenfolge. */
export async function unterkapitelDesFachs(fach: string): Promise<UnterkapitelInfo[]> {
  return (await kapitelDesFachs(fach)).flatMap((k) => k.unterkapitel);
}

export async function kapitelZu(fach: string, slug: string): Promise<KapitelInfo> {
  const k = (await kapitelDesFachs(fach)).find((x) => x.slug === slug);
  if (!k) throw new Error(`Unbekanntes Kapitel „${fach}/${slug}“.`);
  return k;
}

/** Für getStaticPaths der Kapitelübersichten. */
export async function kapitelSeiten() {
  const { kapitel } = await ladeInhalte();
  return kapitel.map((k) => ({ params: { fach: k.fach, kapitel: k.slug }, props: { k } }));
}

/** Für getStaticPaths der Unterkapitel-Seiten (Theorie, Quiz, Übungen, Druck). */
export async function unterkapitelSeiten(bedingung: (u: UnterkapitelInfo) => boolean = () => true) {
  const { kapitel } = await ladeInhalte();
  return kapitel
    .flatMap((k) => k.unterkapitel)
    .filter(bedingung)
    .map((u) => ({
      params: { fach: u.fach, kapitel: u.kapitel, unterkapitel: u.slug },
      props: { u },
    }));
}
