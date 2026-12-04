/**
 * Symbole für Elektrotechnik-Schaltungen (Grundausstattung, Schaltzeichen nach IEC 60617).
 *
 * Zweipole (Widerstand, Quelle …) haben zwei Griffpunkte = Anschlüsse; das Schaltzeichen sitzt in
 * der Mitte, die Zuleitungen füllen den Rest. So lassen sie sich direkt an Leitungen anschließen.
 */
import { add, boxAus, boxEcken, einheit, mitte, mul, normale, sub, abstand, type Box, type P } from '../geometry';
import { FARB_OPTIONEN, ankerFuer, farbe, linie, n, pfeil, pts, spitze, textBox, textSvg, type TextOptionen } from '../svg-parts';
import type { Feld, Gruppe, Kontext, SymbolDef } from '../types';

const SCHWARZ = '#111';
const LEITUNG = `stroke="${SCHWARZ}" stroke-width="1.6" fill="none" stroke-linejoin="round"`;
const KONTUR = `fill="#fff" stroke="${SCHWARZ}" stroke-width="1.6" stroke-linejoin="round"`;

const txt = (k: Kontext, name: string): string => String(k.props[name] ?? '');
const zwei = (k: Kontext): [P, P] => [k.punkte[0]!, k.punkte[1]!];

/* ---------------------------------------------------------------- Zweipole */

interface Geo {
  a: P;
  b: P;
  m: P;
  u: P;
  /** lokale Koordinate (x entlang der Leitung, y quer dazu) → absolut */
  abs: (p: P) => P;
  winkel: number;
}

function geo(k: Kontext): Geo {
  const [a, b] = zwei(k);
  const u = einheit(sub(b, a));
  const nn = normale(u);
  const m = mitte(a, b);
  return {
    a,
    b,
    m,
    u,
    abs: ([x, y]) => add(add(m, mul(u, x)), mul(nn, y)),
    winkel: (Math.atan2(u[1], u[0]) * 180) / Math.PI,
  };
}

const fName = (standard: string): Feld => ({
  art: 'text',
  name: 'name',
  label: 'Bezeichnung',
  standard,
  hilfe: 'Index mit _: R_1, U_q',
});
const fWert: Feld = { art: 'text', name: 'wert', label: 'Wert', standard: '', hilfe: 'z. B. 100 \\Omega, 4,7 k\\Omega, 12 V, 10 \\mu F' };
const fSeite: Feld = {
  art: 'auswahl',
  name: 'seite',
  label: 'Beschriftung auf Seite',
  optionen: [
    ['links', 'links (waagrecht: oben)'],
    ['rechts', 'rechts (waagrecht: unten)'],
  ],
  standard: 'links',
};

function beschriftung(k: Kontext, hoehe: number): { svg: string; box: Box | null } {
  const name = txt(k, 'name').trim();
  const wert = txt(k, 'wert').trim();
  const text = name && wert ? `${name} = ${wert}` : name || wert;
  if (!text) return { svg: '', box: null };
  const g = geo(k);
  const nn = normale(g.u);
  const seite = txt(k, 'seite') === 'rechts' ? nn : mul(nn, -1);
  const p = add(g.m, mul(seite, hoehe / 2 + 9));
  const o: TextOptionen = { anker: ankerFuer(seite), mittig: true };
  return { svg: textSvg(p, text, o), box: textBox(p, text, o) };
}

interface ZweipolDef {
  typ: string;
  label: string;
  kurz?: string;
  gruppe: Gruppe;
  felder: Feld[];
  /** Länge des Schaltzeichens entlang der Leitung (die Zuleitungen enden bei ±laenge/2) */
  laenge: number;
  /** Ausdehnung quer zur Leitung (für Rechteck und Beschriftung) */
  hoehe: number;
  /** Schaltzeichen lokal: x entlang der Leitung von −laenge/2 bis +laenge/2 */
  koerper: (k: Kontext) => string;
  /** zusätzlich absolut gezeichnet (nicht gedreht, z. B. Buchstaben im Messgerät) */
  aufrecht?: (k: Kontext, g: Geo) => string;
  beschriften?: boolean;
}

