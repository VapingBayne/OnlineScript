/**
 * Content-Layer-Loader: Inhalte der Lernseite aus Supabase (statt aus src/content).
 *
 * Liefert dieselben Collections wie die Dateien (faecher, kapitel, unterkapitel, quizzes,
 * uebungen) mit denselben IDs. Dadurch bleiben lib/inhalte.ts und die Seiten unverändert.
 *
 * - Veröffentlicht wird die freigegebene Version. Im Entwicklungsmodus bzw. mit
 *   PUBLIC_ENTWUERFE_ZEIGEN=true die aktuelle Version (Entwürfe sichtbar).
 * - Bilder aus dem Bucket „oeffentlich“ werden nach public/medien/ geladen und gehören damit
 *   zur statischen Seite. „pruefen“-Bilder (privat) nur im Entwicklungsmodus nach
 *   public/bilder-pruefen/medien/ (wird nach dem Build entfernt, nie veröffentlicht).
 * - Läuft nur beim Build bzw. im Dev-Server (Node); der geheime Schlüssel gelangt nie in den Browser.
 */
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Loader } from 'astro/loaders';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

type Art = 'faecher' | 'kapitel' | 'unterkapitel' | 'quizzes' | 'uebungen';
type Eintrag = { id: string; data: Record<string, unknown> };
type Zeile = Record<string, unknown>;

const PUBLIC = fileURLToPath(new URL('../../public/', import.meta.url));

const env = (name: string): string | undefined =>
  (import.meta.env as Record<string, string | undefined>)[name] ?? process.env[name];

const zeigeEntwuerfe = import.meta.env.DEV || env('PUBLIC_ENTWUERFE_ZEIGEN') === 'true';
const zweistellig = (n: number) => String(n).padStart(2, '0');

const ENDUNG: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/gif': '.gif',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
  'application/pdf': '.pdf',
};

function client(): SupabaseClient {
  const url = env('PUBLIC_SUPABASE_URL');
  const schluessel = env('SUPABASE_SECRET_KEY');
  if (!url || !schluessel) {
    throw new Error('INHALTE_QUELLE=datenbank braucht PUBLIC_SUPABASE_URL und SUPABASE_SECRET_KEY in der .env.');
  }
  return createClient(url, schluessel, { auth: { persistSession: false, autoRefreshToken: false } });
}

type Antwort = PromiseLike<{ data: Zeile[] | null; error: { message: string } | null }>;

async function alle(abfrage: Antwort, was: string) {
  const { data, error } = await abfrage;
  if (error) throw new Error(`Supabase (${was}): ${error.message}`);
  return data ?? [];
}

/** Filter auf lange ID-Listen in Paketen abfragen (sonst wird die URL zu lang) */
async function inPaketen(ids: string[], abfrage: (teil: string[]) => Antwort, was: string) {
  const ergebnis: Zeile[] = [];
  for (let i = 0; i < ids.length; i += 100) ergebnis.push(...(await alle(abfrage(ids.slice(i, i + 100)), was)));
  return ergebnis;
}

// ---------------------------------------------------------------- Medien

async function medienLaden(db: SupabaseClient, ids: Set<string>): Promise<Map<string, { url: string; pruefen: boolean }>> {
  const ergebnis = new Map<string, { url: string; pruefen: boolean }>();
  if (ids.size === 0) return ergebnis;
  const zeilen = await inPaketen(
    [...ids],
    (teil) =>
      db.from('medien').select('id, bucket, pfad, mime_typ, groesse_bytes, pruefen').in('id', teil).is('geloescht_am', null),
    'Medien',
  );
  for (const m of zeilen) {
    const id = m.id as string;
    const endung = ENDUNG[m.mime_typ as string] ?? path.extname(m.pfad as string);
    const privat = m.bucket === 'privat' || m.pruefen === true;
    const relativ = privat ? `bilder-pruefen/medien/${id}${endung}` : `medien/${id}${endung}`;
    ergebnis.set(id, { url: `/${relativ}`, pruefen: privat });
    // pruefen-Bilder nur im Entwicklungsmodus herunterladen (im Build: Platzhalter)
    if (privat && !import.meta.env.DEV) continue;
    const ziel = path.join(PUBLIC, relativ);
    if (existsSync(ziel) && statSync(ziel).size === Number(m.groesse_bytes)) continue;
    const { data, error } = await db.storage.from(m.bucket as string).download(m.pfad as string);
    if (error || !data) throw new Error(`Medium ${m.pfad as string} konnte nicht geladen werden: ${error?.message}`);
    mkdirSync(path.dirname(ziel), { recursive: true });
    writeFileSync(ziel, Buffer.from(await data.arrayBuffer()));
  }
  return ergebnis;
}

