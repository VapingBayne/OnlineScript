/**
 * Festigkeitslehre: Querschnittswerte, Hooke'sches Gesetz, Knickung nach Euler,
 * Vergleichsspannungen, Schwingspiel, Hertz'sche Pressung.
 *
 * Einheiten: Längen in mm, Kräfte in N, Spannungen und E-Modul in N/mm².
 */

// ------------------------------------------------------------ Querschnittswerte

/** Querschnittsfläche eines Vollkreises A = π·d²/4 */
export function kreisflaeche(d: number): number {
  return (Math.PI * d * d) / 4;
}

/** Axiales Flächenträgheitsmoment Vollkreis I = π·d⁴/64 */
export function traegheitKreis(d: number): number {
  return (Math.PI * d ** 4) / 64;
}

/** Axiales Widerstandsmoment Vollkreis W = π·d³/32 */
export function widerstandKreis(d: number): number {
  return (Math.PI * d ** 3) / 32;
}

/** Polares Flächenträgheitsmoment Vollkreis I_p = π·d⁴/32 */
export function polarTraegheitKreis(d: number): number {
  return (Math.PI * d ** 4) / 32;
}

/** Polares Widerstandsmoment Vollkreis W_p = π·d³/16 */
export function polarWiderstandKreis(d: number): number {
  return (Math.PI * d ** 3) / 16;
}

/** Axiales Flächenträgheitsmoment Rechteck um die Achse parallel zu b: I = b·h³/12 */
export function traegheitRechteck(b: number, h: number): number {
  return (b * h ** 3) / 12;
}

/** Axiales Widerstandsmoment Rechteck: W = b·h²/6 */
export function widerstandRechteck(b: number, h: number): number {
  return (b * h * h) / 6;
}

// ------------------------------------------------------------ Zug / Druck

export interface Zugstab {
  A: number;
  sigma: number;
  epsilon: number;
  /** Längenänderung Δl in mm */
  dl: number;
  /** Querdehnung ε_q */
  epsilonQ: number;
  /** Durchmesseränderung Δd in mm (negativ = Verringerung) */
  dd: number;
}

/** Runder Zugstab: Spannung, Dehnung, Längen- und Durchmesseränderung */
export function zugstab(F: number, d: number, l: number, E: number, nu: number): Zugstab {
  if (d <= 0 || E <= 0) throw new RangeError('Durchmesser und E-Modul müssen positiv sein.');
  const A = kreisflaeche(d);
  const sigma = F / A;
  const epsilon = sigma / E;
  const epsilonQ = -nu * epsilon;
  return { A, sigma, epsilon, dl: epsilon * l, epsilonQ, dd: epsilonQ * d };
}

// ------------------------------------------------------------ Knickung (Euler)

export type Knickfall = 1 | 2 | 3 | 4;

/** Knicklängenbeiwert β der vier Euler-Fälle */
export function knicklaengenbeiwert(fall: Knickfall): number {
  switch (fall) {
    case 1:
      return 2;
    case 2:
      return 1;
    case 3:
      return Math.SQRT1_2; // ≈ 0,7
    case 4:
      return 0.5;
  }
}

export interface Knickung {
  beta: number;
  /** Knicklänge s = β·L */
  s: number;
  /** Trägheitsradius i = √(I/A) */
  i: number;
  /** Schlankheitsgrad λ = s/i */
  lambda: number;
  /** Knickkraft F_k = π²·E·I/s² */
  Fk: number;
  /** Knickspannung σ_k = π²·E/λ² */
  sigmaK: number;
}

export function euler(E: number, I: number, A: number, L: number, fall: Knickfall): Knickung {
  if (E <= 0 || I <= 0 || A <= 0 || L <= 0) {
    throw new RangeError('E, I, A und L müssen positiv sein.');
  }
  const beta = knicklaengenbeiwert(fall);
  const s = beta * L;
  const i = Math.sqrt(I / A);
  const lambda = s / i;
  return {
    beta,
    s,
    i,
    lambda,
    Fk: (Math.PI ** 2 * E * I) / (s * s),
    sigmaK: (Math.PI ** 2 * E) / (lambda * lambda),
  };
}