function zweipol(d: ZweipolDef): SymbolDef {
  const text = (k: Kontext) => (d.beschriften === false ? { svg: '', box: null } : beschriftung(k, d.hoehe));
  return {
    typ: d.typ,
    label: d.label,
    kurz: d.kurz,
    gruppe: d.gruppe,
    punkte: 2,
    start: [
      [-40, 0],
      [40, 0],
    ],
    felder: d.felder,
    zeichnen: (k) => {
      const g = geo(k);
      const l = Math.min(d.laenge, abstand(g.a, g.b)) / 2;
      return (
        linie(g.a, g.abs([-l, 0]), LEITUNG) +
        linie(g.abs([l, 0]), g.b, LEITUNG) +
        `<g transform="translate(${n(g.m[0])} ${n(g.m[1])}) rotate(${n(g.winkel)})">${d.koerper(k)}</g>` +
        (d.aufrecht?.(k, g) ?? '')
      );
    },
    text: (k) => text(k).svg,
    textGrenzen: (k) => text(k).box,
    anker: (k) => {
      const g = geo(k);
      return [g.a, g.b, g.m];
    },
    grenzen: (k) => {
      const g = geo(k);
      const ecken = boxEcken({ x1: -d.laenge / 2, y1: -d.hoehe / 2, x2: d.laenge / 2, y2: d.hoehe / 2 }).map(g.abs);
      return boxAus([g.a, g.b, ...ecken], 2);
    },
  };
}

const widerstand = zweipol({
  typ: 'widerstand',
  label: 'Widerstand',
  gruppe: 'et-bauteile',
  felder: [fName('R_1'), fWert, fSeite],
  laenge: 36,
  hoehe: 12,
  koerper: () => `<rect x="-18" y="-6" width="36" height="12" ${KONTUR}/>`,
});

const kondensator = zweipol({
  typ: 'kondensator',
  label: 'Kondensator',
  gruppe: 'et-bauteile',
  felder: [fName('C_1'), fWert, fSeite],
  laenge: 8,
  hoehe: 26,
  koerper: () =>
    linie([-4, -13], [-4, 13], `stroke="${SCHWARZ}" stroke-width="2.4"`) + linie([4, -13], [4, 13], `stroke="${SCHWARZ}" stroke-width="2.4"`),
});

const spule = zweipol({
  typ: 'spule',
  label: 'Spule',
  gruppe: 'et-bauteile',
  felder: [
    fName('L_1'),
    fWert,
    fSeite,
    {
      art: 'auswahl',
      name: 'darstellung',
      label: 'Darstellung',
      optionen: [
        ['boegen', 'Bögen (IEC)'],
        ['rechteck', 'gefülltes Rechteck'],
      ],
      standard: 'boegen',
    },
  ],
  laenge: 40,
  hoehe: 12,
  koerper: (k) =>
    txt(k, 'darstellung') === 'rechteck'
      ? `<rect x="-18" y="-5" width="36" height="10" fill="${SCHWARZ}"/>`
      : `<path d="M -20 0 a 5 5 0 0 1 10 0 a 5 5 0 0 1 10 0 a 5 5 0 0 1 10 0 a 5 5 0 0 1 10 0" ${LEITUNG}/>`,
});

const lampe = zweipol({
  typ: 'lampe',
  label: 'Lampe',
  gruppe: 'et-bauteile',
  felder: [fName('E_1'), fWert, fSeite],
  laenge: 24,
  hoehe: 24,
  koerper: () =>
    `<circle cx="0" cy="0" r="12" ${KONTUR}/>` +
    linie([-8.5, -8.5], [8.5, 8.5], `stroke="${SCHWARZ}" stroke-width="1.6"`) +
    linie([-8.5, 8.5], [8.5, -8.5], `stroke="${SCHWARZ}" stroke-width="1.6"`),
});

