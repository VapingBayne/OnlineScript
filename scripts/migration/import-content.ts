/**
 * Importiert die bisherigen Inhalte (apps/learn/src/content) in Supabase:
 *   Fächer → offizielle Kurse, Kapitel → Kursabschnitte, Unterkapitel → Bausteine (+ Quiz),
 *   Übungen → Aufgaben, Abbildungen → Storage + Tabelle „medien“.
 *
 * Mehrfach ausführbar: Bestehendes wird wiedererkannt, geänderte Inhalte ergeben neue Versionen.
 * Unterkapitel mit „status: fertig“ werden freigegeben, Entwürfe bleiben Entwürfe.
 * Abbildungen mit „pruefen“ landen nur im privaten Bucket.
 *
 * Aufruf: npm run import:inhalte [-- --trocken]
 * Benötigt in .env: PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY (nur serverseitig verwenden!)
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { parse as parseYaml } from 'yaml';
import { bloeckeSchema } from '../../packages/core/src/schemas/bloecke';
import {
  fachSchema,
  kapitelSchema,
  quizSchema,
  uebungenSchema,
  unterkapitelSchema,
} from '../../packages/core/src/schemas/inhalte';
import { jahrgangZuSchulstufe } from '../../packages/core/src/schemas/metadaten';
import { abbildungenVon, mdxZuBloecken, type RohBlock } from './mdx-to-blocks';

const WURZEL = fileURLToPath(new URL('../../', import.meta.url));
const INHALT = path.join(WURZEL, 'apps/learn/src/content');
const PUBLIC = path.join(WURZEL, 'apps/learn/public');
const TROCKEN = process.argv.includes('--trocken');

if (existsSync(path.join(WURZEL, '.env'))) process.loadEnvFile(path.join(WURZEL, '.env'));
const url = process.env.PUBLIC_SUPABASE_URL;
const schluessel = process.env.SUPABASE_SECRET_KEY;
if (!url || !schluessel) {
  console.error('PUBLIC_SUPABASE_URL und SUPABASE_SECRET_KEY fehlen (siehe .env.example).');
  process.exit(1);
}
const db = createClient(url, schluessel, { auth: { persistSession: false, autoRefreshToken: false } });

// ---------------------------------------------------------------- Hilfen

const ohneNummer = (name: string) => name.replace(/^\d+-/, '');
const yamlLesen = (datei: string): unknown => parseYaml(readFileSync(datei, 'utf8'));
const ordner = (p: string) => readdirSync(p).filter((n) => statSync(path.join(p, n)).isDirectory()).sort();

/** JSON mit sortierten Schlüsseln (jsonb speichert ohne Reihenfolge) */
function kanonisch(wert: unknown): string {
  return JSON.stringify(wert, (_k, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)))
      : v,
  );
}

function pruefe<T>(ergebnis: { data: T; error: { message: string } | null }, was: string): T {
  if (ergebnis.error) throw new Error(`${was}: ${ergebnis.error.message}`);
  return ergebnis.data;
}

const MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
};

const zaehler = { kurse: 0, abschnitte: 0, bausteine: 0, versionen: 0, freigegeben: 0, aufgaben: 0, medien: 0 };
const warnungen: string[] = [];

// ---------------------------------------------------------------- Eigentümer

const admin = pruefe(
  await db.from('profile').select('id, anzeigename').eq('rolle', 'admin').order('erstellt_am').limit(1),
  'Admin suchen',
);
if (!admin[0]) {
  console.error('Kein Admin-Profil gefunden. Zuerst ein Konto anlegen und zum Admin machen (siehe CLAUDE.md).');
  process.exit(1);
}
const EIGENTUEMER = admin[0].id as string;
console.log(`Eigentümer der importierten Inhalte: ${admin[0].anzeigename as string}${TROCKEN ? '  (Trockenlauf)' : ''}`);

// ---------------------------------------------------------------- Medien

const medienCache = new Map<string, string>(); // Pfad in public/ → Medien-ID

