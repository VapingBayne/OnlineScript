/**
 * Reine Hilfsfunktionen rund um Kapitel und Unterkapitel
 * (ohne Astro-Abhängigkeit, testbar).
 *
 * Ablage:
 *   kapitel/<fach>/<nr>-<kapitel>/kapitel.yaml        → Kapitel
 *   kapitel/<fach>/<nr>-<kapitel>/<nr>-<unterkap>.mdx → Unterkapitel
 *   quizzes|uebungen/<fach>/<kapitel>/<unterkap>.yaml → Zusatzinhalte
 */

export interface Sortierdaten {
  jahrgang: number;
  nummer: number;
}

/** `01-auflagerreaktionen` → `auflagerreaktionen` */
export function entferneNummer(name: string): string {
  return name.replace(/^\d+-/, '');
}

function teile(id: string, anzahl: number, fehler: string): string[] {
  const t = id.split('/');
  if (t.length !== anzahl || t.some((x) => !x)) throw new Error(fehler);
  return t;
}

/** `technische-mechanik/03-analytische-methoden/kapitel` → Fach + Kapitel-Slug */
export function zerlegeKapitelId(id: string): { fach: string; kapitel: string } {
  const [fach, ordner] = teile(
    id,
    3,
    `Kapitel „${id}“ liegt nicht im erwarteten Ordner. Erwartet: src/content/chapters/<fach>/<nr>-<kapitel>/kapitel.yaml`,
  );
  return { fach: fach!, kapitel: entferneNummer(ordner!) };
}

/** `technische-mechanik/03-analytische-methoden/06-einfeldtraeger` → Fach, Kapitel, Slug */
export function zerlegeUnterkapitelId(id: string): { fach: string; kapitel: string; slug: string } {
  const [fach, ordner, datei] = teile(
    id,
    3,
    `Unterkapitel „${id}“ liegt nicht im erwarteten Ordner. Erwartet: src/content/chapters/<fach>/<nr>-<kapitel>/<nr>-<unterkapitel>.mdx`,
  );
  return { fach: fach!, kapitel: entferneNummer(ordner!), slug: entferneNummer(datei!) };
}

/** ID einer Quiz- oder Übungsdatei: `<fach>/<kapitel>/<unterkapitel>` (ohne Nummern) */
export function zerlegeZusatzId(id: string, art: string): { fach: string; kapitel: string; slug: string } {
  const [fach, kapitel, slug] = teile(
    id,
    3,
    `${art} „${id}“ liegt nicht im erwarteten Ordner <fach>/<kapitel>/<unterkapitel>.yaml`,
  );
  return { fach: fach!, kapitel: kapitel!, slug: slug! };
}

export function vergleicheKapitel(a: Sortierdaten, b: Sortierdaten): number {
  return a.jahrgang - b.jahrgang || a.nummer - b.nummer;
}

/** Gruppiert nach Jahrgang (aufsteigend), innerhalb sortiert nach Nummer. */
export function gruppiereNachJahrgang<T>(
  liste: readonly T[],
  daten: (eintrag: T) => Sortierdaten,
): { jahrgang: number; kapitel: T[] }[] {
  const sortiert = [...liste].sort((a, b) => vergleicheKapitel(daten(a), daten(b)));
  const gruppen: { jahrgang: number; kapitel: T[] }[] = [];
  for (const k of sortiert) {
    const j = daten(k).jahrgang;
    const letzte = gruppen.at(-1);
    if (letzte && letzte.jahrgang === j) letzte.kapitel.push(k);
    else gruppen.push({ jahrgang: j, kapitel: [k] });
  }
  return gruppen;
}

/** Vorheriges und nächstes Element einer bereits sortierten Liste. */
export function nachbarn<T>(liste: readonly T[], index: number): { vorher?: T; nachher?: T } {
  return {
    vorher: index > 0 ? liste[index - 1] : undefined,
    nachher: index >= 0 && index < liste.length - 1 ? liste[index + 1] : undefined,
  };
}