const schalter = zweipol({
  typ: 'schalter',
  label: 'Schalter',
  gruppe: 'et-bauteile',
  felder: [
    fName('S_1'),
    {
      art: 'auswahl',
      name: 'stellung',
      label: 'Stellung',
      optionen: [
        ['offen', 'offen'],
        ['geschlossen', 'geschlossen'],
      ],
      standard: 'offen',
    },
    fSeite,
  ],
  laenge: 28,
  hoehe: 24,
  koerper: (k) =>
    linie([-14, 0], txt(k, 'stellung') === 'geschlossen' ? [14, 0] : [11, -13], `stroke="${SCHWARZ}" stroke-width="1.8" stroke-linecap="round"`) +
    `<circle cx="-14" cy="0" r="1.8" fill="${SCHWARZ}"/>`,
});

const diodenKoerper = () =>
  `<polygon points="-10,-10 -10,10 10,0" ${KONTUR}/>` + linie([10, -10], [10, 10], `stroke="${SCHWARZ}" stroke-width="1.8"`);

const diode = zweipol({
  typ: 'diode',
  label: 'Diode',
  gruppe: 'et-bauteile',
  felder: [fName('V_1'), fWert, fSeite],
  laenge: 20,
  hoehe: 20,
  koerper: diodenKoerper,
});

const led = zweipol({
  typ: 'led',
  label: 'LED',
  gruppe: 'et-bauteile',
  felder: [fName('V_1'), fWert, fSeite],
  laenge: 20,
  hoehe: 36,
  koerper: () =>
    diodenKoerper() +
    pfeil([0, -12], [8, -20], SCHWARZ, 1.1, 6) +
    pfeil([6, -9], [14, -17], SCHWARZ, 1.1, 6),
});

const spannungsquelle = zweipol({
  typ: 'spannungsquelle',
  label: 'Spannungsquelle',
  kurz: 'U-Quelle',
  gruppe: 'et-quellen',
  felder: [
    fName('U_q'),
    fWert,
    fSeite,
    {
      art: 'auswahl',
      name: 'art',
      label: 'Art',
      optionen: [
        ['gleich', 'Gleichspannung'],
        ['wechsel', 'Wechselspannung'],
      ],
      standard: 'gleich',
    },
  ],
  laenge: 28,
  hoehe: 28,
  koerper: (k) =>
    `<circle cx="0" cy="0" r="14" ${KONTUR}/>` +
    (txt(k, 'art') === 'wechsel'
      ? `<path d="M -8 0 C -6 -9, -2 -9, 0 0 S 6 9, 8 0" ${LEITUNG}/>`
      : linie([-14, 0], [14, 0], `stroke="${SCHWARZ}" stroke-width="1.6"`)),
});

const stromquelle = zweipol({
  typ: 'stromquelle',
  label: 'Stromquelle',
  kurz: 'I-Quelle',
  gruppe: 'et-quellen',
  felder: [fName('I_q'), fWert, fSeite],
  laenge: 28,
  hoehe: 28,
  koerper: () => `<circle cx="0" cy="0" r="14" ${KONTUR}/>` + linie([0, -14], [0, 14], `stroke="${SCHWARZ}" stroke-width="1.6"`),
});

const batterie = zweipol({
  typ: 'batterie',
  label: 'Batterie',
  gruppe: 'et-quellen',
  felder: [fName('U_B'), fWert, fSeite, { art: 'schalter', name: 'plus', label: 'Pluszeichen am langen Strich', standard: true }],
  laenge: 8,
  hoehe: 28,
  koerper: () =>
    linie([-4, -14], [-4, 14], `stroke="${SCHWARZ}" stroke-width="1.6"`) + linie([4, -7], [4, 7], `stroke="${SCHWARZ}" stroke-width="4"`),
  // Pluszeichen auf der Seite gegenüber der Beschriftung
  aufrecht: (k, g) =>
    k.props.plus === true
      ? textSvg(g.abs([-11, txt(k, 'seite') === 'rechts' ? -15 : 15]), '+', { anker: 'middle', mittig: true, formel: false, groesse: 13 })
      : '',
});

