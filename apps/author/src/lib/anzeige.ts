/** kleine Helfer für die Anzeige (Status, Datum) */

export type Status = 'entwurf' | 'eingereicht' | 'freigegeben' | 'gesperrt';

export const STATUS_LABEL: Record<Status, string> = {
  entwurf: 'Entwurf',
  eingereicht: 'zur Prüfung eingereicht',
  freigegeben: 'freigegeben',
  gesperrt: 'gesperrt',
};

const datumFormat = new Intl.DateTimeFormat('de-AT', { dateStyle: 'medium', timeStyle: 'short' });
export const datum = (iso: string | null | undefined) => (iso ? datumFormat.format(new Date(iso)) : '–');

/** Titel → Slug (Kleinbuchstaben, Umlaute als ae/oe/ue, ß als ss) */
export function zuSlug(titel: string): string {
  return titel
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/** eine Liste aus Formularfeldern (Zeilen bzw. Komma-getrennt) */
export const zeilen = (wert: FormDataEntryValue | null) =>
  String(wert ?? '')
    .split('\n')
    .map((z) => z.trim())
    .filter(Boolean);

export const kommaListe = (wert: FormDataEntryValue | null) =>
  String(wert ?? '')
    .split(',')
    .map((z) => z.trim())
    .filter(Boolean);
