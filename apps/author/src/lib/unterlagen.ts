/**
 * Unterlagen (PDFs von Lehrkräften): Prüfen und Hochladen durch die Lehrkraft selbst.
 * Aufbereitet werden sie am Entwicklungsrechner (npm run unterlagen:holen, siehe docs/import.md).
 */
import type { Db } from './supabase';

export const UNTERLAGEN_MAX_GROESSE = 50 * 1024 * 1024;

/**
 * Fassung des Einverständnistexts; wird mit jeder Unterlage gespeichert (Nachweis).
 * Bei jeder inhaltlichen Änderung von NUTZUNGSRECHTE oder EINVERSTAENDNIS erhöhen.
 */
export const UNTERLAGEN_FASSUNG = '2026-12';

/** Erläuterung der Nutzungsrechte (Absätze), angezeigt über dem Einverständnis */
export const NUTZUNGSRECHTE = [
  'Deine Unterlagen werden für die Plattform aufbereitet (Gliederung, Formeln, Abbildungen, Simulationen, Quizzes, Übungen) und stehen danach den Lehrkräften und Schülerinnen und Schülern der Schule zur Verfügung.',
  'Damit der Unterricht verlässlich planbar bleibt, gilt dieses Nutzungsrecht zeitlich unbegrenzt – auch wenn du die Schule verlässt oder an eine andere Schule wechselst.',
  'Du behältst dein Urheberrecht und kannst deine Unterlagen weiterhin selbst frei verwenden. Für dich und deine Schülerinnen und Schüler ist die Nutzung kostenlos.',
] as const;

/** Wortlaut des Pflicht-Häkchens */
export const EINVERSTAENDNIS =
  'Ich habe die Unterlagen selbst erstellt bzw. besitze die Rechte daran. Ich bin einverstanden, dass sie wie unter „Nutzungsrechte“ beschrieben aufbereitet, veröffentlicht und von der Schule genutzt werden – auch nach meinem Ausscheiden oder einem Schulwechsel.';

export type UnterlageStatus = 'offen' | 'in_arbeit' | 'uebernommen' | 'verworfen';

export const UNTERLAGE_STATUS_LABEL: Record<UnterlageStatus, string> = {
  offen: 'offen',
  in_arbeit: 'in Arbeit',
  uebernommen: 'übernommen',
  verworfen: 'verworfen',
};

/** Statuswechsel, die der Admin in der App von Hand setzen darf */
export const STATUS_WECHSEL: Record<UnterlageStatus, UnterlageStatus[]> = {
  offen: ['verworfen'],
  in_arbeit: ['offen', 'uebernommen', 'verworfen'],
  uebernommen: ['in_arbeit'],
  verworfen: ['offen'],
};

export interface UnterlageDaten {
  datei: File | null;
  titel: string;
  fach: string;
  /** Kurs-ID oder leer = neuer Kurs aus dem Fach */
  kursId: string;
  einverstaendnis: boolean;
  notiz: string;
}

export function unterlageAusFormular(form: FormData): UnterlageDaten {
  const text = (name: string) => String(form.get(name) ?? '').trim();
  const datei = form.get('datei');
  return {
    datei: datei instanceof File ? datei : null,
    titel: text('titel'),
    fach: text('fach'),
    kursId: text('kurs_id'),
    einverstaendnis: form.get('einverstaendnis') === 'ja',
    notiz: text('notiz'),
  };
}

const istPdf = (datei: File) => datei.type === 'application/pdf' || datei.name.toLowerCase().endsWith('.pdf');

/** prüft die Angaben; gibt eine Fehlermeldung zurück oder null */
export function unterlagePruefen(d: UnterlageDaten): string | null {
  if (!d.datei || d.datei.size === 0) return 'Bitte eine PDF-Datei auswählen.';
  if (!istPdf(d.datei)) return 'Bitte eine PDF-Datei hochladen.';
  if (d.datei.size > UNTERLAGEN_MAX_GROESSE) return 'Die Datei ist größer als 50 MB.';
  if (d.titel.length < 2) return 'Bitte einen Titel angeben.';
  if (!d.fach && !d.kursId) return 'Bitte ein Fach wählen (für den neuen Kurs).';
  if (!d.einverstaendnis) return 'Bitte bestätige, dass du mit der Nutzung einverstanden bist.';
  return null;
}

/** sicherer Dateiname für die Ablage am Entwicklungsrechner */
export function dateinameBereinigen(name: string): string {
  const ohnePfad = name.split(/[\\/]/).pop() ?? '';
  const sauber = ohnePfad
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .replace(/^[._]+/, '')
    .slice(0, 120);
  return /\.pdf$/i.test(sauber) ? sauber : `${sauber || 'unterlage'}.pdf`;
}

/**
 * Lädt das PDF in den privaten Bucket (eigener Ordner) und legt den Eintrag an; Urheber:in ist,
 * wer hochlädt. Schlägt der Eintrag fehl, wird die Datei wieder entfernt.
 */
export async function unterlageHochladen(db: Db, benutzerId: string, d: UnterlageDaten): Promise<string> {
  const datei = d.datei!;
  const pfad = `${benutzerId}/unterlagen/${crypto.randomUUID()}.pdf`;
  const { error: fehlerUpload } = await db.storage
    .from('privat')
    .upload(pfad, datei, { contentType: 'application/pdf', upsert: false });
  if (fehlerUpload) throw new Error(`Hochladen fehlgeschlagen: ${fehlerUpload.message}`);

  const { data, error } = await db
    .from('unterlagen')
    .insert({
      titel: d.titel,
      fach: d.fach || null,
      urheber_id: benutzerId,
      kurs_id: d.kursId || null,
      einverstaendnis: true,
      einverstaendnis_fassung: UNTERLAGEN_FASSUNG,
      notiz: d.notiz || null,
      pfad,
      dateiname: dateinameBereinigen(datei.name),
      groesse_bytes: datei.size,
      hochgeladen_von: benutzerId,
    })
    .select('id')
    .single();
  if (error || !data) {
    await db.storage.from('privat').remove([pfad]);
    throw new Error(`Speichern fehlgeschlagen: ${error?.message ?? 'unbekannt'}`);
  }
  return data.id;
}
