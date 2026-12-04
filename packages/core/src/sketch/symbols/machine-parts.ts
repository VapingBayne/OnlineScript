/**
 * Symbole für einfache Bauteile (Maschinenelemente): Welle/Achse, Bolzen, Niet, Schraube mit
 * Mutter, Scheibe, Platte – in Ansicht oder im Schnitt mit Schraffur. Vereinfachte Darstellung
 * für Erklärbilder und Aufgaben, keine normgerechte Zeichnung.
 *
 * Alle Teile haben einen Bezugspunkt in der Mitte und lassen sich drehen; Maße in px.
 */
import { boxAus, type Box, type P } from '../geometry';
import { FUELL_OPTIONEN, fuellung, linie, n, pts } from '../svg-parts';
import type { Feld, Kontext, SymbolDef } from '../types';

const SCHWARZ = '#111';
const KANTE = `stroke="${SCHWARZ}" stroke-width="1.6" stroke-linejoin="round"`;
const DUENN = `stroke="${SCHWARZ}" stroke-width="0.8" fill="none"`;
const VERDECKT = `stroke="${SCHWARZ}" stroke-width="0.9" stroke-dasharray="4 2" fill="none"`;
const MITTE = `stroke="#555" stroke-width="0.9" stroke-dasharray="14 3 2 3" fill="none"`;

const zahl = (k: Kontext, name: string): number => Number(k.props[name]);
const txt = (k: Kontext, name: string): string => String(k.props[name] ?? '');
const ja = (k: Kontext, name: string): boolean => k.props[name] === true;

const fFuellung = (standard = 'weiss'): Feld => ({ art: 'auswahl', name: 'fuellung', label: 'Darstellung / Füllung', optionen: FUELL_OPTIONEN, standard });
const fMitte: Feld = { art: 'schalter', name: 'mittellinie', label: 'Mittellinie', standard: true };
const fFasen: Feld = { art: 'schalter', name: 'fasen', label: 'Fasen an den Enden', standard: true };
const mass = (name: string, label: string, standard: number, min = 2, max = 1000): Feld => ({
  art: 'zahl',
  name,
  label,
  min,
  max,
  schritt: 1,
  standard,
  einheit: 'px',
});

const geschnitten = (k: Kontext) => txt(k, 'fuellung').startsWith('schraffiert');
const flaeche = (k: Kontext) => `fill="${fuellung(k.props.fuellung)}" ${KANTE}`;
const poly = (punkte: P[], attr: string) => `<polygon points="${pts(punkte)}" ${attr}/>`;
const waagrechteMitte = (x1: number, x2: number) => (x1 < x2 ? linie([x1 - 6, 0], [x2 + 6, 0], MITTE) : '');
const senkrechteMitte = (y1: number, y2: number) => linie([0, y1 - 6], [0, y2 + 6], MITTE);
/** aufeinanderfolgende gleiche Punkte entfernen (z. B. ohne Fasen) */
const ohneDoppelte = (liste: P[]): P[] =>
  liste.filter((p, i) => {
    const q = liste[(i + liste.length - 1) % liste.length]!;
    return liste.length < 2 || p[0] !== q[0] || p[1] !== q[1];
  });
const kantenAus = (ecken: P[]): [P, P][] => ecken.map((p, i) => [p, ecken[(i + 1) % ecken.length]!]);

/* ---------------------------------------------------------------- Welle / Achse */

function welleGeo(k: Kontext) {
  const r1 = zahl(k, 'd1') / 2;
  const l2 = zahl(k, 'l2');
  const absatz = l2 > 0;
  const r2 = absatz ? zahl(k, 'd2') / 2 : r1;
  const L = zahl(k, 'l1') + (absatz ? l2 : 0);
  const x0 = -L / 2;
  const x1 = x0 + zahl(k, 'l1');
  const xe = L / 2;
  const fase = (r: number) => (ja(k, 'fasen') ? Math.min(3, r * 0.15) : 0);
  const c1 = fase(r1);
  const c2 = fase(r2);
  const oben: P[] = [[x0, -r1 + c1], [x0 + c1, -r1], ...(absatz ? ([[x1, -r1], [x1, -r2]] as P[]) : []), [xe - c2, -r2], [xe, -r2 + c2]];
  const umriss = ohneDoppelte([...oben, ...oben.map(([x, y]): P => [x, -y]).reverse()]);
  return { r1, r2, absatz, x0, x1, xe, c1, c2, umriss };
}

