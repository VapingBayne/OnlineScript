/**
 * Erzeugt interne Links relativ zur Basis-URL (falls die Seite später in einem
 * Unterordner gehostet wird).
 */
export function pfad(...teile: string[]): string {
  const basis = import.meta.env.BASE_URL.replace(/\/$/, '');
  const rest = teile
    .map((t) => t.replace(/^\/+|\/+$/g, ''))
    .filter(Boolean)
    .join('/');
  return rest ? `${basis}/${rest}/` : `${basis}/`;
}

/** Pfad zu einer Datei in `public/` (ohne abschließenden Schrägstrich). */
export function dateiPfad(datei: string): string {
  const basis = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${basis}/${datei.replace(/^\/+/, '')}`;
}

export const kapitelPfad = (fach: string, kapitel: string) => pfad(fach, kapitel);

export const unterkapitelPfad = (
  u: { fach: string; kapitel: string; slug: string },
  unterseite?: 'quiz' | 'uebungen' | 'druck',
) => pfad(u.fach, u.kapitel, u.slug, unterseite ?? '');
