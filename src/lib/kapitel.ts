/**
 * Reine Hilfsfunktionen rund um Kapitel (ohne Astro-Abhängigkeit, testbar).
 */

export interface KapitelSortierdaten {
  jahrgang: number;
  nummer: number;
}

/**
 * Zerlegt eine Eintrags-ID wie `technische-mechanik/01-auflagerreaktionen`
 * in Ordner (= Fach) und Kapitel-Slug (ohne Nummernpräfix).
 */
export function zerlegeKapitelId(id: string): { fach: string; slug: string } {
  const teile = id.split('/');
  if (teile.length !== 2 || !teile[0] || !teile[1]) {
    throw new Error(
      `Kapitel „${id}“ liegt nicht im erwarteten Ordner. Erwartet: src/content/kapitel/<fach>/<nr>-<slug>.mdx`,
    );
  }
  return { fach: teile[0], slug: entferneNummer(teile[1]) };
}

/** `01-auflagerreaktionen` → `auflagerreaktionen` */
export function entferneNummer(dateiname: string): string {
  return dateiname.replace(/^\d+-/, '');
}

/**
 * Zerlegt die ID einer Quiz- oder Übungsdatei (`<fach>/<kapitel-slug>`).
 */
export function zerlegeZuordnungsId(id: string, art: string): { fach: string; slug: string } {
  const teile = id.split('/');
  if (teile.length !== 2 || !teile[0] || !teile[1]) {
    throw new Error(`${art} „${id}“ liegt nicht im erwarteten Ordner <fach>/<kapitel-slug>.yaml`);
  }
  return { fach: teile[0], slug: teile[1] };
}

export function vergleicheKapitel(a: KapitelSortierdaten, b: KapitelSortierdaten): number {
  return a.jahrgang - b.jahrgang || a.nummer - b.nummer;
}

/** Gruppiert nach Jahrgang (aufsteigend), innerhalb sortiert nach Nummer. */
export function gruppiereNachJahrgang<T>(
  liste: readonly T[],
  daten: (eintrag: T) => KapitelSortierdaten,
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