const welle: SymbolDef = {
  typ: 'welle',
  label: 'Welle / Achse',
  kurz: 'Welle',
  gruppe: 'bt-teile',
  punkte: 1,
  start: [[0, 0]],
  felder: [
    mass('l1', 'Länge Abschnitt 1', 140),
    mass('d1', 'Durchmesser Abschnitt 1', 40),
    mass('l2', 'Länge Abschnitt 2 (0 = ohne Absatz)', 90, 0),
    mass('d2', 'Durchmesser Abschnitt 2', 28),
    fFasen,
    fFuellung(),
    fMitte,
  ],
  zeichnen: (k) => {
    const g = welleGeo(k);
    let s = poly(g.umriss, flaeche(k));
    if (!geschnitten(k)) {
      if (g.absatz) s += linie([g.x1, -Math.min(g.r1, g.r2)], [g.x1, Math.min(g.r1, g.r2)], KANTE);
      if (g.c1) s += linie([g.x0 + g.c1, -g.r1], [g.x0 + g.c1, g.r1], DUENN);
      if (g.c2) s += linie([g.xe - g.c2, -g.r2], [g.xe - g.c2, g.r2], DUENN);
    }
    return s + (ja(k, 'mittellinie') ? waagrechteMitte(g.x0, g.xe) : '');
  },
  anker: (k) => {
    const g = welleGeo(k);
    return [
      [0, 0],
      [g.x0, 0],
      [g.xe, 0],
      [g.x0, -g.r1],
      [g.x0, g.r1],
      [g.x1, -g.r1],
      [g.x1, g.r1],
      [g.x1, -g.r2],
      [g.x1, g.r2],
      [g.xe, -g.r2],
      [g.xe, g.r2],
    ];
  },
  kanten: (k) => kantenAus(welleGeo(k).umriss),
  grenzen: (k) => {
    const g = welleGeo(k);
    const r = Math.max(g.r1, g.r2);
    return { x1: g.x0 - 7, y1: -r - 1, x2: g.xe + 7, y2: r + 1 };
  },
};

/* ---------------------------------------------------------------- Bolzen */

function bolzenGeo(k: Kontext) {
  const d = zahl(k, 'd');
  const r = d / 2;
  const L = zahl(k, 'laenge');
  const x0 = -L / 2;
  const xe = L / 2;
  const kopf = ja(k, 'kopf');
  const rk = kopf ? 0.8 * d : r;
  const hk = kopf ? 0.35 * d : 0;
  const c = ja(k, 'fasen') ? Math.min(2.5, r * 0.15) : 0;
  const schaft: P[] = ohneDoppelte(kopf
    ? [[x0, -r], [xe - c, -r], [xe, -r + c], [xe, r - c], [xe - c, r], [x0, r]]
    : [[x0, -r + c], [x0 + c, -r], [xe - c, -r], [xe, -r + c], [xe, r - c], [xe - c, r], [x0 + c, r], [x0, r - c]]);
  const kc = Math.min(2.5, hk * 0.3);
  const kopfUmriss: P[] = [[x0 - hk, -rk + kc], [x0 - hk + kc, -rk], [x0, -rk], [x0, rk], [x0 - hk + kc, rk], [x0 - hk, rk - kc]];
  return { d, r, x0, xe, kopf, rk, hk, c, schaft, kopfUmriss };
}

