/**
 * Übersicht aller Abbildungen, die als „pruefen“ markiert sind (Verdacht auf Buchvorlage)
 * und deshalb neu gezeichnet werden müssen.
 *
 * Aufruf: npm run abbildungen
 * Ergebnis: abbildungen-pruefen.html im Projektordner (nur lokal, nicht in Git –
 * enthält Vorschaubilder aus public/bilder-pruefen/).
 */
import { readFile, readdir, writeFile, access } from 'node:fs/promises';
import path from 'node:path';

const WURZEL = path.resolve(import.meta.dirname, '..');
const KAPITEL_DIR = path.join(WURZEL, 'src/content/chapters');
const UEBUNGEN_DIR = path.join(WURZEL, 'src/content/exercises');
const PUBLIC = path.join(WURZEL, 'public');
const AUSGABE = path.join(WURZEL, 'abbildungen-pruefen.html');

/** @param {string} p */
const existiert = (p) =>
  access(p).then(
    () => true,
    () => false,
  );

/** @param {string} dir @returns {Promise<string[]>} */
async function dateien(dir) {
  const eintraege = await readdir(dir, { withFileTypes: true });
  const liste = await Promise.all(
    eintraege.map((e) => (e.isDirectory() ? dateien(path.join(dir, e.name)) : [path.join(dir, e.name)])),
  );
  return liste.flat();
}

/** einfache Frontmatter-/YAML-Zeile lesen: `schluessel: wert` */
function feld(text, schluessel) {
  const m = text.match(new RegExp(`^${schluessel}:\\s*(.+)$`, 'm'));
  return m ? m[1].trim().replace(/^["']|["']$/g, '') : '';
}

const ohneNummer = (name) => name.replace(/^\d+-/, '').replace(/\.(mdx|yaml)$/, '');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Ersatzpfad für das neu gezeichnete Bild */
const ersatzPfad = (src) => src.replace('/bilder-pruefen/', '/bilder/').replace(/\.(png|jpe?g)$/i, '.svg');

// ------------------------------------------------------------------ Theorie
/** @type {Map<string, {fach: string, kapitelNr: number, kapitel: string, unterkapitel: Map<string, {nr: string, titel: string, slug: string}>}>} */
const kapitelInfo = new Map();
const eintraege = [];

for (const datei of (await dateien(KAPITEL_DIR)).sort()) {
  const rel = path.relative(KAPITEL_DIR, datei).split(path.sep);
  if (rel.length !== 3) continue;
  const [fach, kapDir, name] = rel;
  const schluessel = `${fach}/${kapDir}`;
  if (!kapitelInfo.has(schluessel)) {
    const yaml = await readFile(path.join(KAPITEL_DIR, fach, kapDir, 'kapitel.yaml'), 'utf8');
    kapitelInfo.set(schluessel, {
      fach,
      kapitelNr: Number(feld(yaml, 'nummer')),
      kapitel: feld(yaml, 'titel'),
      unterkapitel: new Map(),
    });
  }
  if (!name.endsWith('.mdx')) continue;
  const k = kapitelInfo.get(schluessel);
  const text = await readFile(datei, 'utf8');
  const nr = `${k.kapitelNr}.${feld(text, 'nummer')}`;
  const titel = feld(text, 'titel');
  k.unterkapitel.set(ohneNummer(name), { nr, titel, slug: ohneNummer(name) });

  for (const m of text.matchAll(/<Abbildung\b[\s\S]*?\/>/g)) {
    const tag = m[0];
    if (!/\spruefen[\s/]/.test(tag)) continue;
    const src = tag.match(/src="([^"]+)"/)?.[1] ?? '';
    eintraege.push({
      art: 'Theorie',
      fach,
      kapitelNr: k.kapitelNr,
      kapitel: k.kapitel,
      nr,
      unterkapitel: titel,
      quelle: path.relative(WURZEL, datei).replaceAll(path.sep, '/'),
      src,
      beschreibung: tag.match(/beschreibung="([^"]*)"/)?.[1] ?? '',
    });
  }
}

