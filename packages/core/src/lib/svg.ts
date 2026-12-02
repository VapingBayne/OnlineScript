/**
 * Geometrie-Hilfen für SVG-Zeichnungen in Simulationen.
 */

export type Punkt = { x: number; y: number };

/**
 * Berechnet für einen Pfeil von (x1, y1) nach (x2, y2) das Linienende
 * (vor der Spitze) und die drei Eckpunkte der Pfeilspitze.
 * Liefert `null`, wenn der Pfeil kürzer als 0,5 Einheiten ist.
 */
export function pfeilGeometrie(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  kopf = 10,
): { ende: Punkt; spitze: string } | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const laenge = Math.hypot(dx, dy);
  if (laenge < 0.5) return null;
  const k = Math.min(kopf, laenge * 0.6);
  const ux = dx / laenge;
  const uy = dy / laenge;
  const bx = x2 - ux * k;
  const by = y2 - uy * k;
  const b = k * 0.45;
  const spitze = [
    [x2, y2],
    [bx - uy * b, by + ux * b],
    [bx + uy * b, by - ux * b],
  ]
    .map(([x, y]) => `${r(x!)},${r(y!)}`)
    .join(' ');
  return { ende: { x: x2 - ux * k * 0.7, y: y2 - uy * k * 0.7 }, spitze };
}

/** Kreisbogen als SVG-Pfad (Winkel in Grad, mathematisch positiv = gegen den Uhrzeigersinn am Bildschirm). */
export function bogenPfad(cx: number, cy: number, radius: number, vonGrad: number, bisGrad: number): string {
  const a1 = (vonGrad * Math.PI) / 180;
  const a2 = (bisGrad * Math.PI) / 180;
  const p1 = { x: cx + radius * Math.cos(a1), y: cy - radius * Math.sin(a1) };
  const p2 = { x: cx + radius * Math.cos(a2), y: cy - radius * Math.sin(a2) };
  const gross = Math.abs(bisGrad - vonGrad) > 180 ? 1 : 0;
  const richtung = bisGrad > vonGrad ? 0 : 1;
  return `M ${r(p1.x)} ${r(p1.y)} A ${r(radius)} ${r(radius)} 0 ${gross} ${richtung} ${r(p2.x)} ${r(p2.y)}`;
}

/** Punktliste für `<polygon points>` bzw. `<polyline points>`. */
export function punkte(liste: readonly Punkt[]): string {
  return liste.map((p) => `${r(p.x)},${r(p.y)}`).join(' ');
}

function r(x: number): number {
  return Math.round(x * 100) / 100;
}
