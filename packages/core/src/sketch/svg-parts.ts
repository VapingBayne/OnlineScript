/**
 * Stil und SVG-Bausteine des Zeichen-Editors – gleiche Farben und Strichstärken wie die neu
 * gezeichneten Abbildungen der Lernseite.
 */
import { pfeilGeometrie } from '../lib/svg';
import type { P } from './geometry';
import { rund } from './geometry';

export const SCHRIFT = 'Arial, Helvetica, sans-serif';
export const SCHRIFTGROESSE = 15;

export const FARBEN = {
  schwarz: '#111',
  rot: '#c0392b',
  blau: '#1f5f99',
  grau: '#555',
  gruen: '#1e8449',
} as const;
export type Farbe = keyof typeof FARBEN;
export const FARB_OPTIONEN = [
  ['rot', 'rot'],
  ['blau', 'blau'],
  ['schwarz', 'schwarz'],
  ['grau', 'grau'],
  ['gruen', 'grün'],
] as const;
export const farbe = (name: unknown, standard: Farbe = 'schwarz'): string =>
  FARBEN[(typeof name === 'string' && name in FARBEN ? name : standard) as Farbe];

export const KOERPER = '#dfe6ee';
export const FUELLUNGEN = {
  grau: KOERPER,
  weiss: '#fff',
  schraffiert: 'url(#sk-s)',
  schraffiert2: 'url(#sk-s2)',
  keine: 'none',
} as const;
export const FUELL_OPTIONEN = [
  ['grau', 'grau'],
  ['weiss', 'weiß'],
  ['schraffiert', 'schraffiert (Schnitt)'],
  ['schraffiert2', 'schraffiert, Gegenrichtung (Nachbarteil)'],
  ['keine', 'keine'],
] as const;
export const fuellung = (name: unknown): string =>
  FUELLUNGEN[(typeof name === 'string' && name in FUELLUNGEN ? name : 'grau') as keyof typeof FUELLUNGEN];

export const STRICHE = { voll: '', strichliert: '7 4', strichpunkt: '14 3 2 3' } as const;
export const STRICH_OPTIONEN = [
  ['voll', 'voll'],
  ['strichliert', 'strichliert'],
  ['strichpunkt', 'Strichpunkt (Mittellinie)'],
] as const;
export const STAERKEN = { duenn: 1, mittel: 1.6, dick: 2.6 } as const;
export const STAERKE_OPTIONEN = [
  ['duenn', 'dünn'],
  ['mittel', 'mittel'],
  ['dick', 'dick'],
] as const;

/** gemeinsame Definitionen (Schraffuren, Schrift-Hof) – einmal pro SVG */
export const DEFS = `<defs><pattern id="sk-h" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="#555" stroke-width="1"/></pattern><pattern id="sk-s" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#eef2f7"/><line x1="0" y1="0" x2="0" y2="8" stroke="#555" stroke-width="1"/></pattern><pattern id="sk-s2" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="8" height="8" fill="#f3efe6"/><line x1="0" y1="0" x2="0" y2="8" stroke="#555" stroke-width="1"/></pattern><style>.sk-frei{paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}</style></defs>`;

export const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const n = (x: number): string => String(rund(x));
export const pt = (p: P): string => `${n(p[0])},${n(p[1])}`;
export const pts = (liste: readonly P[]): string => liste.map(pt).join(' ');

export function linie(a: P, b: P, attr: string): string {
  return `<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" ${attr}/>`;
}

export const strichAttr = (farbeHex: string, breite: number, strich = ''): string =>
  `stroke="${farbeHex}" stroke-width="${breite}" fill="none"${strich ? ` stroke-dasharray="${strich}"` : ''}`;

/**
 * Pfeil von a nach b (Linie + gefüllte Spitze). `kopf` = Länge der Spitze.
 */
export function pfeil(a: P, b: P, farbeHex: string, breite: number, kopf: number, strich = ''): string {
  const g = pfeilGeometrie(a[0], a[1], b[0], b[1], kopf);
  if (!g) return '';
  return (
    linie(a, [g.ende.x, g.ende.y], `${strichAttr(farbeHex, breite, strich)} stroke-linecap="butt"`) +
    `<polygon points="${g.spitze}" fill="${farbeHex}"/>`
  );
}

/** nur die Spitze eines Pfeils, der in Richtung von a nach b zeigt (Spitze bei b) */
export function spitze(a: P, b: P, farbeHex: string, kopf: number): string {
  const g = pfeilGeometrie(a[0], a[1], b[0], b[1], kopf);
  return g ? `<polygon points="${g.spitze}" fill="${farbeHex}"/>` : '';
}

/* ---------------------------------------------------------------- Formelzeichen */

const GRIECHISCH: Record<string, string> = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', epsilon: 'ε', varepsilon: 'ε', eta: 'η',
  vartheta: 'ϑ', theta: 'θ', lambda: 'λ', mu: 'μ', nu: 'ν', pi: 'π', rho: 'ρ', sigma: 'σ', Sigma: 'Σ',
  tau: 'τ', varphi: 'φ', phi: 'φ', omega: 'ω', Omega: 'Ω', varrho: 'ϱ', kappa: 'κ', psi: 'ψ',
};