function messgeraet(typ: string, label: string, buchstabe: string, name: string): SymbolDef {
  return zweipol({
    typ,
    label,
    gruppe: 'et-mess',
    felder: [fName(name), fSeite],
    laenge: 24,
    hoehe: 24,
    koerper: () => `<circle cx="0" cy="0" r="12" ${KONTUR}/>`,
    aufrecht: (_k, g) => textSvg(g.m, buchstabe, { anker: 'middle', mittig: true, formel: false, hof: false }),
  });
}

/* ---------------------------------------------------------------- Leitungen */

function leitungsEcke(k: Kontext): P {
  const [a, b] = zwei(k);
  return txt(k, 'zuerst') === 'senkrecht' ? [a[0], b[1]] : [b[0], a[1]];
}

const leitung: SymbolDef = {
  typ: 'leitung',
  label: 'Leitung',
  gruppe: 'et-leitungen',
  punkte: 2,
  winkelRasten: false,
  start: [
    [-40, 0],
    [40, 0],
  ],
  felder: [
    {
      art: 'auswahl',
      name: 'zuerst',
      label: 'Verlauf (rechtwinklig)',
      optionen: [
        ['waagrecht', 'zuerst waagrecht'],
        ['senkrecht', 'zuerst senkrecht'],
      ],
      standard: 'waagrecht',
    },
  ],
  zeichnen: (k) => {
    const [a, b] = zwei(k);
    return `<polyline points="${pts([a, leitungsEcke(k), b])}" ${LEITUNG}/>`;
  },
  trefferPunkte: (k) => {
    const [a, b] = zwei(k);
    return [a, leitungsEcke(k), b];
  },
  anker: (k) => {
    const [a, b] = zwei(k);
    return [a, b, leitungsEcke(k)];
  },
  kanten: (k) => {
    const [a, b] = zwei(k);
    const c = leitungsEcke(k);
    return [
      [a, c],
      [c, b],
    ];
  },
  grenzen: (k) => boxAus(zwei(k), 2),
};

const knoten: SymbolDef = {
  typ: 'knoten',
  label: 'Knoten',
  gruppe: 'et-leitungen',
  punkte: 1,
  start: [[0, 0]],
  felder: [],
  zeichnen: () => `<circle cx="0" cy="0" r="3.5" fill="${SCHWARZ}"/>`,
  anker: () => [[0, 0]],
  grenzen: () => boxAus([[0, 0]], 4),
};

const kreuzung: SymbolDef = {
  typ: 'kreuzung',
  label: 'Kreuzung',
  gruppe: 'et-leitungen',
  punkte: 1,
  start: [[0, 0]],
  felder: [
    {
      art: 'auswahl',
      name: 'darstellung',
      label: 'Darstellung (ohne Verbindung)',
      optionen: [
        ['bogen', 'mit Bogen'],
        ['einfach', 'einfach gekreuzt (IEC)'],
      ],
      standard: 'bogen',
    },
  ],
  zeichnen: (k) =>
    (txt(k, 'darstellung') === 'einfach'
      ? linie([-20, 0], [20, 0], LEITUNG)
      : `<path d="M -20 0 L -6 0 A 6 6 0 0 1 6 0 L 20 0" ${LEITUNG}/>`) + linie([0, -20], [0, 20], LEITUNG),
  anker: () => [
    [-20, 0],
    [20, 0],
    [0, -20],
    [0, 20],
  ],
  grenzen: () => boxAus([[0, 0]], 20),
};

