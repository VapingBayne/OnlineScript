/**
 * Berechnungen für Maschinenelemente: Passungen, Bolzen, Niete, Schraubenverbindungen,
 * Federn, Wellen, Passfedern, Wälzlager.
 *
 * Einheiten: Längen in mm, Kräfte in N, Momente in N·mm, Spannungen in N/mm²,
 * Abmaße bei Passungen in µm.
 */

// ------------------------------------------------------------------ Passungen

export type Passungsart = 'Spielpassung' | 'Übergangspassung' | 'Übermaßpassung';

export interface Passung {
  /** Höchst- und Mindestmaß der Bohrung (mm) */
  GoB: number;
  GuB: number;
  /** Höchst- und Mindestmaß der Welle (mm) */
  GoW: number;
  GuW: number;
  /** Toleranzen in µm */
  TB: number;
  TW: number;
  /** Höchstspiel S_g = GoB − GuW in µm (negativ = Übermaß) */
  Sg: number;
  /** Mindestspiel S_k = GuB − GoW in µm (negativ = Übermaß) */
  Sk: number;
  /** Passtoleranz T_p = T_B + T_W in µm */
  Tp: number;
  art: Passungsart;
}

/**
 * Passung aus Nennmaß N (mm) und den Abmaßen in µm:
 * ES, EI (Bohrung) und es, ei (Welle).
 */
export function passung(N: number, ES: number, EI: number, es: number, ei: number): Passung {
  if (ES < EI || es < ei) throw new RangeError('Das obere Abmaß muss größer als das untere sein.');
  const Sg = ES - ei;
  const Sk = EI - es;
  const art: Passungsart = Sk >= 0 ? 'Spielpassung' : Sg <= 0 ? 'Übermaßpassung' : 'Übergangspassung';
  return {
    GoB: N + ES / 1000,
    GuB: N + EI / 1000,
    GoW: N + es / 1000,
    GuW: N + ei / 1000,
    TB: ES - EI,
    TW: es - ei,
    Sg,
    Sk,
    Tp: ES - EI + (es - ei),
    art,
  };
}

// ------------------------------------------------------------------ Bolzen

export type Einbaufall = 1 | 2 | 3;

export interface Bolzen {
  /** größtes Biegemoment in N·mm */
  Mb: number;
  sigmaB: number;
  /** größte Schubspannung τ_max = 4/3 · F/(2A) */
  tauMax: number;
  /** Flächenpressung in der Stange und in der Gabel */
  pS: number;
  pG: number;
}

/**
 * Bolzenverbindung (Gabel mit Stange). F: Stangenkraft (bereits mit K_A multipliziert),
 * d: Bolzendurchmesser, tS: Stangendicke, tG: Dicke einer Gabelwange.
 */
export function bolzen(F: number, d: number, tS: number, tG: number, fall: Einbaufall): Bolzen {
  const Mb = fall === 1 ? (F * (tS + 2 * tG)) / 8 : fall === 2 ? (F * tS) / 8 : (F * tG) / 4;
  const A = (Math.PI * d * d) / 4;
  return {
    Mb,
    sigmaB: Mb / (0.1 * d ** 3),
    tauMax: (4 / 3) * (F / (2 * A)),
    pS: F / (tS * d),
    pG: F / (2 * tG * d),
  };
}

/** Bemessungsgleichung d ≈ k · √(K_A·F/σ_b,zul) */
export function bolzenDurchmesser(k: number, KA: number, F: number, sigmaBzul: number): number {
  return k * Math.sqrt((KA * F) / sigmaBzul);
}

// ------------------------------------------------------------------ Niete

export interface Niet {
  /** Abscherspannung τ_a = F/(n·m·A) */
  tauA: number;
  /** Lochleibungsdruck σ_l = F/(n·d·t_min) */
  sigmaL: number;
}

/** n: Anzahl der tragenden Niete, m: Schnittigkeit, d: Nietlochdurchmesser */
export function niet(F: number, d: number, n: number, m: number, tMin: number): Niet {
  const A = (Math.PI * d * d) / 4;
  return { tauA: F / (n * m * A), sigmaL: F / (n * d * tMin) };
}

// ------------------------------------------------------------------ Schrauben

export interface Verspannung {
  /** Kraftverhältnis Φ = n·δ_T/(δ_S + δ_T) */
  phi: number;
  /** Zusatzkraft der Schraube */
  FBS: number;
  /** Entlastung der verspannten Teile */
  FBT: number;
  /** Restklemmkraft */
  FKl: number;
  /** Gesamtschraubenkraft */
  FSges: number;
  /** Verlängerung der Schraube und Verkürzung der Teile durch F_V (mm) */
  fS: number;
  fT: number;
}

/**
 * Verspannte Schraubenverbindung. deltaS, deltaT: Nachgiebigkeiten in mm/N,
 * n: Krafteinleitungsfaktor (1 = Einleitung unter Kopf und Mutter).
 */
export function verspannung(FV: number, FB: number, deltaS: number, deltaT: number, n = 1): Verspannung {
  if (deltaS <= 0 || deltaT <= 0) throw new RangeError('Nachgiebigkeiten müssen positiv sein.');
  const phi = (n * deltaT) / (deltaS + deltaT);
  const FBS = FB * phi;
  const FBT = FB - FBS;
  return { phi, FBS, FBT, FKl: FV - FBT, FSges: FV + FBS, fS: FV * deltaS, fT: FV * deltaT };
}

/** Nachgiebigkeit eines zylindrischen Stabes δ = l/(E·A) */
export function nachgiebigkeit(l: number, E: number, A: number): number {
  return l / (E * A);
}