/** ersetzt \alpha, \sigma … durch griechische Buchstaben */
export const griechisch = (s: string): string => s.replace(/\\([A-Za-z]+)/g, (m, name: string) => GRIECHISCH[name] ?? m);

const BUCHSTABE = /^[A-Za-zΑ-Ωα-ωϑϱ]$/;
const MIT_INDEX = /^([A-Za-zΑ-Ωα-ωϑϱ]+'*)_(?:\{([^}]*)\}|(.+))$/;
const ZAHL = /^[+-]?\d/;

/**
 * Formelzeichen im HTL-Stil: „F_A“ → F kursiv mit tiefgestelltem A, einzelne Buchstaben kursiv,
 * Einheiten nach einer Zahl aufrecht („F_A = 4,8 kN“). Liefert den Inhalt eines &lt;text&gt; und
 * eine geschätzte Breite in px.
 */
export function formel(text: string, groesse: number, alsFormel = true): { inhalt: string; breite: number } {
  const roh = griechisch(text);
  if (!alsFormel) return { inhalt: esc(roh), breite: roh.length * groesse * 0.56 };
  const tokens = roh.split(/(\s+)/);
  const tief = Math.round(groesse * 0.3);
  const klein = Math.round(groesse * 0.72);
  let inhalt = '';
  let breite = 0;
  let verschoben = false;
  let vorigeZahl = false;
  const teil = (t: string, attr = '') => {
    const zurueck = verschoben ? ` dy="${-tief}"` : '';
    verschoben = false;
    return attr || zurueck ? `<tspan${attr}${zurueck}>${esc(t)}</tspan>` : esc(t);
  };
  for (const t of tokens) {
    if (!t) continue;
    if (/^\s+$/.test(t)) {
      inhalt += teil(' ');
      breite += groesse * 0.28;
      continue;
    }
    const m = MIT_INDEX.exec(t);
    if (m) {
      const idx = m[2] ?? m[3] ?? '';
      inhalt += teil(m[1]!, ' font-style="italic"') + `<tspan font-size="${klein}" dy="${tief}">${esc(idx)}</tspan>`;
      verschoben = true;
      breite += m[1]!.length * groesse * 0.56 + idx.length * klein * 0.56;
      vorigeZahl = false;
    } else if (BUCHSTABE.test(t) && !vorigeZahl) {
      inhalt += teil(t, ' font-style="italic"');
      breite += groesse * 0.56;
      vorigeZahl = false;
    } else {
      inhalt += teil(t);
      breite += t.length * groesse * 0.56;
      vorigeZahl = ZAHL.test(t);
    }
  }
  return { inhalt, breite };
}

export interface TextOptionen {
  groesse?: number;
  anker?: 'start' | 'middle' | 'end';
  farbe?: string;
  /** weißer Hof um die Schrift (lesbar über Linien) */
  hof?: boolean;
  formel?: boolean;
  /** senkrecht um den Punkt zentrieren statt auf der Grundlinie */
  mittig?: boolean;
}

export function textSvg(p: P, text: string, o: TextOptionen = {}): string {
  if (!text.trim()) return '';
  const groesse = o.groesse ?? SCHRIFTGROESSE;
  const { inhalt } = formel(text, groesse, o.formel ?? true);
  const attr = [
    `x="${n(p[0])}"`,
    `y="${n(p[1])}"`,
    o.mittig ? 'dy="0.35em"' : '',
    groesse !== SCHRIFTGROESSE ? `font-size="${groesse}"` : '',
    o.anker && o.anker !== 'start' ? `text-anchor="${o.anker}"` : '',
    o.farbe && o.farbe !== FARBEN.schwarz ? `fill="${o.farbe}"` : '',
    o.hof !== false ? 'class="sk-frei"' : '',
  ]
    .filter(Boolean)
    .join(' ');
  return `<text ${attr}>${inhalt}</text>`;
}

/** geschätztes Rechteck einer Beschriftung (für Zuschnitt und Auswahl) */
export function textBox(p: P, text: string, o: TextOptionen = {}) {
  const groesse = o.groesse ?? SCHRIFTGROESSE;
  const { breite } = formel(text, groesse, o.formel ?? true);
  const x1 = o.anker === 'middle' ? p[0] - breite / 2 : o.anker === 'end' ? p[0] - breite : p[0];
  const oben = o.mittig ? p[1] - groesse * 0.65 : p[1] - groesse * 0.95;
  return { x1, y1: oben, x2: x1 + breite, y2: oben + groesse * 1.35 };
}

/**
 * Textanker für eine Beschriftung, die in Richtung `dir` neben einem Punkt steht
 * (rechts → start, links → end, sonst middle).
 */
export function ankerFuer(dir: P): 'start' | 'middle' | 'end' {
  if (dir[0] > 0.35) return 'start';
  if (dir[0] < -0.35) return 'end';
  return 'middle';
}
