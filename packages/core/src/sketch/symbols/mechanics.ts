/**
 * Symbole für Mechanik-Skizzen: Körper, Lager, Kräfte, Hilfsmittel, Beschriftung.
 * Neues Symbol = neuer Eintrag in dieser Liste (oder einer weiteren Datei, eingehängt in registry.ts).
 */
import { add, boxAus, einheit, lerp, mitte, mul, normale, sub, abstand, type Box, type P } from '../geometry';
import {
  FARB_OPTIONEN,
  FUELL_OPTIONEN,
  KOERPER,
  STAERKE_OPTIONEN,
  STAERKEN,
  STRICHE,
  STRICH_OPTIONEN,
  ankerFuer,
  farbe,
  fuellung,
  linie,
  n,
  pfeil,
  pt,
  pts,
  spitze,
  strichAttr,
  textBox,
  textSvg,
  type TextOptionen,
} from '../svg-parts';
import type { Feld, Kontext, SymbolDef } from '../types';

/* ---------------------------------------------------------------- Hilfen */

const zahl = (k: Kontext, name: string): number => Number(k.props[name]);
const txt = (k: Kontext, name: string): string => String(k.props[name] ?? '');
const ja = (k: Kontext, name: string): boolean => k.props[name] === true;

const SCHWARZ = '#111';
const KONTUR = `stroke="${SCHWARZ}" stroke-width="1.6" stroke-linejoin="round"`;

const fName = (standard: string, label = 'Bezeichnung'): Feld => ({
  art: 'text',
  name: 'name',
  label,
  standard,
  hilfe: 'Index mit _: F_A, M_b, F_{R0}; griechisch mit \\: \\sigma, \\alpha',
});
const fFarbe = (standard: string): Feld => ({ art: 'auswahl', name: 'farbe', label: 'Farbe', optionen: FARB_OPTIONEN, standard });
const fFuellung = (standard: string): Feld => ({ art: 'auswahl', name: 'fuellung', label: 'Füllung', optionen: FUELL_OPTIONEN, standard });

const zwei = (k: Kontext): [P, P] => [k.punkte[0]!, k.punkte[1]!];
const zweiAnker = (k: Kontext): P[] => {
  const [a, b] = zwei(k);
  return [a, b, mitte(a, b)];
};
const zweiKante = (k: Kontext): [P, P][] => [zwei(k)];
/** Seite „links“ der Richtung a→b am Bildschirm (für waagrecht nach rechts: oben) */
const links = (u: P): P => [u[1], -u[0]];

/** Beschriftung neben einem Punkt in Richtung `dir` (nicht mitgedreht) */
function beschriftung(at: P, dir: P, text: string, farbeHex: string, abstandPx = 12): { svg: string; box: Box | null } {
  if (!text.trim()) return { svg: '', box: null };
  const d = einheit(dir);
  const p = add(at, mul(d, abstandPx));
  const o: TextOptionen = { anker: ankerFuer(d), mittig: true, farbe: farbeHex };
  return { svg: textSvg(p, text, o), box: textBox(p, text, o) };
}

function rechteckLokal(w: number, h: number): P[] {
  return [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ];
}
const kantenAus = (ecken: P[]): [P, P][] => ecken.map((p, i) => [p, ecken[(i + 1) % ecken.length]!]);
const mittenAus = (ecken: P[]): P[] => kantenAus(ecken).map(([a, b]) => mitte(a, b));

/* ---------------------------------------------------------------- Körper */

function balkenEcken(k: Kontext): P[] {
  const [a, b] = zwei(k);
  const nn = mul(normale(einheit(sub(b, a))), zahl(k, 'hoehe') / 2);
  return [sub(a, nn), sub(b, nn), add(b, nn), add(a, nn)];
}

const balken: SymbolDef = {
  typ: 'balken',
  label: 'Balken',
  gruppe: 'koerper',
  punkte: 2,
  start: [
    [-120, 0],
    [120, 0],
  ],
  felder: [
    { art: 'zahl', name: 'hoehe', label: 'Höhe', min: 4, max: 80, schritt: 2, standard: 12, einheit: 'px' },
    fFuellung('grau'),
  ],
  zeichnen: (k) => `<polygon points="${pts(balkenEcken(k))}" fill="${fuellung(k.props.fuellung)}" ${KONTUR}/>`,
  anker: (k) => {
    const e = balkenEcken(k);
    return [...zweiAnker(k), ...e, ...mittenAus(e)];
  },
  kanten: (k) => {
    const e = balkenEcken(k);
    return [
      [e[0]!, e[1]!],
      [e[3]!, e[2]!],
    ];
  },
  grenzen: (k) => boxAus(balkenEcken(k)),
};

const stab: SymbolDef = {
  typ: 'stab',
  label: 'Stab',
  gruppe: 'koerper',
  punkte: 2,
  start: [
    [-60, 40],
    [60, -40],
  ],
  felder: [{ art: 'schalter', name: 'gelenke', label: 'Gelenke an den Enden', standard: true }],
  zeichnen: (k) => {
    const [a, b] = zwei(k);
    const g = ja(k, 'gelenke')
      ? [a, b].map((p) => `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="4" fill="#fff" stroke="${SCHWARZ}" stroke-width="1.5"/>`).join('')
      : '';
    return linie(a, b, `stroke="${SCHWARZ}" stroke-width="3" stroke-linecap="round"`) + g;
  },
  anker: zweiAnker,
  kanten: zweiKante,
  grenzen: (k) => boxAus(zwei(k), 5),
};

const seil: SymbolDef = {
  typ: 'seil',
  label: 'Seil',
  gruppe: 'koerper',
  punkte: 2,
  start: [
    [0, -60],
    [0, 60],
  ],
  felder: [],
  zeichnen: (k) => linie(...zwei(k), strichAttr(SCHWARZ, 1.3)),
  anker: zweiAnker,
  kanten: zweiKante,
  grenzen: (k) => boxAus(zwei(k), 2),
};

