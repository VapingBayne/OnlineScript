/**
 * Reibung: schiefe Ebene, Reibungsfächer/-kegel, Keil.
 * Kräfte in N, Winkel in Grad (Ein- und Ausgabe).
 */

export type Haftzustand = 'haften' | 'grenze' | 'gleiten';

export const bogen = (grad: number) => (grad * Math.PI) / 180;
export const grad = (bogenmass: number) => (bogenmass * 180) / Math.PI;

/** Reibungswinkel aus der Reibungszahl: tan ρ = µ */
export function reibungswinkel(mu: number): number {
  return grad(Math.atan(mu));
}

// ---------------------------------------------------------------- schiefe Ebene

export interface SchiefeEbene {
  rho0: number;
  /** Hangabtriebskraft F_G·sin α */
  FGx: number;
  /** Komponente senkrecht zur Ebene F_G·cos α */
  FGy: number;
  FN: number;
  /** tatsächlich wirkende Haftreibungskraft (beim Gleiten: Größtwert) */
  FR0: number;
  FR0max: number;
  /** nicht ausgeglichene Kraft hangabwärts (nur beim Gleiten > 0) */
  Fres: number;
  zustand: Haftzustand;
}

/** Körper auf schiefer Ebene, sich selbst überlassen (Fall 0). */
export function schiefeEbene(FG: number, alphaGrad: number, mu0: number, toleranzGrad = 0.1): SchiefeEbene {
  const a = bogen(alphaGrad);
  const rho0 = reibungswinkel(mu0);
  const FGx = FG * Math.sin(a);
  const FGy = FG * Math.cos(a);
  const FN = FGy;
  const FR0max = mu0 * FN;
  const zustand: Haftzustand =
    Math.abs(alphaGrad - rho0) < toleranzGrad ? 'grenze' : alphaGrad > rho0 ? 'gleiten' : 'haften';
  const FR0 = zustand === 'gleiten' ? FR0max : FGx;
  return { rho0, FGx, FGy, FN, FR0, FR0max, Fres: FGx - FR0, zustand };
}

// ---------------------------------------------------------------- Reibungsfächer

export interface Reibungsfaecher {
  rho0: number;
  /** Winkel der tatsächlichen Reaktionskraft F_E zur Normalen */
  rho: number;
  FN: number;
  /** Betrag der waagrechten Zugkraft (Fx, Fy) */
  Fxy: number;
  FR: number;
  FRmax: number;
  /** Resultierende aus F_N und F_R */
  FE: number;
  /** Komponenten der Reibungskraft (entgegen der Zugkraft) */
  FRx: number;
  FRy: number;
  /** nicht ausgeglichene Kraft beim Gleiten */
  Fres: number;
  zustand: Haftzustand;
}

/** Körper auf waagrechter, rauer Unterlage mit waagrechter Zugkraft (Fx, Fy). */
export function reibungsfaecher(FG: number, Fx: number, Fy: number, mu0: number, toleranz = 0.1): Reibungsfaecher {
  const FN = FG;
  const FRmax = mu0 * FN;
  const Fxy = Math.hypot(Fx, Fy);
  const zustand: Haftzustand =
    Math.abs(Fxy - FRmax) < toleranz ? 'grenze' : Fxy > FRmax ? 'gleiten' : 'haften';
  const FR = Math.min(Fxy, FRmax);
  const FRx = Fxy > 0 ? (-FR * Fx) / Fxy : 0;
  const FRy = Fxy > 0 ? (-FR * Fy) / Fxy : 0;
  return {
    rho0: reibungswinkel(mu0),
    rho: grad(Math.atan2(FR, FN)),
    FN,
    Fxy,
    FR,
    FRmax,
    FE: Math.hypot(FN, FR),
    FRx,
    FRy,
    Fres: Fxy - FR,
    zustand,
  };
}

// ---------------------------------------------------------------- Keil

export interface KeilKraefte {
  /** Normal-/Reibungskraft Boden–Keil */
  N1: number;
  R1: number;
  /** Normal-/Reibungskraft Keil–Last */
  N2: number;
  R2: number;
  /** Normalkraft Wand–Last (Wand reibungsfrei) */
  N3: number;
  /** waagrechte Kraft am Keil (positiv = Schieben unter die Last, negativ = Ziehen) */
  F: number;
}

export interface Keil {
  rho: number;
  /** Kraft zum Anheben der Last */
  Fheben: number;
  /** Kraft im Grenzzustand beim Lösen (negativ = Keil muss herausgezogen werden) */
  Floesen: number;
  /** Wirkungsgrad beim Anheben */
  eta: number;
  selbsthemmend: boolean;
  heben: KeilKraefte;
  loesen: KeilKraefte;
}

/**
 * Reibungsbehafteter Keil unter einer Last an einer reibungsfreien Wand,
 * gleiche Reibungszahl an allen Keilflächen (Eigengewicht des Keils vernachlässigt).
 */
export function keil(FG: number, alphaGrad: number, mu: number): Keil {
  const a = bogen(alphaGrad);
  const sa = Math.sin(a);
  const ca = Math.cos(a);

  const kraefte = (s: 1 | -1): KeilKraefte => {
    const N2 = FG / (ca - s * mu * sa);
    const R2 = mu * N2;
    const N1 = FG;
    const R1 = mu * N1;
    const N3 = N2 * (sa + s * mu * ca);
    return { N1, R1, N2, R2, N3, F: N3 + s * R1 };
  };

  const rhoB = Math.atan(mu);
  const Fheben = FG * (Math.tan(a + rhoB) + mu);
  return {
    rho: grad(rhoB),
    Fheben,
    Floesen: FG * (Math.tan(a - rhoB) - mu),
    eta: Math.tan(a) / (Math.tan(a + rhoB) + mu),
    selbsthemmend: a <= 2 * rhoB + 1e-12,
    heben: kraefte(1),
    loesen: kraefte(-1),
  };
}

/** Bewegungszustand der Last bei gegebener Schiebekraft F am Keil. */
export function keilZustand(k: Keil, F: number): 'heben' | 'ruhe' | 'sinken' {
  if (F > k.Fheben) return 'heben';
  if (F < k.Floesen) return 'sinken';
  return 'ruhe';
}