const bolzen: SymbolDef = {
  typ: 'bolzen',
  label: 'Bolzen',
  gruppe: 'bt-teile',
  punkte: 1,
  start: [[0, 0]],
  felder: [
    mass('laenge', 'Schaftlänge', 110),
    mass('d', 'Durchmesser', 24),
    { art: 'schalter', name: 'kopf', label: 'mit Kopf', standard: true },
    { art: 'schalter', name: 'splintloch', label: 'Splintloch', standard: false },
    fFasen,
    fFuellung(),
    fMitte,
  ],
  zeichnen: (k) => {
    const g = bolzenGeo(k);
    let s = poly(g.schaft, flaeche(k));
    if (g.kopf) s += poly(g.kopfUmriss, flaeche(k));
    if (!geschnitten(k) && g.c) s += linie([g.xe - g.c, -g.r], [g.xe - g.c, g.r], DUENN);
    if (!geschnitten(k) && g.c && !g.kopf) s += linie([g.x0 + g.c, -g.r], [g.x0 + g.c, g.r], DUENN);
    if (ja(k, 'splintloch')) s += `<circle cx="${n(g.xe - 0.6 * g.d)}" cy="0" r="${n(g.d * 0.14)}" fill="#fff" ${KANTE}/>`;
    return s + (ja(k, 'mittellinie') ? waagrechteMitte(g.x0 - g.hk, g.xe) : '');
  },
  anker: (k) => {
    const g = bolzenGeo(k);
    return [
      [0, 0],
      [g.x0, 0],
      [g.xe, 0],
      [g.x0, -g.r],
      [g.x0, g.r],
      [g.xe, -g.r],
      [g.xe, g.r],
      [g.x0, -g.rk],
      [g.x0, g.rk],
      [g.x0 - g.hk, 0],
    ];
  },
  kanten: (k) => {
    const g = bolzenGeo(k);
    return [...kantenAus(g.schaft), ...(g.kopf ? kantenAus(g.kopfUmriss) : [])];
  },
  grenzen: (k) => {
    const g = bolzenGeo(k);
    return { x1: g.x0 - g.hk - 7, y1: -g.rk - 1, x2: g.xe + 7, y2: g.rk + 1 };
  },
};

/* ---------------------------------------------------------------- Niet */

const KOPF_OPTIONEN = [
  ['halbrund', 'Halbrundkopf'],
  ['senk', 'Senkkopf'],
] as const;

function nietGeo(k: Kontext) {
  const d = zahl(k, 'd');
  const r = d / 2;
  const L = zahl(k, 'klemmlaenge');
  const y0 = -L / 2;
  const y1 = L / 2;
  const schliess = txt(k, 'schliesskopf');
  const yEnde = schliess === 'ohne' ? y1 + 1.5 * d : y1;
  return { d, r, y0, y1, yEnde, setz: txt(k, 'setzkopf'), schliess, dk: 1.6 * d, hk: 0.6 * d, ds: 1.8 * d, ts: 0.4 * d };
}

/** Kopf an der Stelle y; `richtung` −1 = nach oben (Setzkopf), +1 = nach unten (Schließkopf) */
function nietKopf(form: string, y: number, richtung: -1 | 1, g: ReturnType<typeof nietGeo>, attr: string): string {
  if (form === 'halbrund') {
    const a = g.dk / 2;
    return `<path d="M ${n(-a)} ${n(y)} A ${n(a)} ${n(g.hk)} 0 0 ${richtung < 0 ? 1 : 0} ${n(a)} ${n(y)} Z" ${attr}/>`;
  }
  if (form === 'senk') {
    const a = g.ds / 2;
    // versenkt: liegt innerhalb der Klemmlänge (Oberkante bündig mit dem Blech)
    return poly([[-a, y], [a, y], [g.r, y - richtung * g.ts], [-g.r, y - richtung * g.ts]], attr);
  }
  return '';
}

