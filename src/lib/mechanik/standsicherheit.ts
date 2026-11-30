/**
 * Standsicherheit und Kippen. Kräfte in N, Längen in m.
 */

export interface Standsicherheit {
  /** halbe Standfläche (Abstand Schwerpunkt-Wirklinie → Kippkante) */
  b: number;
  /** Abstand des Durchstoßpunkts der Resultierenden von der Wirklinie von F_G */
  f: number;
  /** Standsicherheit S = M_s / M_k */
  S: number;
  Mk: number;
  Ms: number;
  /** Höhe, ab der der Körper kippt (S = 1) */
  aKrit: number;
  /** Kraft, ab der der Körper kippt (S = 1) */
  FKipp: number;
  kippt: boolean;
}

/**
 * Körper auf rauer, waagrechter Standfläche (kein Rutschen) mit waagrechter
 * Kraft F in der Höhe a. Der Schwerpunkt liegt mittig über der Standfläche B.
 */
export function standsicherheit(FG: number, F: number, a: number, B: number): Standsicherheit {
  const b = B / 2;
  const Mk = F * a;
  const Ms = FG * b;
  const f = (F * a) / FG;
  const S = Mk > 0 ? Ms / Mk : Infinity;
  return {
    b,
    f,
    S,
    Mk,
    Ms,
    aKrit: F > 0 ? Ms / F : Infinity,
    FKipp: a > 0 ? Ms / a : Infinity,
    kippt: S < 1,
  };
}

/** Schwerpunkthöhe eines symmetrischen Trapezes (Grundseite B, Kopf r·B, Höhe H). */
export function trapezSchwerpunkt(H: number, r: number): number {
  return (H / 3) * ((1 + 2 * r) / (1 + r));
}

export interface KippenGleiten {
  b: number;
  FRmax: number;
  /** tatsächliche Reibungskraft */
  FR: number;
  gleitet: boolean;
  /** Abstand der Normalkraft von der Wirklinie von F_G */
  a: number;
  S: number;
  kippt: boolean;
  Mk: number;
  Ms: number;
  FKipp: number;
  hKrit: number;
  /** oberhalb dieser Angriffshöhe kippt der Körper, bevor er gleitet: h > b/µ₀ */
  hGrenze: number;
}

/**
 * Quader (Breite B, Höhe H) auf rauer Unterlage, waagrechte Kraft F in der
 * Höhe h. Untersucht Haften, Gleiten und Kippen.
 *
 * Lage der Normalkraft aus dem Momentengleichgewicht um den Schwerpunkt
 * (beim Gleiten mit F_R = µ₀·F_N, Trägheitskraft im Schwerpunkt):
 *   F_G · a = F · (h − H/2) + F_R · H/2
 */
export function kippenGleiten(FG: number, F: number, h: number, B: number, H: number, mu0: number): KippenGleiten {
  const b = B / 2;
  const FRmax = mu0 * FG;
  const gleitet = F > FRmax + 1e-9;
  const FR = Math.min(F, FRmax);
  const a = (F * (h - H / 2) + (FR * H) / 2) / FG;
  const S = Math.abs(a) < 1e-9 ? Infinity : b / Math.abs(a);
  return {
    b,
    FRmax,
    FR,
    gleitet,
    a,
    S,
    kippt: S < 1,
    Mk: F * h,
    Ms: FG * b,
    FKipp: h > 0 ? (FG * b) / h : Infinity,
    hKrit: F > 0 ? (FG * b) / F : Infinity,
    hGrenze: b / mu0,
  };
}