// ------------------------------------------------------------------ Übungen
for (const datei of (await dateien(UEBUNGEN_DIR)).sort()) {
  const rel = path.relative(UEBUNGEN_DIR, datei).split(path.sep);
  if (rel.length !== 3) continue;
  const [fach, kapSlug, name] = rel;
  const k = [...kapitelInfo.entries()].find(([s]) => {
    const [f, dir] = s.split('/');
    return f === fach && ohneNummer(dir) === kapSlug;
  })?.[1];
  const u = k?.unterkapitel.get(ohneNummer(name));
  const text = await readFile(datei, 'utf8');
  // Beispiele einzeln betrachten (Blöcke beginnen mit „- id:“)
  for (const block of text.split(/^\s*- id:/m).slice(1)) {
    const id = block.split('\n')[0].trim();
    const bild = block.match(/^\s*bild:\s*(\S+)/m)?.[1] ?? '';
    if (!bild.includes('/bilder-pruefen/')) continue;
    eintraege.push({
      art: 'Übung',
      fach,
      kapitelNr: k?.kapitelNr ?? 0,
      kapitel: k?.kapitel ?? kapSlug,
      nr: u?.nr ?? '',
      unterkapitel: `${u?.titel ?? ohneNummer(name)} – ${id}: ${block.match(/^\s*titel:\s*(.+)$/m)?.[1].replace(/^["']|["']$/g, '') ?? ''}`,
      quelle: path.relative(WURZEL, datei).replaceAll(path.sep, '/'),
      src: bild,
      beschreibung: (block.match(/^\s*bild_alt:\s*(.+)$/m)?.[1] ?? '').replace(/^["']|["']$/g, ''),
    });
  }
}

// ------------------------------------------------------------------ Status
for (const e of eintraege) {
  e.vorhanden = e.src ? await existiert(path.join(PUBLIC, e.src)) : false;
  e.ersatz = ersatzPfad(e.src);
  e.ersatzVorhanden = await existiert(path.join(PUBLIC, e.ersatz));
}

const sortNr = (nr) => nr.split('.').map((x) => Number(x) || 0);
eintraege.sort((a, b) => {
  if (a.fach !== b.fach) return a.fach.localeCompare(b.fach);
  const [a1, a2] = sortNr(a.nr);
  const [b1, b2] = sortNr(b.nr);
  return a.kapitelNr - b.kapitelNr || a1 - b1 || a2 - b2 || a.art.localeCompare(b.art) || a.src.localeCompare(b.src);
});

// ------------------------------------------------------------------ Ausgabe
const gruppen = new Map();
for (const e of eintraege) {
  const g = `${e.fach}|${e.kapitelNr}|${e.kapitel}`;
  if (!gruppen.has(g)) gruppen.set(g, []);
  gruppen.get(g).push(e);
}

const anzahlTheorie = eintraege.filter((e) => e.art === 'Theorie').length;
const anzahlUebung = eintraege.length - anzahlTheorie;

const zeile = (e) => `
  <tr data-id="${esc(e.src)}">
    <td class="haken"><input type="checkbox" aria-label="erledigt" /></td>
    <td class="vorschau">${e.vorhanden ? `<a href="public${esc(e.src)}" target="_blank"><img src="public${esc(e.src)}" alt="" loading="lazy" /></a>` : '<span class="fehlt">Datei fehlt</span>'}</td>
    <td>
      <div class="ort"><span class="art ${e.art === 'Übung' ? 'uebung' : ''}">${e.art}</span> ${esc(e.nr)} ${esc(e.unterkapitel)}</div>
      <div class="beschreibung">${esc(e.beschreibung)}</div>
      <div class="pfade"><code>${esc(e.src)}</code><br />→ neu: <code>${esc(e.ersatz)}</code>${e.ersatzVorhanden ? ' <strong class="ok">(schon vorhanden – nur noch einbinden)</strong>' : ''}</div>
      <div class="pfade leise">in <code>${esc(e.quelle)}</code></div>
    </td>
  </tr>`;

const html = `<!doctype html>
<html lang="de-AT">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Abbildungen nachzeichnen</title>
<style>
  :root { color-scheme: light dark; --rand: #ccc; --leise: #666; }
  @media (prefers-color-scheme: dark) { :root { --rand: #444; --leise: #aaa; } }
  body { font-family: system-ui, sans-serif; max-width: 1100px; margin: 0 auto; padding: 1rem; line-height: 1.4; }
  h2 { margin-top: 2.5rem; border-bottom: 2px solid var(--rand); padding-bottom: .25rem; }
  table { border-collapse: collapse; width: 100%; }
  td { border-bottom: 1px solid var(--rand); padding: .6rem .4rem; vertical-align: top; }
  .haken { width: 2rem; } .haken input { width: 1.3rem; height: 1.3rem; }
  .vorschau { width: 200px; } .vorschau img { max-width: 200px; max-height: 150px; background: #fff; border: 1px solid var(--rand); }
  .ort { font-weight: 600; } .beschreibung { margin: .25rem 0; }
  .pfade { font-size: .8rem; } .leise { color: var(--leise); }
  .art { font-size: .75rem; padding: .05rem .4rem; border-radius: 3px; background: #2471a3; color: #fff; }
  .art.uebung { background: #b9770e; }
  .fehlt { color: #c0392b; } .ok { color: #1e8449; }
  tr.erledigt { opacity: .4; }
  .anleitung { background: color-mix(in srgb, #2471a3 10%, transparent); padding: .75rem 1rem; border-radius: 6px; }
</style>
</head>
<body>
<h1>Abbildungen nachzeichnen</h1>
<p>${eintraege.length} Abbildungen sind als <code>pruefen</code> markiert (Verdacht auf Buch- oder Fremdvorlage):
${anzahlTheorie} in der Theorie, ${anzahlUebung} in den Übungen. Stand: ${new Date().toLocaleString('de-AT')}</p>
<div class="anleitung">
  <strong>So wird eine Abbildung ersetzt:</strong>
  <ol>
    <li>Neu zeichnen (am besten als SVG) und unter dem angegebenen Pfad „neu“ in <code>public/bilder/…</code> speichern.</li>
    <li>In der Inhaltsdatei <code>src</code> bzw. <code>bild</code> auf den neuen Pfad ändern und bei Theorie-Abbildungen <code>pruefen</code> entfernen.</li>
    <li>Wenn eine Abbildung doch unbedenklich ist (z. B. selbst gezeichnet): Datei nach <code>public/bilder/…</code> verschieben und genauso umstellen.</li>
  </ol>
  Die Haken werden nur in diesem Browser gespeichert. Übersicht neu erzeugen: <code>npm run abbildungen</code>.
</div>
${[...gruppen.entries()]
  .map(([g, liste]) => {
    const [fach, nr, titel] = g.split('|');
    return `<h2>${esc(fach)} · Kapitel ${nr}: ${esc(titel)} <span class="leise">(${liste.length})</span></h2>
<table>${liste.map(zeile).join('')}</table>`;
  })
  .join('\n')}
<script>
  const SPEICHER = 'abbildungen-erledigt';
  let erledigt = [];
  try { erledigt = JSON.parse(localStorage.getItem(SPEICHER) || '[]'); } catch {}
  for (const tr of document.querySelectorAll('tr[data-id]')) {
    const box = tr.querySelector('input');
    const setze = () => tr.classList.toggle('erledigt', box.checked);
    box.checked = erledigt.includes(tr.dataset.id); setze();
    box.addEventListener('change', () => {
      setze();
      erledigt = [...document.querySelectorAll('tr[data-id]')].filter((t) => t.querySelector('input').checked).map((t) => t.dataset.id);
      try { localStorage.setItem(SPEICHER, JSON.stringify(erledigt)); } catch {}
    });
  }
</script>
</body>
</html>
`;

await writeFile(AUSGABE, html, 'utf8');

// Zusammenfassung im Terminal
console.log(`${eintraege.length} Abbildungen zu prüfen (${anzahlTheorie} Theorie, ${anzahlUebung} Übungen)\n`);
for (const [g, liste] of gruppen) {
  const [fach, nr, titel] = g.split('|');
  const t = liste.filter((e) => e.art === 'Theorie').length;
  console.log(`  ${fach} – Kap. ${nr} ${titel}: ${liste.length} (${t} Theorie, ${liste.length - t} Übungen)`);
}
const fehlend = eintraege.filter((e) => !e.vorhanden);
if (fehlend.length) console.log(`\n  Achtung: ${fehlend.length} Dateien fehlen in public/bilder-pruefen/`);
console.log(`\nÜbersicht: ${path.relative(WURZEL, AUSGABE)}`);