const niet: SymbolDef = {
  typ: 'niet',
  label: 'Niet',
  gruppe: 'bt-verbindung',
  punkte: 1,
  start: [[0, 0]],
  felder: [
    mass('d', 'Schaftdurchmesser', 16),
    mass('klemmlaenge', 'Klemmlänge Σt', 40),
    { art: 'auswahl', name: 'setzkopf', label: 'Setzkopf (oben)', optionen: KOPF_OPTIONEN, standard: 'halbrund' },
    {
      art: 'auswahl',
      name: 'schliesskopf',
      label: 'Schließkopf (unten)',
      optionen: [...KOPF_OPTIONEN, ['ohne', 'noch nicht geschlagen (Überstand)']],
      standard: 'halbrund',
    },
    fFuellung(),
    fMitte,
  ],
  zeichnen: (k) => {
    const g = nietGeo(k);
    const attr = flaeche(k);
    return (
      `<rect x="${n(-g.r)}" y="${n(g.y0)}" width="${n(g.d)}" height="${n(g.yEnde - g.y0)}" ${attr}/>` +
      nietKopf(g.setz, g.y0, -1, g, attr) +
      nietKopf(g.schliess, g.y1, 1, g, attr) +
      (ja(k, 'mittellinie') ? senkrechteMitte(g.y0 - (g.setz === 'halbrund' ? g.hk : 0), g.yEnde + (g.schliess === 'halbrund' ? g.hk : 0)) : '')
    );
  },
  anker: (k) => {
    const g = nietGeo(k);
    const a = (g.setz === 'senk' ? g.ds : g.dk) / 2;
    const b = (g.schliess === 'senk' ? g.ds : g.dk) / 2;
    return [
      [0, 0],
      [0, g.y0],
      [0, g.y1],
      [-g.r, g.y0],
      [g.r, g.y0],
      [-g.r, g.y1],
      [g.r, g.y1],
      [-a, g.y0],
      [a, g.y0],
      [-b, g.y1],
      [b, g.y1],
    ];
  },
  grenzen: (k) => {
    const g = nietGeo(k);
    const oben = g.y0 - (g.setz === 'halbrund' ? g.hk : 0);
    const unten = g.schliess === 'halbrund' ? g.y1 + g.hk : g.yEnde;
    return { x1: -g.ds / 2 - 1, y1: oben - 7, x2: g.ds / 2 + 1, y2: unten + 7 };
  },
};

/* ---------------------------------------------------------------- Schraube mit Mutter */

function schraubeGeo(k: Kontext) {
  const d = zahl(k, 'd');
  const r = d / 2;
  const L = zahl(k, 'klemmlaenge');
  const y0 = -L / 2;
  const y1 = L / 2;
  const scheiben = ja(k, 'scheiben');
  const mutter = ja(k, 'mutter');
  const e = 1.8 * d;
  const hk = 0.7 * d;
  const m = 0.8 * d;
  const hs = Math.max(2, 0.2 * d);
  const ws = 2 * d;
  const kopfUnten = scheiben ? y0 - hs : y0;
  const mutterOben = scheiben ? y1 + hs : y1;
  const yEnde = mutter ? mutterOben + m + 0.3 * d : y1 + 1.2 * d;
  return { d, r, y0, y1, scheiben, mutter, e, hk, m, hs, ws, kopfUnten, mutterOben, yEnde };
}

/** Sechskant in Ansicht über Eck: Rechteck mit zwei Kanten */
function sechskant(y: number, h: number, e: number): string {
  return (
    `<rect x="${n(-e / 2)}" y="${n(y)}" width="${n(e)}" height="${n(h)}" fill="#fff" ${KANTE}/>` +
    linie([-e / 4, y], [-e / 4, y + h], KANTE) +
    linie([e / 4, y], [e / 4, y + h], KANTE)
  );
}