const rolle: SymbolDef = {
  typ: 'rolle',
  label: 'Rolle',
  gruppe: 'koerper',
  punkte: 1,
  start: [[0, 0]],
  felder: [
    { art: 'zahl', name: 'radius', label: 'Radius', min: 6, max: 150, schritt: 1, standard: 25, einheit: 'px' },
    { art: 'schalter', name: 'achse', label: 'Achse zeigen', standard: true },
  ],
  zeichnen: (k) => {
    const r = zahl(k, 'radius');
    return (
      `<circle cx="0" cy="0" r="${n(r)}" fill="${KOERPER}" ${KONTUR}/>` +
      (ja(k, 'achse') ? `<circle cx="0" cy="0" r="3" fill="${SCHWARZ}"/>` : '')
    );
  },
  anker: (k) => {
    const r = zahl(k, 'radius');
    return [
      [0, 0],
      [r, 0],
      [-r, 0],
      [0, r],
      [0, -r],
    ];
  },
  grenzen: (k) => boxAus([[0, 0]], zahl(k, 'radius') + 1),
};

function rechteckSymbol(typ: string, label: string, w: number, h: number, f: string): SymbolDef {
  return {
    typ,
    label,
    gruppe: 'koerper',
    punkte: 1,
    start: [[0, 0]],
    felder: [
      { art: 'zahl', name: 'breite', label: 'Breite', min: 4, max: 1000, schritt: 2, standard: w, einheit: 'px' },
      { art: 'zahl', name: 'hoehe', label: 'Höhe', min: 4, max: 1000, schritt: 2, standard: h, einheit: 'px' },
      fFuellung(f),
    ],
    zeichnen: (k) => {
      const w2 = zahl(k, 'breite');
      const h2 = zahl(k, 'hoehe');
      return `<rect x="${n(-w2 / 2)}" y="${n(-h2 / 2)}" width="${n(w2)}" height="${n(h2)}" fill="${fuellung(k.props.fuellung)}" ${KONTUR}/>`;
    },
    anker: (k) => {
      const e = rechteckLokal(zahl(k, 'breite'), zahl(k, 'hoehe'));
      return [[0, 0], ...e, ...mittenAus(e)];
    },
    kanten: (k) => kantenAus(rechteckLokal(zahl(k, 'breite'), zahl(k, 'hoehe'))),
    grenzen: (k) => boxAus(rechteckLokal(zahl(k, 'breite'), zahl(k, 'hoehe')), 1),
  };
}

const kreis: SymbolDef = {
  typ: 'kreis',
  label: 'Kreis',
  gruppe: 'koerper',
  punkte: 1,
  start: [[0, 0]],
  felder: [
    { art: 'zahl', name: 'radius', label: 'Radius', min: 3, max: 500, schritt: 1, standard: 40, einheit: 'px' },
    fFuellung('keine'),
    { art: 'schalter', name: 'mittelpunkt', label: 'Mittelpunkt zeigen', standard: false },
  ],
  zeichnen: (k) => {
    const r = zahl(k, 'radius');
    return (
      `<circle cx="0" cy="0" r="${n(r)}" fill="${fuellung(k.props.fuellung)}" ${KONTUR}/>` +
      (ja(k, 'mittelpunkt') ? `<circle cx="0" cy="0" r="2.5" fill="${SCHWARZ}"/>` : '')
    );
  },
  anker: (k) => {
    const r = zahl(k, 'radius');
    return [
      [0, 0],
      [r, 0],
      [-r, 0],
      [0, r],
      [0, -r],
    ];
  },
  grenzen: (k) => boxAus([[0, 0]], zahl(k, 'radius') + 1),
};

const polygon: SymbolDef = {
  typ: 'polygon',
  label: 'Vieleck',
  gruppe: 'koerper',
  punkte: 'n',
  start: [
    [-50, 30],
    [50, 30],
    [20, -30],
    [-30, -30],
  ],
  punktweise: true,
  felder: [fFuellung('grau')],
  zeichnen: (k) => `<polygon points="${pts(k.punkte)}" fill="${fuellung(k.props.fuellung)}" ${KONTUR}/>`,
  anker: (k) => [...k.punkte, ...mittenAus(k.punkte)],
  kanten: (k) => kantenAus(k.punkte),
  grenzen: (k) => boxAus(k.punkte, 1),
};

/* „Kartoffel“: unregelmäßige, glatte Form für einen beliebigen Körper (Masse) */

/** Radiusfaktoren der 8 Stützpunkte je Variante */
const KARTOFFEL: Record<string, number[]> = {
  '1': [0.8, 1.02, 1, 1.05, 1, 1.02, 0.94, 1.04],
  '2': [0.95, 1, 0.8, 0.93, 0.88, 1, 0.84, 0.9],
  '3': [1, 0.78, 1, 0.9, 0.82, 0.97, 0.88, 0.94],
  '4': [1, 0.93, 0.85, 0.93, 1, 1, 1, 1],
};

