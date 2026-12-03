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
/** Neu gezeichnete Vorschläge (SVG) zum Vergleich, gleicher Pfad wie unter public/bilder-pruefen/ */
const VORSCHLAEGE = path.join(WURZEL, 'abbildungen-vorschlaege');
/** Hinweise zu einzelnen Vorschlägen: { "/bilder-pruefen/…png": "Text" } */
const HINWEISE = JSON.parse(await readFile(path.join(VORSCHLAEGE, 'hinweise.json'), 'utf8').catch(() => '{}'));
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

// ------------------------------------------------------------------ Mehrfach verwendete Bilder
// Ein Bild, das an mehreren Stellen verwendet wird, erscheint nur einmal; die weiteren Stellen
// werden beim ersten Eintrag aufgelistet.
{
  /** @type {Map<string, any>} */
  const erste = new Map();
  const eindeutig = [];
  for (const e of eintraege) {
    const vorhanden = e.src ? erste.get(e.src) : undefined;
    if (vorhanden) {
      vorhanden.weitere.push(e);
      continue;
    }
    e.weitere = [];
    if (e.src) erste.set(e.src, e);
    eindeutig.push(e);
  }
  eintraege.length = 0;
  eintraege.push(...eindeutig);
}

// ------------------------------------------------------------------ Status
for (const e of eintraege) {
  e.vorhanden = e.src ? await existiert(path.join(PUBLIC, e.src)) : false;
  e.ersatz = ersatzPfad(e.src);
  e.ersatzVorhanden = await existiert(path.join(PUBLIC, e.ersatz));
  e.vorschlag = e.src.replace(/^\/bilder-pruefen\//, 'abbildungen-vorschlaege/').replace(/\.(png|jpe?g)$/i, '.svg');
  e.vorschlagVorhanden = await existiert(path.join(WURZEL, e.vorschlag));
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

/** Auswahl pro Abbildung (wird im Browser gespeichert und als JSON exportiert) */
const entscheidung = (e) => `
      <fieldset class="entscheidung">
        <legend>Entscheidung</legend>
        <label><input type="radio" name="e-${esc(e.src)}" value="" checked /> offen</label>
        <label><input type="radio" name="e-${esc(e.src)}" value="uebernehmen" ${e.vorschlagVorhanden ? '' : 'disabled'} /> ✔ übernehmen</label>
        <label><input type="radio" name="e-${esc(e.src)}" value="ueberarbeiten" ${e.vorschlagVorhanden ? '' : 'disabled'} /> ✎ überarbeiten</label>
        <label><input type="radio" name="e-${esc(e.src)}" value="cad" /> ⚙ mache ich selbst (CAD)</label>
        <textarea rows="2" placeholder="Anmerkung (z. B. was am Vorschlag zu ändern ist)" aria-label="Anmerkung"></textarea>
      </fieldset>`;

const info = (e) => `
      <div class="ort"><span class="art ${e.art === 'Übung' ? 'uebung' : ''}">${e.art}</span> ${esc(e.fach)} · ${esc(e.nr)} ${esc(e.unterkapitel)}</div>
      ${e.weitere.map((w) => `<div class="ort">auch: ${esc(w.nr)} ${esc(w.unterkapitel)}</div>`).join('')}
      <div class="beschreibung">${esc(e.beschreibung)}</div>
      <div class="pfade leise"><code>${esc(e.src)}</code> in <code>${esc(e.quelle)}</code></div>`;

const bild = (src, alt) => `<a href="${esc(src)}" target="_blank"><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" /></a>`;

/** Gegenüberstellung Original ↔ neu gezeichneter Vorschlag */
const vergleich = (e) => `
  <article class="vergleich" data-id="${esc(e.src)}">
    ${info(e)}
    <div class="paar">
      <figure><figcaption>Original (nicht veröffentlichen)</figcaption>${e.vorhanden ? bild(`public${e.src}`, 'Original') : '<span class="fehlt">Datei fehlt</span>'}</figure>
      <figure><figcaption>Vorschlag (SVG)</figcaption>${bild(e.vorschlag, 'Vorschlag')}</figure>
    </div>
    ${HINWEISE[e.src] ? `<p class="hinweis-claude"><strong>Hinweis von Claude:</strong> ${esc(HINWEISE[e.src])}</p>` : ''}
    ${entscheidung(e)}
  </article>`;

const zeile = (e) => `
  <tr data-id="${esc(e.src)}">
    <td class="vorschau">${e.vorhanden ? bild(`public${e.src}`, '') : '<span class="fehlt">Datei fehlt</span>'}</td>
    <td>${info(e)}${HINWEISE[e.src] ? `<p class="hinweis-claude"><strong>Hinweis von Claude:</strong> ${esc(HINWEISE[e.src])}</p>` : ''}${entscheidung(e)}</td>
  </tr>`;

const mitVorschlag = eintraege.filter((e) => e.vorschlagVorhanden);
const ohneVorschlag = eintraege.filter((e) => !e.vorschlagVorhanden);
const gruppenOhne = new Map();
for (const e of ohneVorschlag) {
  const g = `${e.fach}|${e.kapitelNr}|${e.kapitel}`;
  if (!gruppenOhne.has(g)) gruppenOhne.set(g, []);
  gruppenOhne.get(g).push(e);
}

const html = `<!doctype html>
<html lang="de-AT">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Abbildungen nachzeichnen</title>
<style>
  :root { color-scheme: light dark; --rand: #ccc; --leise: #666; --flaeche: #f6f8fa; }
  @media (prefers-color-scheme: dark) { :root { --rand: #444; --leise: #aaa; --flaeche: #1d2125; } }
  body { font-family: system-ui, sans-serif; max-width: 1200px; margin: 0 auto; padding: 1rem; line-height: 1.4; }
  h2 { margin-top: 2.5rem; border-bottom: 2px solid var(--rand); padding-bottom: .25rem; }
  table { border-collapse: collapse; width: 100%; }
  td { border-bottom: 1px solid var(--rand); padding: .6rem .4rem; vertical-align: top; }
  .vorschau { width: 200px; } .vorschau img { max-width: 200px; max-height: 150px; background: #fff; border: 1px solid var(--rand); }
  .ort { font-weight: 600; } .beschreibung { margin: .25rem 0; }
  .pfade { font-size: .8rem; } .leise { color: var(--leise); }
  .art { font-size: .75rem; padding: .05rem .4rem; border-radius: 3px; background: #2471a3; color: #fff; }
  .art.uebung { background: #b9770e; }
  .fehlt { color: #c0392b; }
  .anleitung { background: color-mix(in srgb, #2471a3 10%, transparent); padding: .75rem 1rem; border-radius: 6px; }
  .leiste { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; gap: .5rem 1rem; align-items: center;
    background: Canvas; border-bottom: 1px solid var(--rand); padding: .5rem 0; }
  .leiste button, .leiste label.knopf { font: inherit; padding: .35rem .8rem; border: 1px solid var(--rand); border-radius: 6px; background: var(--flaeche); cursor: pointer; }
  .leiste .zaehler span { margin-right: .75rem; white-space: nowrap; }
  .vergleich { border: 1px solid var(--rand); border-radius: 8px; padding: .75rem 1rem; margin: 1rem 0; }
  .paar { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1rem; margin: .75rem 0; }
  @media (max-width: 50rem) { .paar { grid-template-columns: minmax(0, 1fr); } }
  .paar figure { margin: 0; } .paar figcaption { font-size: .85rem; color: var(--leise); margin-bottom: .25rem; }
  .paar img { max-width: 100%; max-height: 420px; background: #fff; border: 1px solid var(--rand); display: block; }
  .entscheidung { border: 0; padding: 0; margin: .5rem 0 0; display: flex; flex-wrap: wrap; gap: .3rem 1.1rem; align-items: center; }
  .entscheidung legend { font-weight: 600; float: left; margin-right: .5rem; padding: 0; }
  .entscheidung label { white-space: nowrap; cursor: pointer; }
  .entscheidung label:has(input:disabled) { opacity: .4; cursor: default; }
  .entscheidung textarea { flex: 1 1 100%; font: inherit; padding: .3rem .5rem; }
  [data-wahl="uebernehmen"] { border-left: 6px solid #1e8449; background: color-mix(in srgb, #1e8449 7%, transparent); }
  [data-wahl="ueberarbeiten"] { border-left: 6px solid #b9770e; background: color-mix(in srgb, #b9770e 8%, transparent); }
  [data-wahl="cad"] { border-left: 6px solid #2471a3; background: color-mix(in srgb, #2471a3 7%, transparent); }
  .meldung { font-size: .9rem; color: var(--leise); }
  .hinweis-claude { background: color-mix(in srgb, #8e44ad 10%, transparent); border-radius: 6px; padding: .4rem .7rem; margin: .5rem 0; }
</style>
</head>
<body>
<h1>Abbildungen nachzeichnen</h1>
<p>${eintraege.length} Abbildungen sind als <code>pruefen</code> markiert (Verdacht auf Buch- oder Fremdvorlage):
${anzahlTheorie} in der Theorie, ${anzahlUebung} in den Übungen. Davon <strong>${mitVorschlag.length} neu gezeichnet</strong> und bereit zur Prüfung.
Stand: ${new Date().toLocaleString('de-AT')}</p>
<div class="anleitung">
  <strong>So geht's:</strong>
  <ol>
    <li>Oben unter „Neu gezeichnet“ Original und Vorschlag vergleichen und pro Bild wählen:
      <strong>✔ übernehmen</strong>, <strong>✎ überarbeiten</strong> (in der Anmerkung schreiben, was zu ändern ist)
      oder <strong>⚙ mache ich selbst (CAD)</strong>. „CAD“ geht auch bei den Bildern weiter unten ohne Vorschlag.</li>
    <li>Die Auswahl merkt sich dieser Browser automatisch. Wenn du fertig bist: <strong>„Entscheidungen speichern“</strong> –
      die Datei <code>abbildungen-entscheidungen.json</code> in den Ordner <code>apps/learn/</code> legen und Claude Bescheid geben.
      Übernommene Bilder werden dann eingebunden (Markierung <code>pruefen</code> entfällt), zu überarbeitende neu gezeichnet.</li>
    <li>Am anderen Rechner: „Entscheidungen laden“ und die Datei auswählen.</li>
  </ol>
  Übersicht neu erzeugen: <code>npm run abbildungen</code>.
</div>

<div class="leiste">
  <button type="button" id="speichern">💾 Entscheidungen speichern</button>
  <label class="knopf">📂 Entscheidungen laden <input type="file" id="laden" accept="application/json,.json" hidden /></label>
  <span class="zaehler" aria-live="polite"></span>
  <span class="meldung" role="status"></span>
</div>

${
  mitVorschlag.length
    ? `<h2>Neu gezeichnet – bitte prüfen <span class="leise">(${mitVorschlag.length})</span></h2>
${mitVorschlag.map(vergleich).join('\n')}`
    : ''
}

<h2>Noch ohne Vorschlag <span class="leise">(${ohneVorschlag.length})</span></h2>
${[...gruppenOhne.entries()]
  .map(([g, liste]) => {
    const [fach, nr, titel] = g.split('|');
    return `<h3>${esc(fach)} · Kapitel ${nr}: ${esc(titel)} <span class="leise">(${liste.length})</span></h3>
<table>${liste.map(zeile).join('')}</table>`;
  })
  .join('\n')}
<script>
  const SPEICHER = 'abbildungen-entscheidungen';
  /** @type {Record<string, {wahl: string, anmerkung: string}>} */
  let daten = {};
  try { daten = JSON.parse(localStorage.getItem(SPEICHER) || '{}'); } catch {}
  const elemente = [...document.querySelectorAll('[data-id]')];
  const zaehler = document.querySelector('.zaehler');
  const meldung = document.querySelector('.meldung');

  function anzeigen() {
    for (const el of elemente) {
      const d = daten[el.dataset.id] || { wahl: '', anmerkung: '' };
      for (const r of el.querySelectorAll('input[type=radio]')) r.checked = r.value === (d.wahl || '');
      el.querySelector('textarea').value = d.anmerkung || '';
      el.dataset.wahl = d.wahl || '';
    }
    const n = (w) => Object.values(daten).filter((d) => d.wahl === w).length;
    zaehler.innerHTML = '<span>✔ ' + n('uebernehmen') + ' übernehmen</span><span>✎ ' + n('ueberarbeiten') +
      ' überarbeiten</span><span>⚙ ' + n('cad') + ' CAD</span>';
  }
  function merken() {
    try { localStorage.setItem(SPEICHER, JSON.stringify(daten)); } catch {}
    anzeigen();
  }
  for (const el of elemente) {
    const id = el.dataset.id;
    const aktualisieren = () => {
      const wahl = el.querySelector('input[type=radio]:checked')?.value || '';
      const anmerkung = el.querySelector('textarea').value.trim();
      if (wahl || anmerkung) daten[id] = { wahl, anmerkung }; else delete daten[id];
      merken();
    };
    el.addEventListener('change', aktualisieren);
  }
  document.getElementById('speichern').addEventListener('click', () => {
    const inhalt = JSON.stringify({ stand: new Date().toISOString(), entscheidungen: daten }, null, 2);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([inhalt], { type: 'application/json' }));
    a.download = 'abbildungen-entscheidungen.json';
    a.click();
    URL.revokeObjectURL(a.href);
    meldung.textContent = 'Gespeichert – Datei nach apps/learn/ legen.';
  });
  document.getElementById('laden').addEventListener('change', async (ev) => {
    const datei = ev.target.files[0];
    if (!datei) return;
    try {
      const json = JSON.parse(await datei.text());
      daten = json.entscheidungen || {};
      merken();
      meldung.textContent = 'Geladen: ' + Object.keys(daten).length + ' Entscheidungen.';
    } catch { meldung.textContent = 'Die Datei konnte nicht gelesen werden.'; }
  });
  anzeigen();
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