const schraube: SymbolDef = {
  typ: 'schraube',
  label: 'Schraube mit Mutter',
  kurz: 'Schraube',
  gruppe: 'bt-verbindung',
  punkte: 1,
  start: [[0, 0]],
  felder: [
    mass('d', 'Gewindedurchmesser', 20),
    mass('klemmlaenge', 'Klemmlänge', 50),
    { art: 'schalter', name: 'mutter', label: 'Mutter', standard: true },
    { art: 'schalter', name: 'scheiben', label: 'Unterlegscheiben', standard: false },
    { art: 'schalter', name: 'gewinde', label: 'Gewinde andeuten (dünne Linien)', standard: true },
    fMitte,
  ],
  zeichnen: (k) => {
    const g = schraubeGeo(k);
    const c = Math.min(2.5, g.d * 0.1);
    let s = poly(
      [[-g.r, g.kopfUnten], [g.r, g.kopfUnten], [g.r, g.yEnde - c], [g.r - c, g.yEnde], [-g.r + c, g.yEnde], [-g.r, g.yEnde - c]],
      `fill="#fff" ${KANTE}`,
    );
    if (ja(k, 'gewinde')) {
      const start = Math.max(g.kopfUnten + 2, (g.mutter ? g.y1 : g.y1 + 0.2 * g.d) - 0.6 * g.d);
      const ri = g.r * 0.82;
      s += linie([-ri, start], [-ri, g.yEnde], DUENN) + linie([ri, start], [ri, g.yEnde], DUENN) + linie([-g.r, start], [g.r, start], KANTE);
    }
    s += sechskant(g.kopfUnten - g.hk, g.hk, g.e);
    if (g.scheiben) {
      s += `<rect x="${n(-g.ws / 2)}" y="${n(g.y0 - g.hs)}" width="${n(g.ws)}" height="${n(g.hs)}" fill="#fff" ${KANTE}/>`;
      if (g.mutter) s += `<rect x="${n(-g.ws / 2)}" y="${n(g.y1)}" width="${n(g.ws)}" height="${n(g.hs)}" fill="#fff" ${KANTE}/>`;
    }
    if (g.mutter) s += sechskant(g.mutterOben, g.m, g.e);
    return s + (ja(k, 'mittellinie') ? senkrechteMitte(g.kopfUnten - g.hk, g.yEnde) : '');
  },
  anker: (k) => {
    const g = schraubeGeo(k);
    return [
      [0, 0],
      [-g.r, g.y0],
      [g.r, g.y0],
      [-g.r, g.y1],
      [g.r, g.y1],
      [0, g.y0],
      [0, g.y1],
      [-g.e / 2, g.kopfUnten],
      [g.e / 2, g.kopfUnten],
      [0, g.yEnde],
    ];
  },
  grenzen: (k) => {
    const g = schraubeGeo(k);
    const b = Math.max(g.e, g.scheiben ? g.ws : 0) / 2;
    return { x1: -b - 1, y1: g.kopfUnten - g.hk - 7, x2: b + 1, y2: g.yEnde + 7 };
  },
};

/* ---------------------------------------------------------------- Scheibe */

function scheibeGeo(k: Kontext) {
  return { ri: zahl(k, 'innen') / 2, ra: zahl(k, 'aussen') / 2, t: zahl(k, 'dicke'), oben: txt(k, 'ansicht') === 'oben' };
}

const scheibe: SymbolDef = {
  typ: 'scheibe',
  label: 'Scheibe',
  gruppe: 'bt-verbindung',
  punkte: 1,
  start: [[0, 0]],
  felder: [
    mass('innen', 'Innendurchmesser', 22),
    mass('aussen', 'Außendurchmesser', 44),
    mass('dicke', 'Dicke', 4, 1, 100),
    {
      art: 'auswahl',
      name: 'ansicht',
      label: 'Blickrichtung',
      optionen: [
        ['seite', 'von der Seite'],
        ['oben', 'von oben (Draufsicht)'],
      ],
      standard: 'seite',
    },
    fFuellung('schraffiert'),
    fMitte,
  ],
  zeichnen: (k) => {
    const { ri, ra, t, oben } = scheibeGeo(k);
    if (oben) {
      return (
        `<circle cx="0" cy="0" r="${n(ra)}" ${flaeche(k)}/>` +
        `<circle cx="0" cy="0" r="${n(ri)}" fill="#fff" ${KANTE}/>` +
        (ja(k, 'mittellinie') ? waagrechteMitte(-ra, ra) + senkrechteMitte(-ra, ra) : '')
      );
    }
    const y = -t / 2;
    const s = geschnitten(k)
      ? `<rect x="${n(-ra)}" y="${n(y)}" width="${n(ra - ri)}" height="${n(t)}" ${flaeche(k)}/>` +
        `<rect x="${n(ri)}" y="${n(y)}" width="${n(ra - ri)}" height="${n(t)}" ${flaeche(k)}/>`
      : `<rect x="${n(-ra)}" y="${n(y)}" width="${n(2 * ra)}" height="${n(t)}" ${flaeche(k)}/>` +
        linie([-ri, y], [-ri, -y], VERDECKT) +
        linie([ri, y], [ri, -y], VERDECKT);
    return s + (ja(k, 'mittellinie') ? senkrechteMitte(y - 4, -y + 4) : '');
  },
  anker: (k) => {
    const { ri, ra, t, oben } = scheibeGeo(k);
    if (oben) return [[0, 0], [ra, 0], [-ra, 0], [0, ra], [0, -ra]];
    return [
      [0, 0],
      [0, -t / 2],
      [0, t / 2],
      [-ra, -t / 2],
      [ra, -t / 2],
      [-ra, t / 2],
      [ra, t / 2],
      [-ri, -t / 2],
      [ri, -t / 2],
      [-ri, t / 2],
      [ri, t / 2],
    ];
  },
  grenzen: (k) => {
    const { ra, t, oben } = scheibeGeo(k);
    return oben ? boxAus([[0, 0]], ra + 7) : { x1: -ra - 1, y1: -t / 2 - 11, x2: ra + 1, y2: t / 2 + 11 };
  },
};

