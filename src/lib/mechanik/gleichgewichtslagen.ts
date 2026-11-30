/**
 * Gleichgewichtslagen: Körper mit Drehpunkt D und Kugel auf gekrümmter Fläche.
 *
 * Vorzeichen s des Schwerpunktabstands:
 *   s > 0  Schwerpunkt unter dem Drehpunkt  → stabil
 *   s < 0  Schwerpunkt über dem Drehpunkt   → labil
 *   s = 0  Schwerpunkt im Drehpunkt         → indifferent
 */

export type Lage = 'stabil' | 'labil' | 'indifferent';

export const G = 9.81;

/** Vorzeichenbehafteter Abstand S–D für eine Gleichgewichtslage. */
export function schwerpunktAbstand(lage: Lage, e: number): number {
  return lage === 'stabil' ? e : lage === 'labil' ? -e : 0;
}

/** Hub des Schwerpunkts bei Auslenkung φ (rad): Δh = s·(1 − cos φ) */
export function schwerpunktHub(s: number, phi: number): number {
  return s * (1 - Math.cos(phi));
}

/** waagrechter Hebelarm der Gewichtskraft um D: l = s·sin φ */
export function hebelarm(s: number, phi: number): number {
  return s * Math.sin(phi);
}

export interface Pendel {
  phi: number;
  omega: number;
}

/**
 * Ein Zeitschritt des gedämpften physikalischen Pendels (vereinfachtes
 * Trägheitsmoment je kg: 0,09 m² + s²).
 */
export function pendelSchritt(p: Pendel, s: number, dt: number, daempfung = 0.6): Pendel {
  const I = 0.09 + s * s;
  let { phi, omega } = p;
  const n = 4;
  for (let i = 0; i < n; i++) {
    const d = dt / n;
    omega += (-(G * s * Math.sin(phi)) / I - daempfung * omega) * d;
    phi += omega * d;
  }
  return { phi, omega };
}

// ---------------------------------------------------------------- Kugel auf Fläche

export const KUGEL_RADIUS = 0.1;

/** Form der Unterlage: Mulde (stabil), Kuppe (labil), Ebene (indifferent). */
export function bahn(lage: Lage, x: number): number {
  return lage === 'stabil' ? 0.5 * x * x : lage === 'labil' ? 0.72 - 0.5 * x * x : 0.36;
}

export function bahnSteigung(lage: Lage, x: number): number {
  return lage === 'stabil' ? x : lage === 'labil' ? -x : 0;
}

/** Mittelpunkt (= Schwerpunkt) der Kugel, die bei x die Bahn berührt. */
export function kugelMittelpunkt(lage: Lage, x: number, r = KUGEL_RADIUS): { x: number; y: number } {
  const m = bahnSteigung(lage, x);
  const q = Math.sqrt(1 + m * m);
  return { x: x - (r * m) / q, y: bahn(lage, x) + r / q };
}

export interface Kugel {
  x: number;
  v: number;
}

export function kugelSchritt(k: Kugel, lage: Lage, dt: number, grenze = 1.2, daempfung = 0.9): Kugel {
  let { x, v } = k;
  const n = 4;
  for (let i = 0; i < n; i++) {
    const d = dt / n;
    const m = bahnSteigung(lage, x);
    v += ((-G * m) / (1 + m * m) - daempfung * v) * d;
    x += v * d;
    if (Math.abs(x) > grenze) {
      x = Math.sign(x) * grenze;
      v = 0;
    }
  }
  return { x, v };
}