async function medium(pfad: string, alt: string, pruefen: boolean): Promise<string | undefined> {
  const vorhanden = medienCache.get(pfad);
  if (vorhanden) return vorhanden;
  const datei = path.join(PUBLIC, pfad);
  if (!existsSync(datei)) {
    warnungen.push(`Datei fehlt: ${pfad} – Abbildung wird als Platzhalter übernommen.`);
    return undefined;
  }
  const privat = pruefen || pfad.startsWith('/bilder-pruefen/');
  const bucket = privat ? 'privat' : 'oeffentlich';
  // privat: Ordner des Eigentümers (wie bei Uploads aus der Autoren-App)
  const ziel = (privat ? `${EIGENTUEMER}/import` : 'import') + pfad;
  const inhalt = readFileSync(datei);
  const mime = MIME[path.extname(datei).toLowerCase()] ?? 'application/octet-stream';
  if (TROCKEN) {
    medienCache.set(pfad, `trocken:${pfad}`);
    return medienCache.get(pfad);
  }
  pruefe(await db.storage.from(bucket).upload(ziel, inhalt, { contentType: mime, upsert: true }), `Upload ${pfad}`);
  const zeile = pruefe(
    await db
      .from('medien')
      .upsert(
        {
          bucket,
          pfad: ziel,
          alt,
          mime_typ: mime,
          groesse_bytes: inhalt.length,
          rechte_bestaetigt: true,
          pruefen: privat,
          hochgeladen_von: EIGENTUEMER,
          urheber: privat ? 'unklar (Vorlage prüfen)' : 'eigene Abbildung',
        },
        { onConflict: 'bucket,pfad' },
      )
      .select('id')
      .single(),
    `Medium ${pfad}`,
  );
  zaehler.medien++;
  medienCache.set(pfad, zeile.id as string);
  return zeile.id as string;
}

/** ersetzt Pfade in Abbildungs-Blöcken durch Medien-IDs */
async function medienErsetzen(bloecke: RohBlock[]): Promise<RohBlock[]> {
  for (const a of abbildungenVon(bloecke)) {
    if (!a.medium) continue;
    const id = await medium(a.medium, a.beschreibung, a.pruefen);
    if (id) a.medium = id;
    else delete a.medium;
  }
  return bloecke;
}

// ---------------------------------------------------------------- Versionen und Freigabe

async function neueVersionWennGeaendert(
  tabelle: 'baustein' | 'aufgabe',
  id: string,
  inhalt: Record<string, unknown>,
): Promise<boolean> {
  const versionen = tabelle === 'baustein' ? 'baustein_versionen' : 'aufgabe_versionen';
  const fremd = tabelle === 'baustein' ? 'baustein_id' : 'aufgabe_id';
  const zuletzt = pruefe(
    await db.from(versionen).select('*').eq(fremd, id).order('nummer', { ascending: false }).limit(1),
    `Version lesen ${id}`,
  )[0] as Record<string, unknown> | undefined;
  const vergleich = (v: Record<string, unknown>) =>
    kanonisch(Object.fromEntries(Object.keys(inhalt).map((k) => [k, v[k] ?? null])));
  if (zuletzt && vergleich(zuletzt) === vergleich(inhalt)) return false;
  if (!TROCKEN) {
    pruefe(
      await db.from(versionen).insert({ [fremd]: id, ...inhalt, autor_id: EIGENTUEMER, kommentar: 'Import aus Dateien' }),
      `Version speichern ${id}`,
    );
  }
  zaehler.versionen++;
  return true;
}