/* ---------------------------------------------------------------- Platte / Blech */

function platteGeo(k: Kontext) {
  const b = zahl(k, 'breite') / 2;
  const t = zahl(k, 'dicke') / 2;
  const rb = Math.min(zahl(k, 'bohrung') / 2, b - 1);
  return { b, t, rb };
}

const platte: SymbolDef = {
  typ: 'platte',
  label: 'Platte / Blech',
  kurz: 'Platte',
  gruppe: 'bt-teile',
  punkte: 1,
  start: [[0, 0]],
  felder: [
    mass('breite', 'Breite', 160),
    mass('dicke', 'Dicke', 12, 1),
    mass('bohrung', 'Bohrung in der Mitte (0 = keine)', 0, 0),
    fFuellung('schraffiert'),
    { art: 'schalter', name: 'mittellinie', label: 'Mittellinie der Bohrung', standard: true },
  ],
  zeichnen: (k) => {
    const { b, t, rb } = platteGeo(k);
    if (rb <= 0) return `<rect x="${n(-b)}" y="${n(-t)}" width="${n(2 * b)}" height="${n(2 * t)}" ${flaeche(k)}/>`;
    const s = geschnitten(k)
      ? `<rect x="${n(-b)}" y="${n(-t)}" width="${n(b - rb)}" height="${n(2 * t)}" ${flaeche(k)}/>` +
        `<rect x="${n(rb)}" y="${n(-t)}" width="${n(b - rb)}" height="${n(2 * t)}" ${flaeche(k)}/>`
      : `<rect x="${n(-b)}" y="${n(-t)}" width="${n(2 * b)}" height="${n(2 * t)}" ${flaeche(k)}/>` +
        linie([-rb, -t], [-rb, t], VERDECKT) +
        linie([rb, -t], [rb, t], VERDECKT);
    return s + (ja(k, 'mittellinie') ? senkrechteMitte(-t - 4, t + 4) : '');
  },
  anker: (k) => {
    const { b, t, rb } = platteGeo(k);
    const p: P[] = [
      [0, 0],
      [-b, -t],
      [b, -t],
      [b, t],
      [-b, t],
      [0, -t],
      [0, t],
      [-b, 0],
      [b, 0],
    ];
    if (rb > 0) p.push([-rb, -t], [rb, -t], [-rb, t], [rb, t]);
    return p;
  },
  kanten: (k) => {
    const { b, t } = platteGeo(k);
    return kantenAus([
      [-b, -t],
      [b, -t],
      [b, t],
      [-b, t],
    ]);
  },
  grenzen: (k): Box => {
    const { b, t, rb } = platteGeo(k);
    const extra = rb > 0 && ja(k, 'mittellinie') ? 11 : 1;
    return { x1: -b - 1, y1: -t - extra, x2: b + 1, y2: t + extra };
  },
};

/* ---------------------------------------------------------------- Kugellager (Rillenkugellager im Schnitt) */

function lagerGeo(k: Kontext) {
  const b = zahl(k, 'breite') / 2;
  const ri = zahl(k, 'd') / 2;
  // Außendurchmesser mindestens etwas größer als die Bohrung
  const ra = Math.max(zahl(k, 'D') / 2, ri + 6);
  const h = ra - ri;
  const rm = (ri + ra) / 2;
  const rk = Math.min(0.3 * h, b * 0.8);
  const hr = 0.35 * h;
  const seiten: (1 | -1)[] = ja(k, 'beideSeiten') ? [-1, 1] : [-1];
  return { b, ri, ra, h, rm, rk, hr, seiten };
}

