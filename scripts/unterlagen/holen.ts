/**
 * Holt offene Unterlagen (PDFs, die der Admin in der Autoren-App hochgeladen hat) an den
 * Entwicklungsrechner: unterlagen/eingang/<id>/<datei>.pdf + info.json, Status → in_arbeit.
 * Danach Aufbereitung nach unterlagen/aufbereitet/<id>/ und Import als Entwurf (docs/import.md).
 *
 * Aufruf: npm run unterlagen:holen [-- --trocken] [-- --id <id>]
 *   --trocken  nur anzeigen, nichts herunterladen und keinen Status ändern
 *   --id       eine bestimmte Unterlage holen (auch wenn sie nicht mehr offen ist)
 * Benötigt in .env: PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY (nur serverseitig verwenden!)
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../packages/core/src/lib/database.types';

const WURZEL = fileURLToPath(new URL('../../', import.meta.url));
const EINGANG = path.join(WURZEL, 'unterlagen/eingang');
const args = process.argv.slice(2);
const TROCKEN = args.includes('--trocken');
const idIndex = args.indexOf('--id');
const NUR_ID = idIndex >= 0 ? args[idIndex + 1] : undefined;
if (idIndex >= 0 && !NUR_ID) {
  console.error('Nach --id fehlt die ID der Unterlage.');
  process.exit(1);
}

if (existsSync(path.join(WURZEL, '.env'))) process.loadEnvFile(path.join(WURZEL, '.env'));
const url = process.env.PUBLIC_SUPABASE_URL;
const schluessel = process.env.SUPABASE_SECRET_KEY;
if (!url || !schluessel) {
  console.error('PUBLIC_SUPABASE_URL und SUPABASE_SECRET_KEY fehlen (siehe .env.example).');
  process.exit(1);
}
const db = createClient<Database>(url, schluessel, { auth: { persistSession: false, autoRefreshToken: false } });

let abfrage = db
  .from('unterlagen')
  // zwei Fremdschlüssel auf „profile“ (Urheber:in, hochgeladen von) → Beziehung ausdrücklich benennen
  .select(
    'id, titel, fach, urheber_id, urheber_name, kurs_id, notiz, pfad, dateiname, status, hochgeladen_am, einverstaendnis_fassung, faecher(titel), kurse(slug, titel, offiziell), urheber:profile!unterlagen_urheber_id_fkey(anzeigename)',
  )
  .order('hochgeladen_am');
abfrage = NUR_ID ? abfrage.eq('id', NUR_ID) : abfrage.eq('status', 'offen');
const { data: unterlagen, error } = await abfrage;
if (error) {
  console.error(`Unterlagen lesen: ${error.message}`);
  process.exit(1);
}
if (!unterlagen?.length) {
  console.log(NUR_ID ? `Keine Unterlage mit der ID ${NUR_ID}.` : 'Keine offenen Unterlagen.');
  process.exit(0);
}

for (const u of unterlagen) {
  const ordner = path.join(EINGANG, u.id);
  const fach = u.faecher as { titel: string } | null;
  const kurs = u.kurse as { slug: string; titel: string; offiziell: boolean } | null;
  const urheber = u.urheber as { anzeigename: string } | null;
  const info = {
    id: u.id,
    titel: u.titel,
    fach: u.fach ? { slug: u.fach, titel: fach?.titel ?? u.fach } : null,
    urheber: u.urheber_id
      ? { profil_id: u.urheber_id, name: urheber?.anzeigename ?? null }
      : { profil_id: null, name: u.urheber_name },
    // null = neuer Kurs aus dem Fach
    kurs: u.kurs_id && kurs ? { id: u.kurs_id, slug: kurs.slug, titel: kurs.titel, offiziell: kurs.offiziell } : null,
    notiz: u.notiz,
    datei: u.dateiname,
    hochgeladen_am: u.hochgeladen_am,
    // Fassung des Einverständnistexts, den die Lehrkraft beim Hochladen bestätigt hat (null = alter Ablauf über den Admin)
    einverstaendnis_fassung: u.einverstaendnis_fassung,
  };

  console.log(`▸ ${u.titel}  (${u.id})`);
  console.log(`  Fach: ${info.fach?.titel ?? '–'} · Urheber:in: ${info.urheber.name ?? '–'} · Kurs: ${info.kurs?.titel ?? 'neu aus dem Fach'}`);
  if (TROCKEN) continue;

  const { data: pdf, error: fehlerDownload } = await db.storage.from('privat').download(u.pfad);
  if (!pdf) {
    console.error(`  Herunterladen fehlgeschlagen: ${fehlerDownload?.message ?? 'unbekannt'}`);
    continue;
  }
  mkdirSync(ordner, { recursive: true });
  writeFileSync(path.join(ordner, u.dateiname), Buffer.from(await pdf.arrayBuffer()));
  writeFileSync(path.join(ordner, 'info.json'), `${JSON.stringify(info, null, 2)}\n`);

  if (u.status === 'offen') {
    const { error: fehlerStatus } = await db.from('unterlagen').update({ status: 'in_arbeit' }).eq('id', u.id);
    if (fehlerStatus) console.error(`  Status setzen fehlgeschlagen: ${fehlerStatus.message}`);
  }
  console.log(`  → ${path.relative(WURZEL, ordner)}${path.sep}`);
}
if (TROCKEN) console.log('\nTrockenlauf: nichts heruntergeladen, Status unverändert.');
