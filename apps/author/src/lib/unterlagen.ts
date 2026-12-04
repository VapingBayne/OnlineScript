/**
 * Unterlagen (PDFs von Kolleg:innen): Prüfen und Hochladen durch den Admin.
 * Aufbereitet werden sie am Entwicklungsrechner (npm run unterlagen:holen, siehe docs/import.md).
 */
import type { Db } from './supabase';

export const UNTERLAGEN_MAX_GROESSE = 50 * 1024 * 1024;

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
  /** Profil-ID der Urheberin / des Urhebers oder leer */
  urheberId: string;
  /** freier Name, wenn es noch kein Konto gibt */
  urheberName: string;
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
    urheberId: text('urheber_id'),
    urheberName: text('urheber_name'),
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
  if (!d.urheberId && d.urheberName.length < 2) return 'Bitte die Urheberin / den Urheber wählen oder den Namen eintragen.';
  if (!d.einverstaendnis) return 'Bitte bestätigen, dass die Urheberin / der Urheber einverstanden ist.';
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
 * Lädt das PDF in den privaten Bucket (Ordner des Admins) und legt den Eintrag an.
 * Schlägt der Eintrag fehl, wird die Datei wieder entfernt.
 */
export async function unterlageHochladen(db: Db, adminId: string, d: UnterlageDaten): Promise<string> {
  const datei = d.datei!;
  const pfad = `${adminId}/unterlagen/${crypto.randomUUID()}.pdf`;
  const { error: fehlerUpload } = await db.storage
    .from('privat')
    .upload(pfad, datei, { contentType: 'application/pdf', upsert: false });
  if (fehlerUpload) throw new Error(`Hochladen fehlgeschlagen: ${fehlerUpload.message}`);

  const { data, error } = await db
    .from('unterlagen')
    .insert({
      titel: d.titel,
      fach: d.fach || null,
      urheber_id: d.urheberId || null,
      urheber_name: d.urheberId ? null : d.urheberName,
      kurs_id: d.kursId || null,
      einverstaendnis: true,
      notiz: d.notiz || null,
      pfad,
      dateiname: dateinameBereinigen(datei.name),
      groesse_bytes: datei.size,
      hochgeladen_von: adminId,
    })
    .select('id')
    .single();
  if (error || !data) {
    await db.storage.from('privat').remove([pfad]);
    throw new Error(`Speichern fehlgeschlagen: ${error?.message ?? 'unbekannt'}`);
  }
  return data.id;
}