async function freigeben(typ: 'baustein' | 'aufgabe', id: string) {
  const tabelle = typ === 'baustein' ? 'bausteine' : 'aufgaben';
  const zeile = pruefe(
    await db.from(tabelle).select('status, aktuelle_version_id, veroeffentlichte_version_id').eq('id', id).single(),
    `Status ${id}`,
  );
  if (zeile.status === 'freigegeben' && zeile.aktuelle_version_id === zeile.veroeffentlichte_version_id) return;
  if (TROCKEN) return;
  pruefe(
    await db
      .from(tabelle)
      .update({ status: 'freigegeben', veroeffentlichte_version_id: zeile.aktuelle_version_id })
      .eq('id', id),
    `Freigabe ${id}`,
  );
  pruefe(
    await db.from('freigabe_protokoll').insert({
      objekt_typ: typ,
      objekt_id: id,
      version_id: zeile.aktuelle_version_id,
      aktion: 'freigegeben',
      kommentar: 'Import aus Dateien (status: fertig)',
      von: EIGENTUEMER,
    }),
    `Protokoll ${id}`,
  );
  zaehler.freigegeben++;
}

// ---------------------------------------------------------------- Import

for (const datei of readdirSync(path.join(INHALT, 'subjects')).filter((d) => d.endsWith('.yaml')).sort()) {
  const fach = datei.replace(/\.yaml$/, '');
  const f = fachSchema.parse(yamlLesen(path.join(INHALT, 'subjects', datei)));
  console.log(`\n▸ ${f.titel}`);

  // Fach (Stammdaten) und offizieller Kurs
  if (!TROCKEN) {
    pruefe(
      await db.from('faecher').upsert(
        { slug: fach, titel: f.titel, beschreibung: f.beschreibung, farbe: f.farbe, reihenfolge: f.reihenfolge },
        { onConflict: 'slug' },
      ),
      `Fach ${fach}`,
    );
  }
  const kurs = TROCKEN
    ? { id: `trocken:${fach}` }
    : pruefe(
        await db
          .from('kurse')
          .upsert(
            {
              slug: fach,
              titel: f.titel,
              kurztitel: f.kurztitel ?? null,
              beschreibung: f.beschreibung,
              fach,
              farbe: f.farbe,
              reihenfolge: f.reihenfolge,
              schultypen: ['htl'],
              eigentuemer_id: EIGENTUEMER,
              sichtbarkeit: 'oeffentlich',
              offiziell: true,
              status: 'freigegeben',
            },
            { onConflict: 'slug' },
          )
          .select('id')
          .single(),
        `Kurs ${fach}`,
      );
  zaehler.kurse++;

  const kapitelOrdner = path.join(INHALT, 'chapters', fach);
  if (!existsSync(kapitelOrdner)) continue;

  for (const kapitelName of ordner(kapitelOrdner)) {
    const kapitelSlug = ohneNummer(kapitelName);
    const k = kapitelSchema.parse(yamlLesen(path.join(kapitelOrdner, kapitelName, 'kapitel.yaml')));
    const abschnitt = TROCKEN
      ? { id: `trocken:${kapitelSlug}` }
      : pruefe(
          await db
            .from('kurs_abschnitte')
            .upsert(
              {
                kurs_id: kurs.id,
                nummer: k.nummer,
                slug: kapitelSlug,
                titel: k.titel,
                jahrgang: k.jahrgang,
                lehrplanbezug: k.lehrplanbezug ?? null,
                beschreibung: k.beschreibung ?? null,
              },
              { onConflict: 'kurs_id,slug' },
            )
            .select('id')
            .single(),
          `Abschnitt ${kapitelSlug}`,
        );
    zaehler.abschnitte++;
    const schulstufe = jahrgangZuSchulstufe(k.jahrgang);

    const mdxDateien = readdirSync(path.join(kapitelOrdner, kapitelName))
      .filter((d) => d.endsWith('.mdx'))
      .sort();

    for (const mdx of mdxDateien) {
      const slug = ohneNummer(mdx.replace(/\.mdx$/, ''));
      const ort = `${fach}/${kapitelName}/${mdx}`;
      const umwandlung = mdxZuBloecken(readFileSync(path.join(kapitelOrdner, kapitelName, mdx), 'utf8'));
      umwandlung.warnungen.forEach((w) => warnungen.push(`${ort}: ${w}`));
      const meta = unterkapitelSchema.parse(umwandlung.frontmatter);
      const bloecke = bloeckeSchema.parse(await medienErsetzen(umwandlung.bloecke));

      const quizDatei = path.join(INHALT, 'quizzes', fach, kapitelSlug, `${slug}.yaml`);
      const quiz = existsSync(quizDatei) ? quizSchema.parse(yamlLesen(quizDatei)) : null;

      // vorhandenen Baustein in diesem Abschnitt suchen
      let bausteinId: string | undefined;
      if (!TROCKEN) {
        const treffer = pruefe(
          await db
            .from('kurs_eintraege')
            .select('baustein_id, bausteine!inner(slug)')
            .eq('abschnitt_id', abschnitt.id)
            .eq('bausteine.slug', slug),
          `Baustein suchen ${ort}`,
        );
        bausteinId = treffer[0]?.baustein_id as string | undefined;
      }

      const stammdaten = {
        slug,
        titel: meta.titel,
        fach,
        lernziele: meta.lernziele,
        dauer_min: meta.dauer_min ?? null,
        schulstufen: [schulstufe],
        schultypen: ['htl'],
        quelle: `Datei ${ort}`,
      };
      if (TROCKEN) {
        bausteinId = `trocken:${ort}`;
      } else if (bausteinId) {
        pruefe(await db.from('bausteine').update(stammdaten).eq('id', bausteinId), `Baustein ${ort}`);
      } else {
        const neu = pruefe(
          await db.from('bausteine').insert({ ...stammdaten, eigentuemer_id: EIGENTUEMER }).select('id').single(),
          `Baustein ${ort}`,
        );
        bausteinId = neu.id as string;
        zaehler.bausteine++;
      }
      if (!TROCKEN) {
        pruefe(
          await db
            .from('kurs_eintraege')
            .upsert({ abschnitt_id: abschnitt.id, baustein_id: bausteinId, nummer: meta.nummer }, { onConflict: 'abschnitt_id,baustein_id' }),
          `Eintrag ${ort}`,
        );
        await neueVersionWennGeaendert('baustein', bausteinId, { bloecke, quiz });
        if (meta.status === 'fertig') await freigeben('baustein', bausteinId);
      }

      // Übungen → Aufgaben
      const uebungDatei = path.join(INHALT, 'exercises', fach, kapitelSlug, `${slug}.yaml`);
      if (!existsSync(uebungDatei)) continue;
      const uebungen = uebungenSchema.parse(yamlLesen(uebungDatei));
      for (const [i, b] of uebungen.beispiele.entries()) {
        const bild = b.bild ? await medium(b.bild, b.bild_alt ?? b.titel, b.bild_pruefen) : undefined;
        if (TROCKEN) {
          zaehler.aufgaben++;
          continue;
        }
        const aufgabe = pruefe(
          await db
            .from('aufgaben')
            .upsert(
              {
                baustein_id: bausteinId,
                nummer: i + 1,
                slug: b.id,
                fach,
                schwierigkeit: b.schwierigkeit,
                schulstufen: [schulstufe],
                schultypen: ['htl'],
                quelle: b.quelle ?? null,
                eigentuemer_id: EIGENTUEMER,
              },
              { onConflict: 'fach,slug' },
            )
            .select('id')
            .single(),
          `Aufgabe ${b.id}`,
        );
        zaehler.aufgaben++;
        await neueVersionWennGeaendert('aufgabe', aufgabe.id as string, {
          inhalt: {
            titel: b.titel,
            angabe: b.angabe,
            ergebnis: b.ergebnis,
            loesungsweg: b.loesungsweg,
            ...(bild ? { bild, bild_alt: b.bild_alt ?? b.titel } : {}),
          },
        });
        if (meta.status === 'fertig') await freigeben('aufgabe', aufgabe.id as string);
      }
    }
  }
}

console.log('\nErgebnis:', zaehler);
if (warnungen.length) {
  console.log(`\n${warnungen.length} Hinweise:`);
  for (const w of warnungen) console.log(`  – ${w}`);
}