// ------------------------------------------------------------------ Federn

export function federParallel(...R: number[]): number {
  return R.reduce((s, r) => s + r, 0);
}

export function federSerie(...R: number[]): number {
  return 1 / R.reduce((s, r) => s + 1 / r, 0);
}

/** Federungsarbeit bei linearer Kennlinie W = R·s²/2 */
export function federarbeit(R: number, s: number): number {
  return (R * s * s) / 2;
}

// ------------------------------------------------------------------ Wellen

/** Vergleichsmoment M_v = √(M_b² + 0,75·(α₀·M_t)²) */
export function vergleichsmoment(Mb: number, Mt: number, alpha0: number): number {
  return Math.sqrt(Mb * Mb + 0.75 * (alpha0 * Mt) ** 2);
}

/** Entwurfsdurchmesser bei Biegung d ≥ ∛(32·M/(π·σ_zul)) (auch mit M_v) */
export function dMinBiegung(M: number, sigmaZul: number): number {
  return Math.cbrt((32 * M) / (Math.PI * sigmaZul));
}

/** Entwurfsdurchmesser bei Torsion d ≥ ∛(16·M_t/(π·τ_zul)) */
export function dMinTorsion(Mt: number, tauZul: number): number {
  return Math.cbrt((16 * Mt) / (Math.PI * tauZul));
}

/** Biegekritische Drehzahl n_k ≈ k · 946 · √(1/f), f in mm, n in 1/min */
export function kritischeDrehzahl(f: number, k = 1): number {
  return k * 946 * Math.sqrt(1 / f);
}

// ------------------------------------------------------------------ Passfedern

export interface Passfeder {
  /** Umfangskraft F_u = 2·K_A·M_t/d */
  Fu: number;
  /** wirksame (tragende) Länge */
  lt: number;
  tau: number;
  pWelle: number;
  pNabe: number;
}

/**
 * Passfederverbindung. Mt in N·mm, n: Anzahl Passfedern (1 oder 2),
 * rundstirnig: Form A (l_t = l − b), sonst l_t = l.
 */
export function passfeder(
  Mt: number,
  KA: number,
  d: number,
  b: number,
  h: number,
  t1: number,
  l: number,
  n: 1 | 2 = 1,
  rundstirnig = true,
): Passfeder {
  const Fu = (2 * KA * Mt) / d;
  const lt = rundstirnig ? l - b : l;
  if (lt <= 0) throw new RangeError('Die Passfeder ist zu kurz.');
  const phi = n === 1 ? 1 : 0.75;
  return {
    Fu,
    lt,
    tau: Fu / (b * lt * n * phi),
    pWelle: Fu / (t1 * lt * n * phi),
    pNabe: Fu / ((h - t1) * lt * n * phi),
  };
}

// ------------------------------------------------------------------ Wälzlager

/** Äquivalente Lagerbelastung P = X·F_r + Y·F_a */
export function aequivalenteLast(Fr: number, Fa: number, X: number, Y: number): number {
  return X * Fr + Y * Fa;
}

export interface Lebensdauer {
  /** Lebensdauer in Millionen Umdrehungen */
  L10: number;
  /** Lebensdauer in Betriebsstunden */
  L10h: number;
}

/** C, P in derselben Einheit; p = 3 (Kugellager) bzw. 10/3 (Rollenlager); n in 1/min */
export function lebensdauer(C: number, P: number, p: number, n: number): Lebensdauer {
  if (P <= 0 || n <= 0) throw new RangeError('Belastung und Drehzahl müssen positiv sein.');
  const L10 = (C / P) ** p;
  return { L10, L10h: (L10 * 1e6) / (60 * n) };
}

/** Erforderliche dynamische Tragzahl C_erf = P · (60·n·L_10h/10⁶)^(1/p) */
export function tragzahlErforderlich(P: number, L10h: number, n: number, p: number): number {
  return P * ((60 * n * L10h) / 1e6) ** (1 / p);
}

// ------------------------------------------------------------------ Zahnräder

export interface Stirnrad {
  /** Teilkreisdurchmesser d = z·m */
  d: number;
  /** Kopfkreisdurchmesser d_a = d + 2·m */
  da: number;
  /** Fußkreisdurchmesser d_f = d − 2,5·m (Kopfspiel c = 0,25·m) */
  df: number;
  /** Teilung p = m·π */
  p: number;
  /** Zahnhöhe h = 2,25·m */
  h: number;
}

/** Hauptmaße eines außenverzahnten Null-Stirnrads (Normalprofil); m in mm */
export function stirnrad(m: number, z: number): Stirnrad {
  if (m <= 0 || z <= 0) throw new RangeError('Modul und Zähnezahl müssen positiv sein.');
  const d = z * m;
  return { d, da: d + 2 * m, df: d - 2.5 * m, p: m * Math.PI, h: 2.25 * m };
}

export interface Radpaar {
  /** Übersetzung i = z₂/z₁ = n₁/n₂ */
  i: number;
  /** Achsabstand a = (d₁ + d₂)/2 in mm */
  a: number;
  /** Abtriebsdrehzahl n₂ = n₁/i */
  n2: number;
  /** Umfangsgeschwindigkeit am Teilkreis in m/s */
  v: number;
}

/** Außenradpaar; n₁ in 1/min */
export function radpaar(m: number, z1: number, z2: number, n1: number): Radpaar {
  const i = z2 / z1;
  return {
    i,
    a: (m * (z1 + z2)) / 2,
    n2: n1 / i,
    v: (stirnrad(m, z1).d * Math.PI * n1) / 60000,
  };
}
