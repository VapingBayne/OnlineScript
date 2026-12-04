/**
 * Skizze → SVG. Dieselbe Funktion zeichnet im Editor, beim Speichern (SVG-Datei für Lernseite
 * und Druck) und in den Vorschaubildern der Symbolleiste.
 */
import { boxAus, boxEcken, boxVereinen, type Box, type P } from './geometry';
import { symbolDef, vollstaendig } from './registry';
import { DEFS, SCHRIFT, SCHRIFTGROESSE, esc, n } from './svg-parts';
import type { Kontext, Skizze, SkizzenElement, SymbolDef } from './types';

export function kontext(el: SkizzenElement, def: SymbolDef): Kontext {
  const props = vollstaendig(def, el.props);
  if (def.punkte !== 1) return { punkte: el.punkte, props, abs: (p) => p };
  const [x, y] = el.punkte[0]!;
  const sx = el.spiegeln && def.spiegelbar !== false ? -1 : 1;
  const w = (el.drehung * Math.PI) / 180;
  const c = Math.cos(w);
  const s = Math.sin(w);
  return { punkte: el.punkte, props, abs: ([px, py]) => [x + sx * px * c - py * s, y + sx * px * s + py * c] };
}

/** SVG-Fragment eines Elements (Form + Beschriftung) */
export function elementSvg(el: SkizzenElement): string {
  const def = symbolDef(el.typ);
  if (!def) return '';
  const k = kontext(el, def);
  let form = def.zeichnen(k);
  if (def.punkte === 1) {
    const [x, y] = el.punkte[0]!;
    const t = [`translate(${n(x)} ${n(y)})`];
    if (el.drehung) t.push(`rotate(${n(el.drehung)})`);
    if (el.spiegeln && def.spiegelbar !== false) t.push('scale(-1 1)');
    form = `<g transform="${t.join(' ')}">${form}</g>`;
  }
  return form + (def.text?.(k) ?? '');
}

const absBox = (k: Kontext, b: Box): Box => boxAus(boxEcken(b).map(k.abs));

/** umschließendes Rechteck (absolut, inklusive Beschriftung) */
export function elementGrenzen(el: SkizzenElement): Box | null {
  const def = symbolDef(el.typ);
  if (!def) return null;
  const k = kontext(el, def);
  const form = def.punkte === 1 ? absBox(k, def.grenzen(k)) : def.grenzen(k);
  const text = def.textGrenzen?.(k);
  return text ? boxVereinen([form, text]) : form;
}

/** Einrast-Punkte (absolut) */
export function elementAnker(el: SkizzenElement): P[] {
  const def = symbolDef(el.typ);
  if (!def) return [];
  const k = kontext(el, def);
  return def.anker(k).map(k.abs);
}

/** Kanten zum Einrasten (absolut) */
export function elementKanten(el: SkizzenElement): [P, P][] {
  const def = symbolDef(el.typ);
  if (!def?.kanten) return [];
  const k = kontext(el, def);
  return def.kanten(k).map(([a, b]) => [k.abs(a), k.abs(b)]);
}

export function skizzeGrenzen(elemente: readonly SkizzenElement[]): Box | null {
  return boxVereinen(elemente.map(elementGrenzen).filter((b): b is Box => b !== null));
}

export const SVG_RAND = 12;

/**
 * Vollständiges SVG, auf den Inhalt zugeschnitten, mit weißem Hintergrund (auch im
 * Dunkelmodus lesbar). `beschreibung` wird als &lt;title&gt; eingetragen.
 */
export function skizzeSvg(skizze: Pick<Skizze, 'elemente'>, beschreibung = ''): string {
  const b = skizzeGrenzen(skizze.elemente) ?? { x1: 0, y1: 0, x2: 100, y2: 60 };
  const x = Math.floor(b.x1 - SVG_RAND);
  const y = Math.floor(b.y1 - SVG_RAND);
  const w = Math.ceil(b.x2 + SVG_RAND) - x;
  const h = Math.ceil(b.y2 + SVG_RAND) - y;
  const titel = beschreibung.trim() ? `<title>${esc(beschreibung.trim())}</title>` : '';
  const inhalt = skizze.elemente.map(elementSvg).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" font-family="${SCHRIFT}" font-size="${SCHRIFTGROESSE}">${titel}${DEFS}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>\n${inhalt}\n</svg>\n`;
}
