/** Medien (Bilder, PDFs): erlaubte Typen und Hochladen in den privaten Bucket */
import type { Db } from './supabase';

export const ERLAUBTE_TYPEN: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'application/pdf': '.pdf',
};

export const MAX_GROESSE = 20 * 1024 * 1024;

import type { MediumKurz } from '../components/editor/typen';
export type { MediumKurz };

export const medienUrl = (id: string) => `/medien/${id}`;

export const istBild = (mime: string | null | undefined) => !!mime && mime.startsWith('image/');

export interface UploadDaten {
  datei: File;
  alt: string;
  urheber: string;
  rechteBestaetigt: boolean;
  pruefen: boolean;
}

/** prüft die Angaben; gibt eine Fehlermeldung zurück oder null */
export function uploadPruefen(d: UploadDaten): string | null {
  if (!d.datei || d.datei.size === 0) return 'Bitte eine Datei auswählen.';
  if (!(d.datei.type in ERLAUBTE_TYPEN)) return 'Erlaubt sind PNG, JPG, WebP, GIF, SVG und PDF.';
  if (d.datei.size > MAX_GROESSE) return 'Die Datei ist größer als 20 MB.';
  if (d.alt.trim().length < 5) return 'Bitte beschreiben, was zu sehen ist (mindestens 5 Zeichen) – das ist der Alternativtext.';
  if (!d.rechteBestaetigt) return 'Bitte bestätigen, dass du die Datei selbst erstellt hast oder die Rechte daran besitzt.';
  return null;
}

/**
 * Lädt eine Datei in den privaten Bucket (Ordner des Benutzers) und legt den Medien-Eintrag an.
 * Veröffentlicht (Bucket „oeffentlich“) wird erst bei der Freigabe durch den Admin.
 */
export async function hochladen(db: Db, benutzerId: string, d: UploadDaten): Promise<MediumKurz> {
  const endung = ERLAUBTE_TYPEN[d.datei.type]!;
  const pfad = `${benutzerId}/${crypto.randomUUID()}${endung}`;
  const { error: fehlerUpload } = await db.storage
    .from('privat')
    .upload(pfad, d.datei, { contentType: d.datei.type, upsert: false });
  if (fehlerUpload) throw new Error(`Hochladen fehlgeschlagen: ${fehlerUpload.message}`);

  const { data, error } = await db
    .from('medien')
    .insert({
      bucket: 'privat',
      pfad,
      alt: d.alt.trim(),
      urheber: d.urheber.trim() || null,
      mime_typ: d.datei.type,
      groesse_bytes: d.datei.size,
      rechte_bestaetigt: true,
      pruefen: d.pruefen,
      hochgeladen_von: benutzerId,
    })
    .select('id, alt, mime_typ, pruefen, bucket')
    .single();
  if (error || !data) throw new Error(`Speichern fehlgeschlagen: ${error?.message ?? 'unbekannt'}`);
  return { ...data, url: medienUrl(data.id) };
}