const masse: SymbolDef = {
  typ: 'masse',
  label: 'Masse',
  gruppe: 'et-quellen',
  punkte: 1,
  start: [[0, 0]],
  felder: [],
  zeichnen: () =>
    linie([0, 0], [0, 10], LEITUNG) +
    linie([-10, 10], [10, 10], LEITUNG) +
    linie([-6.5, 14], [6.5, 14], LEITUNG) +
    linie([-3, 18], [3, 18], LEITUNG),
  anker: () => [[0, 0]],
  grenzen: () => ({ x1: -10, y1: 0, x2: 10, y2: 19 }),
};

/* ---------------------------------------------------------------- Zählpfeile */

function pfeilText(k: Kontext, at: P) {
  const [a, b] = zwei(k);
  const u = einheit(sub(b, a));
  const seite = txt(k, 'seite') === 'rechts' ? normale(u) : mul(normale(u), -1);
  const t = txt(k, 'name');
  if (!t.trim()) return { svg: '', box: null };
  const p = add(at, mul(seite, 12));
  const o: TextOptionen = { anker: ankerFuer(seite), mittig: true, farbe: farbe(k.props.farbe, 'blau') };
  return { svg: textSvg(p, t, o), box: textBox(p, t, o) };
}

const fPfeilSeite: Feld = {
  art: 'auswahl',
  name: 'seite',
  label: 'Beschriftung auf Seite',
  optionen: [
    ['links', 'links vom Pfeil'],
    ['rechts', 'rechts vom Pfeil'],
  ],
  standard: 'rechts',
};

const spannungspfeil: SymbolDef = {
  typ: 'spannungspfeil',
  label: 'Spannung U',
  gruppe: 'et-mess',
  punkte: 2,
  start: [
    [-30, 0],
    [30, 0],
  ],
  felder: [fName('U_1'), { art: 'auswahl', name: 'farbe', label: 'Farbe', optionen: FARB_OPTIONEN, standard: 'blau' }, fPfeilSeite],
  zeichnen: (k) => pfeil(...zwei(k), farbe(k.props.farbe, 'blau'), 1.4, 10),
  text: (k) => pfeilText(k, mitte(...zwei(k))).svg,
  textGrenzen: (k) => pfeilText(k, mitte(...zwei(k))).box,
  anker: (k) => zwei(k),
  grenzen: (k) => boxAus(zwei(k), 6),
};

/** Strompfeil: nur die Spitze in der Mitte (auf die Leitung legen) */
const strompfeil: SymbolDef = {
  typ: 'strompfeil',
  label: 'Strom I',
  gruppe: 'et-mess',
  punkte: 2,
  start: [
    [-15, 0],
    [15, 0],
  ],
  felder: [fName('I'), { art: 'auswahl', name: 'farbe', label: 'Farbe', optionen: FARB_OPTIONEN, standard: 'rot' }, fPfeilSeite],
  zeichnen: (k) => {
    const [a, b] = zwei(k);
    const m = mitte(a, b);
    const u = einheit(sub(b, a));
    return spitze(sub(m, mul(u, 6)), add(m, mul(u, 6)), farbe(k.props.farbe, 'rot'), 12);
  },
  text: (k) => pfeilText(k, mitte(...zwei(k))).svg,
  textGrenzen: (k) => pfeilText(k, mitte(...zwei(k))).box,
  anker: (k) => zwei(k),
  kanten: (k) => [zwei(k)],
  grenzen: (k) => boxAus([mitte(...zwei(k))], 8),
};

export const ELEKTROTECHNIK: SymbolDef[] = [
  widerstand,
  kondensator,
  spule,
  lampe,
  schalter,
  diode,
  led,
  spannungsquelle,
  stromquelle,
  batterie,
  masse,
  leitung,
  knoten,
  kreuzung,
  messgeraet('amperemeter', 'Amperemeter', 'A', 'A_1'),
  messgeraet('voltmeter', 'Voltmeter', 'V', 'V_1'),
  spannungspfeil,
  strompfeil,
];

