/**
 * Skizzen des Zeichen-Editors: Ordnerbaum und Speichern (JSON + SVG-Medium).
 */
import { skizzeSvg } from '@core/sketch/render';
import type { Skizze } from '@core/sketch/types';
import type { Json } from '@core/lib/database.types';
import type { Db } from './supabase';
import { medienUrl } from './medien';

export interface Ordner {
  id: string;
  name: string;
  eltern_id: string | null;
}

export interface OrdnerKnoten extends Ordner {
  kinder: OrdnerKnoten[];
}

const nachName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'de-AT', { numeric: true });

/** flache Liste → Baum (alphabetisch sortiert); Ordner mit unbekanntem Elternordner landen oben */
export function ordnerBaum(liste: readonly Ordner[]): OrdnerKnoten[] {
  const knoten = new Map(liste.map((o) => [o.id, { ...o, kinder: [] as OrdnerKnoten[] }]));
  const wurzeln: OrdnerKnoten[] = [];
  for (const k of knoten.values()) {
    const eltern = k.eltern_id ? knoten.get(k.eltern_id) : undefined;
    (eltern ? eltern.kinder : wurzeln).push(k);
  }
  const sortieren = (l: OrdnerKnoten[]) => {
    l.sort(nachName);
    l.forEach((k) => sortieren(k.kinder));
  };
  sortieren(wurzeln);
  return wurzeln;
}

/** Pfad von der obersten Ebene bis zum Ordner (für Brotkrumen) */
export function ordnerPfad(liste: readonly Ordner[], id: string | null): Ordner[] {
  const nachId = new Map(liste.map((o) => [o.id, o]));
  const pfad: Ordner[] = [];
  let aktuell = id ? nachId.get(id) : undefined;
  while (aktuell && pfad.length < 25) {
    pfad.unshift(aktuell);
    aktuell = aktuell.eltern_id ? nachId.get(aktuell.eltern_id) : undefined;
  }
  return pfad;
}

/** alle Unterordner (rekursiv) eines Ordners, inklusive des Ordners selbst */
export function mitUnterordnern(liste: readonly Ordner[], id: string): Set<string> {
  const ids = new Set([id]);
  let gewachsen = true;
  while (gewachsen) {
    gewachsen = false;
    for (const o of liste) {
      if (o.eltern_id && ids.has(o.eltern_id) && !ids.has(o.id)) {
        ids.add(o.id);
        gewachsen = true;
      }
    }
  }
  return ids;
}

/** Auswahlliste „Verschieben nach“ mit Einrückung; `ohne` (samt Unterordnern) wird ausgelassen */
export function ordnerOptionen(liste: readonly Ordner[], ohne?: string): { id: string; label: string }[] {
  const aus = ohne ? mitUnterordnern(liste, ohne) : new Set<string>();
  const optionen: { id: string; label: string }[] = [];
  const durchlaufen = (l: OrdnerKnoten[], tiefe: number) => {
    for (const k of l) {
      if (aus.has(k.id)) continue;
      optionen.push({ id: k.id, label: `${'  '.repeat(tiefe)}${tiefe ? '└ ' : ''}${k.name}` });
      durchlaufen(k.kinder, tiefe + 1);
    }
  };
  durchlaufen(ordnerBaum(liste), 0);
  return optionen;
}

export interface SpeicherErgebnis {
  mediumId: string | null;
  hinweis: string | null;
}

/**
 * Speichert die Skizze und erzeugt bzw. ersetzt das SVG-Medium (nur mit Beschreibung und
 * mindestens einem Element). Ein bereits veröffentlichtes Medium wird nie überschrieben –
 * die Änderung soll wieder durch die Prüfung gehen, deshalb entsteht ein neues Medium.
 */
export async function skizzeSpeichern(
  db: Db,
  benutzer: { id: string; anzeigename: string },
  id: string,
  d: { titel: string; alt: string; daten: Skizze },
): Promise<SpeicherErgebnis> {
  const { data: s, error: e0 } = await db
    .from('skizzen')
    .select('id, medium:medien(id, bucket, pfad)')
    .eq('id', id)
    .is('geloescht_am', null)
    .maybeSingle();
  if (e0) throw new Error(e0.message);
  if (!s) throw new Error('Skizze nicht gefunden.');

  const { error: e1 } = await db.from('skizzen').update({ titel: d.titel, alt: d.alt, daten: d.daten as unknown as NonNullable<Json> }).eq('id', id);
  if (e1) throw new Error(`Speichern fehlgeschlagen: ${e1.message}`);

  const medium = s.medium as { id: string; bucket: string; pfad: string } | null;
  if (d.alt.length < 5 || d.daten.elemente.length === 0) {
    return {
      mediumId: medium?.id ?? null,
      hinweis:
        d.daten.elemente.length === 0
          ? null
          : 'Gespeichert. Für die Abbildung fehlt noch die Beschreibung (Alternativtext, mindestens 5 Zeichen).',
    };
  }

  const svg = skizzeSvg(d.daten, d.alt);
  const datei = new Blob([svg], { type: 'image/svg+xml' });

  if (medium && medium.bucket === 'privat') {
    const { error } = await db.storage.from('privat').upload(medium.pfad, datei, { contentType: 'image/svg+xml', upsert: true });
    if (error) throw new Error(`SVG speichern fehlgeschlagen: ${error.message}`);
    const { error: e2 } = await db.from('medien').update({ alt: d.alt, groesse_bytes: datei.size }).eq('id', medium.id);
    if (e2) throw new Error(e2.message);
    return { mediumId: medium.id, hinweis: null };
  }

  const pfad = `${benutzer.id}/skizzen/${id}-${Date.now().toString(36)}.svg`;
  const { error: e3 } = await db.storage.from('privat').upload(pfad, datei, { contentType: 'image/svg+xml', upsert: false });
  if (e3) throw new Error(`SVG speichern fehlgeschlagen: ${e3.message}`);
  const { data: neu, error: e4 } = await db
    .from('medien')
    .insert({
      bucket: 'privat',
      pfad,
      alt: d.alt,
      urheber: benutzer.anzeigename,
      mime_typ: 'image/svg+xml',
      groesse_bytes: datei.size,
      // im Zeichen-Editor selbst erstellt
      rechte_bestaetigt: true,
      pruefen: false,
      hochgeladen_von: benutzer.id,
    })
    .select('id')
    .single();
  if (e4 || !neu) throw new Error(`Medium anlegen fehlgeschlagen: ${e4?.message ?? 'unbekannt'}`);
  const { error: e5 } = await db.from('skizzen').update({ medium_id: neu.id }).eq('id', id);
  if (e5) throw new Error(e5.message);
  return {
    mediumId: neu.id,
    hinweis: medium
      ? 'Die bisherige Abbildung ist bereits veröffentlicht und bleibt unverändert. Die geänderte Skizze ist ein neues Bild – bitte im Baustein bzw. in der Aufgabe neu auswählen und zur Prüfung einreichen.'
      : null,
  };
}

/** Vorschau-URL mit Zeitstempel, damit nach dem Speichern nicht das zwischengespeicherte Bild erscheint */
export const vorschauUrl = (mediumId: string, stand: string) => `${medienUrl(mediumId)}?v=${encodeURIComponent(stand)}`;