/** Medien-IDs in Blöcken (auch in Beispielen) einsammeln bzw. durch URLs ersetzen */
function medienInBloecken(bloecke: Zeile[], tun: (block: Zeile) => void) {
  for (const b of bloecke) {
    if (b.typ === 'abbildung' || b.typ === 'download') tun(b);
    if (b.typ === 'beispiel') medienInBloecken((b.inhalt as Zeile[]) ?? [], tun);
  }
}

// ---------------------------------------------------------------- Alles laden (einmal je Build)

let geladen: Promise<Record<Art, Eintrag[]>> | undefined;

async function ladeAlles(): Promise<Record<Art, Eintrag[]>> {
  const db = client();
  const ergebnis: Record<Art, Eintrag[]> = { faecher: [], kapitel: [], unterkapitel: [], quizzes: [], uebungen: [] };

  const kurse = await alle(
    db.from('kurse').select('*').eq('offiziell', true).eq('status', 'freigegeben').order('reihenfolge'),
    'Kurse',
  );
  if (kurse.length === 0) return ergebnis;
  const abschnitte = await alle(
    db.from('kurs_abschnitte').select('*').in('kurs_id', kurse.map((k) => k.id as string)),
    'Abschnitte',
  );
  const eintraege = await inPaketen(
    abschnitte.map((a) => a.id as string),
    (teil) => db.from('kurs_eintraege').select('*').in('abschnitt_id', teil),
    'Kurseinträge',
  );
  const bausteinIds = [...new Set(eintraege.map((e) => e.baustein_id as string))];
  const bausteine = await inPaketen(
    bausteinIds,
    (teil) => db.from('bausteine').select('*').in('id', teil).neq('status', 'gesperrt'),
    'Bausteine',
  );

  // je Baustein die anzuzeigende Version
  const versionVon = (b: Zeile) =>
    (zeigeEntwuerfe ? (b.aktuelle_version_id ?? b.veroeffentlichte_version_id) : b.veroeffentlichte_version_id) as
      | string
      | null;
  const versionIds = bausteine.map(versionVon).filter((v): v is string => !!v);
  const versionen = new Map(
    (await inPaketen(versionIds, (teil) => db.from('baustein_versionen').select('*').in('id', teil), 'Versionen')).map(
      (v) => [v.id as string, v],
    ),
  );

  const aufgaben = (
    await inPaketen(
      bausteinIds,
      (teil) => db.from('aufgaben').select('*').in('baustein_id', teil).neq('status', 'gesperrt'),
      'Aufgaben',
    )
  ).sort((x, y) => (x.nummer as number) - (y.nummer as number));
  const aufgabeVersionIds = aufgaben.map(versionVon).filter((v): v is string => !!v);
  const aufgabeVersionen = new Map(
    (
      await inPaketen(aufgabeVersionIds, (teil) => db.from('aufgabe_versionen').select('*').in('id', teil), 'Aufgaben-Versionen')
    ).map((v) => [v.id as string, v]),
  );

  // Medien einsammeln und laden
  const medienIds = new Set<string>();
  for (const v of versionen.values()) medienInBloecken(v.bloecke as Zeile[], (b) => b.medium && medienIds.add(b.medium as string));
  for (const v of aufgabeVersionen.values()) {
    const bild = (v.inhalt as Zeile).bild;
    if (typeof bild === 'string') medienIds.add(bild);
  }
  const medien = await medienLaden(db, medienIds);

  // Collections aufbauen
  const kursVon = new Map(kurse.map((k) => [k.id as string, k]));
  const abschnittVon = new Map(abschnitte.map((a) => [a.id as string, a]));
  const bausteinVon = new Map(bausteine.map((b) => [b.id as string, b]));

  for (const k of kurse) {
    ergebnis.faecher.push({
      id: k.slug as string,
      data: {
        titel: k.titel,
        ...(k.kurztitel ? { kurztitel: k.kurztitel } : {}),
        beschreibung: k.beschreibung ?? k.titel,
        reihenfolge: k.reihenfolge,
        farbe: k.farbe ?? '#1d4ed8',
      },
    });
  }

  for (const a of abschnitte) {
    const kurs = kursVon.get(a.kurs_id as string)!;
    ergebnis.kapitel.push({
      id: `${kurs.slug as string}/${zweistellig(a.nummer as number)}-${a.slug as string}/kapitel`,
      data: {
        titel: a.titel,
        nummer: a.nummer,
        jahrgang: a.jahrgang ?? 1,
        ...(a.lehrplanbezug ? { lehrplanbezug: a.lehrplanbezug } : {}),
        ...(a.beschreibung ? { beschreibung: a.beschreibung } : {}),
      },
    });
  }

  for (const e of eintraege) {
    const b = bausteinVon.get(e.baustein_id as string);
    const versionId = b && versionVon(b);
    const version = versionId ? versionen.get(versionId) : undefined;
    if (!b || !version) continue; // gesperrt oder (im Build) nicht freigegeben
    const a = abschnittVon.get(e.abschnitt_id as string)!;
    const kurs = kursVon.get(a.kurs_id as string)!;
    const fach = kurs.slug as string;

    const bloecke = structuredClone(version.bloecke) as Zeile[];
    medienInBloecken(bloecke, (blk) => {
      const m = blk.medium ? medien.get(blk.medium as string) : undefined;
      if (m) {
        blk.medium = m.url;
        if (blk.typ === 'abbildung' && m.pruefen) blk.pruefen = true;
      } else delete blk.medium;
    });

    const veroeffentlicht = b.veroeffentlichte_version_id === version.id;
    ergebnis.unterkapitel.push({
      id: `${fach}/${zweistellig(a.nummer as number)}-${a.slug as string}/${zweistellig(e.nummer as number)}-${b.slug as string}`,
      data: {
        titel: b.titel,
        nummer: e.nummer,
        lernziele: b.lernziele,
        ...(b.dauer_min ? { dauer_min: b.dauer_min } : {}),
        status: veroeffentlicht ? 'fertig' : 'entwurf',
        bloecke,
      },
    });

    const zusatzId = `${fach}/${a.slug as string}/${b.slug as string}`;
    if (version.quiz) ergebnis.quizzes.push({ id: zusatzId, data: version.quiz as Zeile });

    const beispiele = aufgaben
      .filter((x) => x.baustein_id === b.id)
      .flatMap((x) => {
        const v = versionVon(x) && aufgabeVersionen.get(versionVon(x)!);
        if (!v) return [];
        const inhalt = v.inhalt as Zeile;
        const bild = typeof inhalt.bild === 'string' ? medien.get(inhalt.bild) : undefined;
        return [
          {
            id: x.slug,
            titel: inhalt.titel,
            schwierigkeit: x.schwierigkeit,
            angabe: inhalt.angabe,
            ergebnis: inhalt.ergebnis,
            loesungsweg: inhalt.loesungsweg,
            ...(bild ? { bild: bild.url, bild_alt: inhalt.bild_alt ?? inhalt.titel, bild_pruefen: bild.pruefen } : {}),
            ...(x.quelle ? { quelle: x.quelle } : {}),
          },
        ];
      });
    if (beispiele.length) ergebnis.uebungen.push({ id: zusatzId, data: { beispiele } });
  }

  return ergebnis;
}

/** Loader für eine Collection; alle Collections teilen sich eine Abfrage je Build */
export function datenbankLoader(art: Art): Loader {
  return {
    name: `datenbank-${art}`,
    load: async ({ store, parseData, logger }) => {
      geladen ??= ladeAlles();
      const daten = await geladen;
      store.clear();
      for (const e of daten[art]) {
        store.set({ id: e.id, data: await parseData({ id: e.id, data: e.data }) });
      }
      logger.info(`${daten[art].length} Einträge aus der Datenbank`);
    },
  };
}