/** geschlossene, glatte Kurve durch die Stützpunkte (Catmull-Rom → kubische Bézier) */
function kartoffelGeo(k: Kontext) {
  const f = KARTOFFEL[txt(k, 'form')] ?? KARTOFFEL['1']!;
  const a = zahl(k, 'breite') / 2;
  const b = zahl(k, 'hoehe') / 2;
  const p: P[] = f.map((r, i) => {
    const w = (i / f.length) * 2 * Math.PI - Math.PI / 2;
    return [Math.cos(w) * a * r, Math.sin(w) * b * r];
  });
  const m = p.length;
  const steuer: P[] = [];
  let d = `M ${pt(p[0]!)}`;
  for (let i = 0; i < m; i++) {
    const p0 = p[(i + m - 1) % m]!;
    const p1 = p[i]!;
    const p2 = p[(i + 1) % m]!;
    const p3 = p[(i + 2) % m]!;
    const c1 = add(p1, mul(sub(p2, p0), 1 / 6));
    const c2 = sub(p2, mul(sub(p3, p1), 1 / 6));
    steuer.push(c1, c2);
    d += ` C ${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return { p, d: `${d} Z`, box: boxAus([...p, ...steuer], 1) };
}

function kartoffelText(k: Kontext) {
  const t = txt(k, 'name');
  const at = k.abs([0, 0]);
  const o: TextOptionen = { anker: 'middle', mittig: true };
  return { svg: textSvg(at, t, o), box: t.trim() ? textBox(at, t, o) : null };
}

const kartoffel: SymbolDef = {
  typ: 'kartoffel',
  label: 'Körper (Kartoffelform)',
  kurz: 'Kartoffel',
  gruppe: 'koerper',
  punkte: 1,
  start: [[0, 0]],
  felder: [
    fName('m'),
    { art: 'zahl', name: 'breite', label: 'Breite', min: 10, max: 1000, schritt: 2, standard: 100, einheit: 'px' },
    { art: 'zahl', name: 'hoehe', label: 'Höhe', min: 10, max: 1000, schritt: 2, standard: 70, einheit: 'px' },
    {
      art: 'auswahl',
      name: 'form',
      label: 'Form',
      optionen: [
        ['1', 'Variante 1'],
        ['2', 'Variante 2'],
        ['3', 'Variante 3'],
        ['4', 'Variante 4 (eiförmig)'],
      ],
      standard: '1',
    },
    fFuellung('grau'),
  ],
  zeichnen: (k) => `<path d="${kartoffelGeo(k).d}" fill="${fuellung(k.props.fuellung)}" ${KONTUR}/>`,
  text: (k) => kartoffelText(k).svg,
  textGrenzen: (k) => kartoffelText(k).box,
  anker: (k) => [[0, 0], ...kartoffelGeo(k).p],
  grenzen: (k) => kartoffelGeo(k).box,
};

/* ---------------------------------------------------------------- Lager */

const schraffurBand = (x1: number, x2: number, y: number, tiefe = 8) =>
  `<rect x="${n(x1)}" y="${n(y)}" width="${n(x2 - x1)}" height="${tiefe}" fill="url(#sk-h)"/>` +
  linie([x1, y], [x2, y], `stroke="${SCHWARZ}" stroke-width="1.6"`);
const gelenkKreis = (p: P = [0, 0], r = 3.5) =>
  `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${r}" fill="#fff" stroke="${SCHWARZ}" stroke-width="1.6"/>`;

const festlager: SymbolDef = {
  typ: 'festlager',
  label: 'Festlager',
  gruppe: 'lager',
  punkte: 1,
  start: [[0, 0]],
  felder: [],
  zeichnen: () =>
    `<polygon points="0,0 -14,24 14,24" fill="#fff" ${KONTUR}/>` + schraffurBand(-20, 20, 24) + gelenkKreis(),
  anker: () => [[0, 0]],
  grenzen: () => ({ x1: -20, y1: -4, x2: 20, y2: 32 }),
};

const loslager: SymbolDef = {
  typ: 'loslager',
  label: 'Loslager',
  gruppe: 'lager',
  punkte: 1,
  start: [[0, 0]],
  felder: [],
  zeichnen: () =>
    `<polygon points="0,0 -14,20 14,20" fill="#fff" ${KONTUR}/>` + schraffurBand(-20, 20, 26) + gelenkKreis(),
  anker: () => [[0, 0]],
  grenzen: () => ({ x1: -20, y1: -4, x2: 20, y2: 34 }),
};

const einspannung: SymbolDef = {
  typ: 'einspannung',
  label: 'Einspannung',
  gruppe: 'lager',
  punkte: 1,
  start: [[0, 0]],
  felder: [{ art: 'zahl', name: 'hoehe', label: 'Höhe', min: 20, max: 300, schritt: 2, standard: 60, einheit: 'px' }],
  zeichnen: (k) => {
    const h = zahl(k, 'hoehe') / 2;
    return (
      `<rect x="-10" y="${n(-h)}" width="10" height="${n(2 * h)}" fill="url(#sk-h)"/>` +
      linie([0, -h], [0, h], `stroke="${SCHWARZ}" stroke-width="1.6"`)
    );
  },
  anker: (k) => {
    const h = zahl(k, 'hoehe') / 2;
    return [
      [0, 0],
      [0, -h],
      [0, h],
    ];
  },
  kanten: (k) => {
    const h = zahl(k, 'hoehe') / 2;
    return [
      [
        [0, -h],
        [0, h],
      ],
    ];
  },
  grenzen: (k) => ({ x1: -10, y1: -zahl(k, 'hoehe') / 2, x2: 1, y2: zahl(k, 'hoehe') / 2 }),
};

const gelenk: SymbolDef = {
  typ: 'gelenk',
  label: 'Gelenk',
  gruppe: 'lager',
  punkte: 1,
  start: [[0, 0]],
  felder: [],
  zeichnen: () => gelenkKreis([0, 0], 4.5),
  anker: () => [[0, 0]],
  grenzen: () => boxAus([[0, 0]], 6),
};

function bodenSymbol(typ: string, label: string, start: P[]): SymbolDef {
  const band = (k: Kontext): P[] => {
    const [a, b] = zwei(k);
    const nn = mul(normale(einheit(sub(b, a))), ja(k, 'umkehren') ? -9 : 9);
    return [a, b, add(b, nn), add(a, nn)];
  };
  return {
    typ,
    label,
    gruppe: 'lager',
    punkte: 2,
    start,
    felder: [{ art: 'schalter', name: 'umkehren', label: 'Schraffur auf der anderen Seite', standard: false }],
    zeichnen: (k) =>
      `<polygon points="${pts(band(k))}" fill="url(#sk-h)"/>` + linie(...zwei(k), `stroke="${SCHWARZ}" stroke-width="1.6"`),
    anker: zweiAnker,
    kanten: zweiKante,
    grenzen: (k) => boxAus(band(k)),
  };
}

/* ---------------------------------------------------------------- Kräfte */

const fBeschriftungOrt: Feld = {
  art: 'auswahl',
  name: 'ort',
  label: 'Beschriftung bei',
  optionen: [
    ['anfang', 'Anfang'],
    ['mitte', 'Mitte'],
    ['ende', 'Spitze'],
  ],
  standard: 'anfang',
};
const fSeite: Feld = {
  art: 'auswahl',
  name: 'seite',
  label: 'Beschriftung auf Seite',
  optionen: [
    ['links', 'links vom Pfeil'],
    ['rechts', 'rechts vom Pfeil'],
  ],
  standard: 'links',
};

function kraftText(k: Kontext) {
  const [a, b] = zwei(k);
  const u = einheit(sub(b, a));
  const seite = txt(k, 'seite') === 'rechts' ? normale(u) : links(u);
  const ort = txt(k, 'ort');
  const basis = ort === 'ende' ? sub(b, mul(u, 10)) : ort === 'mitte' ? mitte(a, b) : add(a, mul(u, 6));
  return beschriftung(basis, seite, txt(k, 'name'), farbe(k.props.farbe, 'rot'), 13);
}

const kraft: SymbolDef = {
  typ: 'kraft',
  label: 'Kraft',
  gruppe: 'kraefte',
  punkte: 2,
  start: [
    [0, -70],
    [0, 0],
  ],
  felder: [
    fName('F'),
    fFarbe('rot'),
    {
      art: 'auswahl',
      name: 'stil',
      label: 'Linie',
      optionen: [
        ['voll', 'voll'],
        ['strichliert', 'strichliert (z. B. Komponenten)'],
      ],
      standard: 'voll',
    },
    fBeschriftungOrt,
    fSeite,
  ],
  zeichnen: (k) => {
    const gestrichelt = txt(k, 'stil') === 'strichliert';
    return pfeil(...zwei(k), farbe(k.props.farbe, 'rot'), gestrichelt ? 2.2 : 3, 16, gestrichelt ? STRICHE.strichliert : '');
  },
  text: (k) => kraftText(k).svg,
  textGrenzen: (k) => kraftText(k).box,
  anker: (k) => zwei(k),
  kanten: zweiKante,
  grenzen: (k) => boxAus(zwei(k), 8),
};

function lastGeo(k: Kontext) {
  const [a, b] = zwei(k);
  const u = einheit(sub(b, a));
  const s = mul(links(u), ja(k, 'umkehren') ? -1 : 1);
  return { a, b, s, ta: add(a, mul(s, zahl(k, 'q1'))), tb: add(b, mul(s, zahl(k, 'q2'))) };
}
function lastText(k: Kontext) {
  const g = lastGeo(k);
  return beschriftung(mitte(g.ta, g.tb), g.s, txt(k, 'name'), farbe(k.props.farbe, 'rot'), 12);
}

const streckenlast: SymbolDef = {
  typ: 'streckenlast',
  label: 'Streckenlast',
  gruppe: 'kraefte',
  punkte: 2,
  start: [
    [-80, 0],
    [80, 0],
  ],
  felder: [
    fName('q'),
    { art: 'zahl', name: 'q1', label: 'Höhe am Anfang', min: 0, max: 200, schritt: 2, standard: 30, einheit: 'px' },
    { art: 'zahl', name: 'q2', label: 'Höhe am Ende', min: 0, max: 200, schritt: 2, standard: 30, einheit: 'px' },
    fFarbe('rot'),
    { art: 'schalter', name: 'umkehren', label: 'auf der anderen Seite', standard: false },
  ],
  zeichnen: (k) => {
    const { a, b, ta, tb } = lastGeo(k);
    const f = farbe(k.props.farbe, 'rot');
    const anzahl = Math.max(2, Math.round(abstand(a, b) / 20));
    let s = `<polygon points="${pts([a, b, tb, ta])}" fill="${f}" fill-opacity="0.12" stroke="none"/>`;
    s += linie(ta, tb, strichAttr(f, 1.6));
    for (let i = 0; i <= anzahl; i++) {
      const t = i / anzahl;
      const fuss = lerp(a, b, t);
      const kopf = lerp(ta, tb, t);
      if (abstand(fuss, kopf) > 6) s += pfeil(kopf, fuss, f, 1.4, 8);
    }
    return s;
  },
  text: (k) => lastText(k).svg,
  textGrenzen: (k) => lastText(k).box,
  anker: (k) => {
    const { a, b, ta, tb } = lastGeo(k);
    return [a, b, mitte(a, b), ta, tb];
  },
  kanten: zweiKante,
  grenzen: (k) => {
    const { a, b, ta, tb } = lastGeo(k);
    return boxAus([a, b, ta, tb], 4);
  },
};

const winkelPunkt = (r: number, grad: number): P => {
  const w = (grad * Math.PI) / 180;
  return [r * Math.cos(w), r * Math.sin(w)];
};

function momentText(k: Kontext) {
  const r = zahl(k, 'radius');
  const ort = k.abs(winkelPunkt(r, -45));
  return beschriftung(ort, sub(ort, k.abs([0, 0])), txt(k, 'name'), farbe(k.props.farbe, 'rot'), 9);
}

const moment: SymbolDef = {
  typ: 'moment',
  label: 'Moment',
  gruppe: 'kraefte',
  punkte: 1,
  start: [[0, 0]],
  felder: [
    fName('M'),
    {
      art: 'auswahl',
      name: 'richtung',
      label: 'Drehsinn',
      optionen: [
        ['gegen', 'gegen den Uhrzeigersinn'],
        ['mit', 'im Uhrzeigersinn'],
      ],
      standard: 'gegen',
    },
    { art: 'zahl', name: 'radius', label: 'Radius', min: 10, max: 120, schritt: 1, standard: 22, einheit: 'px' },
    fFarbe('rot'),
  ],
  zeichnen: (k) => {
    const r = zahl(k, 'radius');
    const f = farbe(k.props.farbe, 'rot');
    const kw = (12 / r) * (180 / Math.PI);
    const mit = txt(k, 'richtung') === 'mit';
    // Bogen über 270°, Lücke rechts; Winkel am Bildschirm (positiv = im Uhrzeigersinn)
    const [von, bis, ziel, sweep] = mit ? [45, 315 - kw, 315, 1] : [315, 45 + kw, 45, 0];
    const p1 = winkelPunkt(r, von);
    const p2 = winkelPunkt(r, bis);
    return (
      `<path d="M ${pt(p1)} A ${n(r)} ${n(r)} 0 1 ${sweep} ${pt(p2)}" ${strichAttr(f, 2.4)}/>` +
      spitze(winkelPunkt(r, mit ? ziel - kw * 1.15 : ziel + kw * 1.15), winkelPunkt(r, ziel), f, 13) +
      `<circle cx="0" cy="0" r="2" fill="${f}"/>`
    );
  },
  text: (k) => momentText(k).svg,
  textGrenzen: (k) => momentText(k).box,
  anker: () => [[0, 0]],
  grenzen: (k) => boxAus([[0, 0]], zahl(k, 'radius') + 7),
};

/* ---------------------------------------------------------------- Hilfsmittel */

const MASS = '#444';
/** Strichstärke der Maßhilfslinien (auch im Maß selbst) */
const MASS_HILF = 0.9;

function massGeo(k: Kontext) {
  const [a, b] = zwei(k);
  const d = zahl(k, 'abstand');
  const vz = d < 0 ? -1 : 1;
  let A: P;
  let B: P;
  let off: P;
  switch (txt(k, 'ausrichtung')) {
    case 'waagrecht': {
      const y0 = (d < 0 ? Math.min(a[1], b[1]) : Math.max(a[1], b[1])) + d;
      A = [a[0], y0];
      B = [b[0], y0];
      off = [0, vz];
      break;
    }
    case 'senkrecht': {
      const x0 = (d < 0 ? Math.min(a[0], b[0]) : Math.max(a[0], b[0])) + d;
      A = [x0, a[1]];
      B = [x0, b[1]];
      off = [vz, 0];
      break;
    }
    default: {
      const nn = normale(einheit(sub(b, a)));
      A = add(a, mul(nn, d));
      B = add(b, mul(nn, d));
      off = mul(nn, vz);
    }
  }
  return { a, b, A, B, off };
}
function massText(k: Kontext) {
  const g = massGeo(k);
  return beschriftung(mitte(g.A, g.B), g.off, txt(k, 'text'), SCHWARZ, 9);
}

const mass: SymbolDef = {
  typ: 'mass',
  label: 'Maß',
  gruppe: 'hilfsmittel',
  punkte: 2,
  start: [
    [-60, 0],
    [60, 0],
  ],
  felder: [
    { art: 'text', name: 'text', label: 'Maßzahl / Formelzeichen', standard: 'l', hilfe: 'z. B. l, a, 120, l_1' },
    {
      art: 'auswahl',
      name: 'ausrichtung',
      label: 'Ausrichtung',
      optionen: [
        ['parallel', 'parallel zur Strecke'],
        ['waagrecht', 'waagrecht'],
        ['senkrecht', 'senkrecht'],
      ],
      standard: 'parallel',
    },
    { art: 'zahl', name: 'abstand', label: 'Abstand der Maßlinie', min: -300, max: 300, schritt: 2, standard: -30, einheit: 'px' },
  ],
  zeichnen: (k) => {
    const { a, b, A, B } = massGeo(k);
    const attr = strichAttr(MASS, MASS_HILF);
    let s = '';
    for (const [p, q] of [
      [a, A],
      [b, B],
    ] as [P, P][]) {
      if (abstand(p, q) > 4) {
        const r = einheit(sub(q, p));
        s += linie(add(p, mul(r, 3)), add(q, mul(r, 6)), attr);
      }
    }
    const l = abstand(A, B);
    if (l < 1) return s;
    const u = einheit(sub(B, A));
    if (l >= 30) {
      s += linie(A, B, strichAttr(MASS, 1));
      s += spitze(add(A, mul(u, 10)), A, MASS, 9) + spitze(sub(B, mul(u, 10)), B, MASS, 9);
    } else {
      s += linie(sub(A, mul(u, 18)), add(B, mul(u, 18)), strichAttr(MASS, 1));
      s += spitze(sub(A, mul(u, 10)), A, MASS, 9) + spitze(add(B, mul(u, 10)), B, MASS, 9);
    }
    return s;
  },
  text: (k) => massText(k).svg,
  textGrenzen: (k) => massText(k).box,
  anker: (k) => {
    const { a, b, A, B } = massGeo(k);
    return [a, b, A, B];
  },
  grenzen: (k) => {
    const { a, b, A, B } = massGeo(k);
    return boxAus([a, b, A, B], 6);
  },
};

/** einzelne Maßhilfslinie (z. B. für Maße an schrägen Kanten oder Bezugslinien) */
const masshilfslinie: SymbolDef = {
  typ: 'masshilfslinie',
  label: 'Maßhilfslinie',
  gruppe: 'hilfsmittel',
  punkte: 2,
  start: [
    [0, 0],
    [0, -50],
  ],
  felder: [],
  zeichnen: (k) => linie(...zwei(k), strichAttr(MASS, MASS_HILF)),
  anker: zweiAnker,
  kanten: zweiKante,
  grenzen: (k) => boxAus(zwei(k), 2),
};

function winkelGeo(k: Kontext) {
  const [s, p1, p2] = [k.punkte[0]!, k.punkte[1]!, k.punkte[2]!];
  const a1 = Math.atan2(p1[1] - s[1], p1[0] - s[0]);
  let delta = Math.atan2(p2[1] - s[1], p2[0] - s[0]) - a1;
  while (delta > Math.PI) delta -= 2 * Math.PI;
  while (delta <= -Math.PI) delta += 2 * Math.PI;
  return { s, p1, p2, a1, delta, r: zahl(k, 'radius') };
}
function winkelText(k: Kontext) {
  const g = winkelGeo(k);
  const m = g.a1 + g.delta / 2;
  const dir: P = [Math.cos(m), Math.sin(m)];
  return beschriftung(add(g.s, mul(dir, g.r)), dir, txt(k, 'text'), SCHWARZ, 10);
}

const winkel: SymbolDef = {
  typ: 'winkel',
  label: 'Winkel',
  gruppe: 'hilfsmittel',
  punkte: 3,
  start: [
    [0, 0],
    [70, 0],
    [50, -50],
  ],
  felder: [
    { art: 'text', name: 'text', label: 'Bezeichnung', standard: '\\alpha' },
    { art: 'zahl', name: 'radius', label: 'Radius', min: 8, max: 200, schritt: 1, standard: 30, einheit: 'px' },
    { art: 'schalter', name: 'schenkel', label: 'Schenkel strichliert zeichnen', standard: false },
  ],
  zeichnen: (k) => {
    const { s, p1, p2, a1, delta, r } = winkelGeo(k);
    const q1 = add(s, [r * Math.cos(a1), r * Math.sin(a1)]);
    const q2 = add(s, [r * Math.cos(a1 + delta), r * Math.sin(a1 + delta)]);
    const schenkel = ja(k, 'schenkel')
      ? linie(s, p1, strichAttr('#555', 1, STRICHE.strichliert)) + linie(s, p2, strichAttr('#555', 1, STRICHE.strichliert))
      : '';
    return schenkel + `<path d="M ${pt(q1)} A ${n(r)} ${n(r)} 0 0 ${delta > 0 ? 1 : 0} ${pt(q2)}" ${strichAttr(SCHWARZ, 1.2)}/>`;
  },
  text: (k) => winkelText(k).svg,
  textGrenzen: (k) => winkelText(k).box,
  anker: (k) => k.punkte.slice(0, 3),
  grenzen: (k) => {
    const g = winkelGeo(k);
    return ja(k, 'schenkel') ? boxAus([g.s, g.p1, g.p2], 2) : boxAus([g.s], g.r + 2);
  },
};

function linienSymbol(typ: string, label: string, stil: string, staerke: string, f: string, start: P[]): SymbolDef {
  return {
    typ,
    label,
    gruppe: 'hilfsmittel',
    punkte: 2,
    start,
    felder: [
      { art: 'auswahl', name: 'stil', label: 'Linienart', optionen: STRICH_OPTIONEN, standard: stil },
      { art: 'auswahl', name: 'staerke', label: 'Strichstärke', optionen: STAERKE_OPTIONEN, standard: staerke },
      fFarbe(f),
      {
        art: 'auswahl',
        name: 'pfeil',
        label: 'Pfeilspitze',
        optionen: [
          ['keine', 'keine'],
          ['ende', 'am Ende'],
          ['beide', 'an beiden Enden'],
        ],
        standard: 'keine',
      },
    ],
    zeichnen: (k) => {
      const [a, b] = zwei(k);
      const fh = farbe(k.props.farbe, 'schwarz');
      const breite = STAERKEN[txt(k, 'staerke') as keyof typeof STAERKEN] ?? 1.6;
      const strich = STRICHE[txt(k, 'stil') as keyof typeof STRICHE] ?? '';
      const p = txt(k, 'pfeil');
      const kopf = 8 + breite * 2;
      const u = einheit(sub(b, a));
      const a2 = p === 'beide' ? add(a, mul(u, kopf * 0.7)) : a;
      const b2 = p !== 'keine' ? sub(b, mul(u, kopf * 0.7)) : b;
      return (
        linie(a2, b2, strichAttr(fh, breite, strich)) +
        (p !== 'keine' ? spitze(a, b, fh, kopf) : '') +
        (p === 'beide' ? spitze(b, a, fh, kopf) : '')
      );
    },
    anker: zweiAnker,
    kanten: zweiKante,
    grenzen: (k) => boxAus(zwei(k), 5),
  };
}

/** offener Linienzug mit beliebig vielen Punkten (Punkt für Punkt gezeichnet) */
const linienzug: SymbolDef = {
  typ: 'linienzug',
  label: 'Linienzug',
  gruppe: 'hilfsmittel',
  punkte: 'n',
  minPunkte: 2,
  punktweise: true,
  start: [
    [-60, 20],
    [0, -20],
    [60, 20],
  ],
  felder: linienSymbol('', '', 'voll', 'mittel', 'schwarz', []).felder,
  zeichnen: (k) => {
    const p = [...k.punkte];
    const fh = farbe(k.props.farbe, 'schwarz');
    const breite = STAERKEN[txt(k, 'staerke') as keyof typeof STAERKEN] ?? 1.6;
    const strich = STRICHE[txt(k, 'stil') as keyof typeof STRICHE] ?? '';
    const art = txt(k, 'pfeil');
    const kopf = 8 + breite * 2;
    const m = p.length;
    let spitzen = '';
    if (art !== 'keine' && m >= 2) {
      const [a, b] = [p[m - 2]!, p[m - 1]!];
      spitzen += spitze(a, b, fh, kopf);
      p[m - 1] = sub(b, mul(einheit(sub(b, a)), kopf * 0.7));
    }
    if (art === 'beide' && m >= 2) {
      const [a, b] = [k.punkte[1]!, k.punkte[0]!];
      spitzen += spitze(a, b, fh, kopf);
      p[0] = sub(b, mul(einheit(sub(b, a)), kopf * 0.7));
    }
    return `<polyline points="${pts(p)}" ${strichAttr(fh, breite, strich)} stroke-linejoin="round"/>` + spitzen;
  },
  trefferPunkte: (k) => k.punkte,
  anker: (k) => k.punkte,
  kanten: (k) => k.punkte.slice(1).map((b, i): [P, P] => [k.punkte[i]!, b]),
  grenzen: (k) => boxAus(k.punkte, 5),
};

const LAGEN: Record<string, P> = {
  o: [0, -1],
  ro: [1, -1],
  r: [1, 0],
  ru: [1, 1],
  u: [0, 1],
  lu: [-1, 1],
  l: [-1, 0],
  lo: [-1, -1],
};

function punktText(k: Kontext) {
  return beschriftung(k.abs([0, 0]), LAGEN[txt(k, 'lage')] ?? [1, -1], txt(k, 'name'), SCHWARZ, 9);
}

const punkt: SymbolDef = {
  typ: 'punkt',
  label: 'Punkt',
  gruppe: 'hilfsmittel',
  punkte: 1,
  start: [[0, 0]],
  felder: [
    fName('A'),
    {
      art: 'auswahl',
      name: 'lage',
      label: 'Beschriftung',
      optionen: [
        ['ro', 'rechts oben'],
        ['r', 'rechts'],
        ['ru', 'rechts unten'],
        ['u', 'unten'],
        ['lu', 'links unten'],
        ['l', 'links'],
        ['lo', 'links oben'],
        ['o', 'oben'],
      ],
      standard: 'ro',
    },
    {
      art: 'auswahl',
      name: 'form',
      label: 'Darstellung',
      optionen: [
        ['voll', 'gefüllter Punkt'],
        ['hohl', 'Kreis (hohl)'],
        ['keine', 'nur Beschriftung'],
      ],
      standard: 'voll',
    },
  ],
  zeichnen: (k) => {
    const form = txt(k, 'form');
    if (form === 'keine') return '';
    return form === 'hohl'
      ? `<circle cx="0" cy="0" r="3.5" fill="#fff" stroke="${SCHWARZ}" stroke-width="1.4"/>`
      : `<circle cx="0" cy="0" r="3.2" fill="${SCHWARZ}"/>`;
  },
  text: (k) => punktText(k).svg,
  textGrenzen: (k) => punktText(k).box,
  anker: () => [[0, 0]],
  grenzen: () => boxAus([[0, 0]], 4),
};

/* ---------------------------------------------------------------- Beschriftung */

const GROESSEN: Record<string, number> = { klein: 13, normal: 15, gross: 18 };

function textOptionen(k: Kontext): TextOptionen {
  const a = txt(k, 'ausrichtung');
  return {
    groesse: GROESSEN[txt(k, 'groesse')] ?? 15,
    anker: a === 'mitte' ? 'middle' : a === 'rechts' ? 'end' : 'start',
    farbe: farbe(k.props.farbe, 'schwarz'),
    formel: ja(k, 'formel'),
    mittig: true,
  };
}

const text: SymbolDef = {
  typ: 'text',
  label: 'Text',
  gruppe: 'beschriftung',
  punkte: 1,
  start: [[0, 0]],
  spiegelbar: false,
  felder: [
    { art: 'text', name: 'text', label: 'Text', standard: 'Text', hilfe: 'Formelzeichen: F_A, \\sigma_{zul}' },
    {
      art: 'auswahl',
      name: 'groesse',
      label: 'Größe',
      optionen: [
        ['klein', 'klein'],
        ['normal', 'normal'],
        ['gross', 'groß'],
      ],
      standard: 'normal',
    },
    {
      art: 'auswahl',
      name: 'ausrichtung',
      label: 'Ausrichtung',
      optionen: [
        ['links', 'linksbündig'],
        ['mitte', 'zentriert'],
        ['rechts', 'rechtsbündig'],
      ],
      standard: 'links',
    },
    fFarbe('schwarz'),
    { art: 'schalter', name: 'formel', label: 'Formelzeichen kursiv (F_A → F mit Index A)', standard: true },
  ],
  zeichnen: (k) => textSvg([0, 0], txt(k, 'text'), textOptionen(k)),
  anker: () => [[0, 0]],
  grenzen: (k) => textBox([0, 0], txt(k, 'text') || ' ', textOptionen(k)),
};

/* Koordinatensystem: Achsen mit Pfeil, Beschriftung bleibt beim Drehen aufrecht */

function koordinatenText(k: Kontext) {
  const lx = zahl(k, 'laengeX');
  const ly = zahl(k, 'laengeY');
  const fh = farbe(k.props.farbe, 'schwarz');
  const teile: [P, string, TextOptionen['anker']][] = [
    [[lx + 12, 0], txt(k, 'x'), 'middle'],
    [[0, -ly - 12], txt(k, 'y'), 'middle'],
    [[-9, 12], txt(k, 'ursprung'), 'middle'],
  ];
  let svg = '';
  let box: Box | null = null;
  for (const [lokal, t, anker] of teile) {
    if (!t.trim()) continue;
    const at = k.abs(lokal);
    const o: TextOptionen = { anker, mittig: true, farbe: fh };
    svg += textSvg(at, t, o);
    const b = textBox(at, t, o);
    box = box ? { x1: Math.min(box.x1, b.x1), y1: Math.min(box.y1, b.y1), x2: Math.max(box.x2, b.x2), y2: Math.max(box.y2, b.y2) } : b;
  }
  return { svg, box };
}

const koordinatensystem: SymbolDef = {
  typ: 'koordinatensystem',
  label: 'Koordinatensystem',
  kurz: 'x-y-System',
  gruppe: 'beschriftung',
  punkte: 1,
  start: [[0, 0]],
  felder: [
    { art: 'text', name: 'x', label: 'Beschriftung waagrechte Achse', standard: 'x' },
    { art: 'text', name: 'y', label: 'Beschriftung senkrechte Achse', standard: 'y' },
    { art: 'text', name: 'ursprung', label: 'Ursprung (leer = keine)', standard: '' },
    { art: 'zahl', name: 'laengeX', label: 'Länge waagrechte Achse', min: 20, max: 1000, schritt: 10, standard: 80, einheit: 'px' },
    { art: 'zahl', name: 'laengeY', label: 'Länge senkrechte Achse', min: 20, max: 1000, schritt: 10, standard: 80, einheit: 'px' },
    { art: 'schalter', name: 'negativ', label: 'Achsen auch in negative Richtung', standard: false },
    fFarbe('schwarz'),
  ],
  zeichnen: (k) => {
    const lx = zahl(k, 'laengeX');
    const ly = zahl(k, 'laengeY');
    const fh = farbe(k.props.farbe, 'schwarz');
    const neg = ja(k, 'negativ');
    return (
      pfeil([neg ? -lx * 0.4 : 0, 0], [lx, 0], fh, 1.3, 10) +
      pfeil([0, neg ? ly * 0.4 : 0], [0, -ly], fh, 1.3, 10) +
      `<circle cx="0" cy="0" r="2" fill="${fh}"/>`
    );
  },
  text: (k) => koordinatenText(k).svg,
  textGrenzen: (k) => koordinatenText(k).box,
  anker: (k) => [
    [0, 0],
    [zahl(k, 'laengeX'), 0],
    [0, -zahl(k, 'laengeY')],
  ],
  grenzen: (k) => {
    const lx = zahl(k, 'laengeX');
    const ly = zahl(k, 'laengeY');
    const neg = ja(k, 'negativ');
    return { x1: neg ? -lx * 0.4 - 1 : -4, y1: -ly - 1, x2: lx + 1, y2: neg ? ly * 0.4 + 1 : 4 };
  },
};

function hinweisText(k: Kontext) {
  const [a, b] = zwei(k);
  const o: TextOptionen = { anker: b[0] >= a[0] ? 'start' : 'end', mittig: true };
  const p = add(b, [b[0] >= a[0] ? 4 : -4, 0]);
  const t = txt(k, 'text');
  return { svg: textSvg(p, t, o), box: t.trim() ? textBox(p, t, o) : null };
}

const hinweislinie: SymbolDef = {
  typ: 'hinweislinie',
  label: 'Hinweislinie',
  gruppe: 'beschriftung',
  punkte: 2,
  start: [
    [0, 0],
    [50, -30],
  ],
  felder: [
    { art: 'text', name: 'text', label: 'Text', standard: 'Text' },
    {
      art: 'auswahl',
      name: 'ende',
      label: 'Ende am Objekt',
      optionen: [
        ['punkt', 'Punkt'],
        ['pfeil', 'Pfeil'],
        ['keine', 'nichts'],
      ],
      standard: 'punkt',
    },
  ],
  zeichnen: (k) => {
    const [a, b] = zwei(k);
    const ende = txt(k, 'ende');
    return (
      linie(a, b, strichAttr(MASS, 1)) +
      (ende === 'punkt' ? `<circle cx="${n(a[0])}" cy="${n(a[1])}" r="2.5" fill="${MASS}"/>` : '') +
      (ende === 'pfeil' ? spitze(b, a, MASS, 9) : '')
    );
  },
  text: (k) => hinweisText(k).svg,
  textGrenzen: (k) => hinweisText(k).box,
  anker: (k) => zwei(k),
  grenzen: (k) => boxAus(zwei(k), 3),
};

export const MECHANIK: SymbolDef[] = [
  balken,
  stab,
  seil,
  rolle,
  rechteckSymbol('klotz', 'Klotz', 60, 40, 'grau'),
  rechteckSymbol('rechteck', 'Rechteck', 100, 60, 'keine'),
  kreis,
  polygon,
  kartoffel,
  festlager,
  loslager,
  einspannung,
  gelenk,
  bodenSymbol('boden', 'Boden', [
    [-80, 0],
    [80, 0],
  ]),
  bodenSymbol('wand', 'Wand', [
    [0, -60],
    [0, 60],
  ]),
  kraft,
  streckenlast,
  moment,
  mass,
  masshilfslinie,
  winkel,
  punkt,
  linienSymbol('linie', 'Linie', 'voll', 'mittel', 'schwarz', [
    [-60, 0],
    [60, 0],
  ]),
  linienSymbol('mittellinie', 'Mittellinie', 'strichpunkt', 'duenn', 'grau', [
    [-80, 0],
    [80, 0],
  ]),
  linienSymbol('wirklinie', 'Wirklinie', 'strichliert', 'duenn', 'grau', [
    [-80, 0],
    [80, 0],
  ]),
  linienzug,
  text,
  hinweislinie,
  koordinatensystem,
];