/**
 * Grenzschlankheit λ₀ = π·√(E/σ_dP); Euler gilt nur für λ ≥ λ₀.
 * σ_dP (Proportionalitätsgrenze) wird mit 0,8·R_e abgeschätzt.
 */
export function grenzschlankheit(E: number, Re: number): number {
  return Math.PI * Math.sqrt(E / (0.8 * Re));
}

/**
 * Normierte Knickbiegelinie (Größtwert 1) für die Euler-Fälle.
 * t = 0 … 1 von unten (Fußpunkt, bei Fall 1 und 3 die Einspannung) nach oben (Kraftangriff).
 */
export function knickform(fall: Knickfall, t: number): number {
  switch (fall) {
    case 1:
      return 1 - Math.cos((Math.PI * t) / 2);
    case 2:
      return Math.sin(Math.PI * t);
    case 3: {
      // eingespannt bei t = 0, gelenkig bei t = 1: tan(kL) = kL → kL ≈ 4,4934
      const kL = 4.493409457909064;
      const w = (x: number) => Math.sin(kL * x) - kL * Math.cos(kL * x) - kL * x + kL;
      return w(t) / FALL3_MAX;
    }
    case 4:
      return (1 - Math.cos(2 * Math.PI * t)) / 2;
  }
}

const FALL3_MAX = (() => {
  const kL = 4.493409457909064;
  let max = 0;
  for (let k = 0; k <= 2000; k++) {
    const x = k / 2000;
    max = Math.max(max, Math.sin(kL * x) - kL * Math.cos(kL * x) - kL * x + kL);
  }
  return max;
})();

// ------------------------------------------------------------ Vergleichsspannungen

export type Hypothese = 'NH' | 'SH' | 'GEH';

/** Vergleichsspannung aus Normalspannung σ und Schubspannung τ */
export function vergleichsspannung(sigma: number, tau: number, hypothese: Hypothese): number {
  switch (hypothese) {
    case 'NH':
      return 0.5 * (sigma + Math.sqrt(sigma * sigma + 4 * tau * tau));
    case 'SH':
      return Math.sqrt(sigma * sigma + 4 * tau * tau);
    case 'GEH':
      return Math.sqrt(sigma * sigma + 3 * tau * tau);
  }
}

// ------------------------------------------------------------ Schwingspiel

export interface Schwingspiel {
  /** Mittelspannung σ_m */
  sigmaM: number;
  /** Spannungsamplitude σ_a */
  sigmaA: number;
  /** Spannungsverhältnis κ = σ_u/σ_o */
  kappa: number;
}

export function schwingspiel(sigmaO: number, sigmaU: number): Schwingspiel {
  if (sigmaO === 0) throw new RangeError('Die Oberspannung darf nicht 0 sein.');
  return {
    sigmaM: (sigmaO + sigmaU) / 2,
    sigmaA: (sigmaO - sigmaU) / 2,
    kappa: sigmaU / sigmaO,
  };
}

// ------------------------------------------------------------ Hertz'sche Pressung

/**
 * Hertz'sche Pressung bei Punktberührung (gleiche Werkstoffe):
 * p_max = 1/π · ∛( n·F·E² / (R²·(1−ν²)²) ), n = 6 Kugel–Kugel (gleiche Radien), 1,5 Kugel–Ebene.
 */
export function hertzPunkt(F: number, E: number, nu: number, R: number, n: number): number {
  return Math.cbrt((n * F * E * E) / (R * R * (1 - nu * nu) ** 2)) / Math.PI;
}

/**
 * Hertz'sche Pressung bei Linienberührung (gleiche Werkstoffe):
 * p_max = √( n·F·E / (π·R·l·(1−ν²)) ), n = 1 Zylinder–Zylinder (gleiche Radien), 0,5 Zylinder–Ebene.
 */
export function hertzLinie(F: number, E: number, nu: number, R: number, l: number, n: number): number {
  return Math.sqrt((n * F * E) / (Math.PI * R * l * (1 - nu * nu)));
}
