/**
 * Geometrie für den Zeichen-Editor: Vektoren, Drehen, Einrasten (Raster, Punkte, Kanten, Winkel).
 * Alle Koordinaten in SVG-Einheiten, y nach unten (wie am Bildschirm).
 */

export type P = [number, number];
export interface Box {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: P, k: number): P => [a[0] * k, a[1] * k];
export const laenge = (a: P): number => Math.hypot(a[0], a[1]);
export const abstand = (a: P, b: P): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const mitte = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
export const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Einheitsvektor (Nullvektor → [1, 0]) */
export function einheit(a: P): P {
  const l = laenge(a);
  return l < 1e-9 ? [1, 0] : [a[0] / l, a[1] / l];
}

/** Normale „rechts“ der Richtung am Bildschirm (für [1, 0] ist das [0, 1], also nach unten) */
export const normale = (u: P): P => [-u[1], u[0]];

/** dreht p um den Punkt `um` (Grad, positiv = im Uhrzeigersinn am Bildschirm) */
export function drehen(p: P, um: P, grad: number): P {
  const w = (grad * Math.PI) / 180;
  const c = Math.cos(w);
  const s = Math.sin(w);
  const d = sub(p, um);
  return [um[0] + d[0] * c - d[1] * s, um[1] + d[0] * s + d[1] * c];
}

/** auf zwei Nachkommastellen runden (kurze Zahlen im JSON und SVG) */
export const rund = (x: number): number => Math.round(x * 100) / 100;
export const rundP = (p: P): P => [rund(p[0]), rund(p[1])];

export function rasten(p: P, raster: number): P {
  return [Math.round(p[0] / raster) * raster, Math.round(p[1] / raster) * raster];
}

/** nächster Punkt auf der Strecke a–b */
export function aufStrecke(p: P, a: P, b: P): P {
  const ab = sub(b, a);
  const l2 = ab[0] * ab[0] + ab[1] * ab[1];
  if (l2 < 1e-9) return a;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / l2));
  return lerp(a, b, t);
}

export interface Ziele {
  punkte: P[];
  kanten: [P, P][];
}

/**
 * Sucht das nächste Einrast-Ziel für p: zuerst Punkte (Anschlüsse), dann Kanten.
 * Gibt den eingerasteten Punkt zurück oder null, wenn nichts innerhalb der Toleranz liegt.
 */
export function einrasten(p: P, ziele: Ziele, toleranz: number): P | null {
  let best: P | null = null;
  let bestD = toleranz;
  for (const z of ziele.punkte) {
    const d = abstand(p, z);
    if (d <= bestD) {
      bestD = d;
      best = z;
    }
  }
  if (best) return best;
  bestD = toleranz * 0.75;
  for (const [a, b] of ziele.kanten) {
    const q = aufStrecke(p, a, b);
    const d = abstand(p, q);
    if (d <= bestD) {
      bestD = d;
      best = q;
    }
  }
  return best;
}

/**
 * Rastet den Endpunkt p einer Strecke vom festen Punkt `fest` aus auf Winkelschritte ein;
 * die Länge wird auf das Raster gerundet.
 */
export function winkelRasten(fest: P, p: P, schrittGrad: number, raster: number): P {
  const d = sub(p, fest);
  const l = laenge(d);
  if (l < 1e-9) return fest;
  const schritt = (schrittGrad * Math.PI) / 180;
  const w = Math.round(Math.atan2(d[1], d[0]) / schritt) * schritt;
  const lr = Math.max(raster, Math.round(l / raster) * raster);
  return rundP([fest[0] + lr * Math.cos(w), fest[1] + lr * Math.sin(w)]);
}

export function boxAus(punkte: readonly P[], rand = 0): Box {
  let x1 = Infinity;
  let y1 = Infinity;
  let x2 = -Infinity;
  let y2 = -Infinity;
  for (const [x, y] of punkte) {
    x1 = Math.min(x1, x);
    y1 = Math.min(y1, y);
    x2 = Math.max(x2, x);
    y2 = Math.max(y2, y);
  }
  return { x1: x1 - rand, y1: y1 - rand, x2: x2 + rand, y2: y2 + rand };
}

export function boxVereinen(boxen: readonly Box[]): Box | null {
  if (boxen.length === 0) return null;
  return {
    x1: Math.min(...boxen.map((b) => b.x1)),
    y1: Math.min(...boxen.map((b) => b.y1)),
    x2: Math.max(...boxen.map((b) => b.x2)),
    y2: Math.max(...boxen.map((b) => b.y2)),
  };
}

export const boxEcken = (b: Box): P[] => [
  [b.x1, b.y1],
  [b.x2, b.y1],
  [b.x2, b.y2],
  [b.x1, b.y2],
];

export const boxUeberlappt = (a: Box, b: Box): boolean => a.x1 <= b.x2 && b.x1 <= a.x2 && a.y1 <= b.y2 && b.y1 <= a.y2;

/** Winkel einer Richtung in Grad, mathematisch positiv (gegen den Uhrzeigersinn, y nach oben) */
export const winkelMathe = (d: P): number => (-Math.atan2(d[1], d[0]) * 180) / Math.PI;