const kugellager: SymbolDef = {
  typ: 'kugellager',
  label: 'Kugellager (Rillenkugellager im Schnitt)',
  kurz: 'Kugellager',
  gruppe: 'bt-teile',
  punkte: 1,
  start: [[0, 0]],
  felder: [
    mass('d', 'Bohrung d (Innendurchmesser)', 40),
    mass('D', 'Außendurchmesser D', 80),
    mass('breite', 'Breite B', 22),
    {
      art: 'auswahl',
      name: 'darstellung',
      label: 'Darstellung',
      optionen: [
        ['ausfuehrlich', 'ausführlich (Ringe und Kugel)'],
        ['vereinfacht', 'vereinfacht (Rechteck mit Kreuz)'],
      ],
      standard: 'ausfuehrlich',
    },
    {
      art: 'auswahl',
      name: 'fuellung',
      label: 'Füllung der Ringe',
      optionen: [
        ['schraffiert', 'schraffiert (Schnitt)'],
        ['grau', 'grau'],
        ['weiss', 'weiß'],
      ],
      standard: 'schraffiert',
    },
    { art: 'schalter', name: 'tauschen', label: 'Schraffurrichtung der Ringe tauschen', standard: false },
    { art: 'schalter', name: 'beideSeiten', label: 'beide Seiten (aus = nur obere Hälfte)', standard: true },
    fMitte,
  ],
  zeichnen: (k) => {
    const g = lagerGeo(k);
    const schnitt = txt(k, 'fuellung') === 'schraffiert';
    const tausch = ja(k, 'tauschen');
    const fAussen = schnitt ? fuellung(tausch ? 'schraffiert2' : 'schraffiert') : fuellung(k.props.fuellung);
    const fInnen = schnitt ? fuellung(tausch ? 'schraffiert' : 'schraffiert2') : fuellung(k.props.fuellung);
    const rect = (y1: number, y2: number, fill: string) =>
      `<rect x="${n(-g.b)}" y="${n(Math.min(y1, y2))}" width="${n(2 * g.b)}" height="${n(Math.abs(y2 - y1))}" rx="1.5" fill="${fill}" ${KANTE}/>`;
    let s = '';
    for (const v of g.seiten) {
      if (txt(k, 'darstellung') === 'vereinfacht') {
        // vereinfachte Darstellung: Umriss mit frei stehendem, aufrechtem Kreuz
        const a = Math.min(g.b, g.h / 2) * 0.6;
        const ym = v * g.rm;
        s += `<rect x="${n(-g.b)}" y="${n(Math.min(v * g.ri, v * g.ra))}" width="${n(2 * g.b)}" height="${n(g.h)}" fill="#fff" ${KANTE}/>`;
        s += linie([-a, ym], [a, ym], KANTE) + linie([0, ym - a], [0, ym + a], KANTE);
        continue;
      }
      s += rect(v * g.ra, v * (g.ra - g.hr), fAussen);
      s += rect(v * g.ri, v * (g.ri + g.hr), fInnen);
      // Wälzkörper werden nicht geschnitten – die weiße Kugel deckt die Laufrillen ab
      s += `<circle cx="0" cy="${n(v * g.rm)}" r="${n(g.rk)}" fill="#fff" ${KANTE}/>`;
    }
    return s + (ja(k, 'mittellinie') ? waagrechteMitte(-g.b, g.b) : '');
  },
  anker: (k) => {
    const g = lagerGeo(k);
    const p: P[] = [[0, 0], [-g.b, 0], [g.b, 0]];
    for (const v of g.seiten) {
      p.push([-g.b, v * g.ri], [g.b, v * g.ri], [-g.b, v * g.ra], [g.b, v * g.ra], [0, v * g.ri], [0, v * g.ra], [0, v * g.rm]);
    }
    return p;
  },
  kanten: (k) => {
    const g = lagerGeo(k);
    return g.seiten.flatMap((v) =>
      kantenAus([
        [-g.b, v * g.ri],
        [g.b, v * g.ri],
        [g.b, v * g.ra],
        [-g.b, v * g.ra],
      ]),
    );
  },
  grenzen: (k) => {
    const g = lagerGeo(k);
    const unten = g.seiten.length === 2 ? g.ra : 0;
    return { x1: -g.b - 7, y1: -g.ra - 1, x2: g.b + 7, y2: unten + 1 };
  },
};

export const BAUTEILE: SymbolDef[] = [welle, bolzen, platte, kugellager, niet, schraube, scheibe];
