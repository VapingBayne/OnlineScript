/**
 * Statik des Einfeldträgers: Festlager A links (x = 0), Loslager B rechts (x = l).
 * Kräfte in kN (positiv nach unten für Lasten, positiv nach oben für
 * Auflagerkräfte), Längen in m.
 */

export interface Einzellast {
  /** Betrag der senkrechten Last in kN (positiv = nach unten) */
  F: number;
  /** Abstand der Last vom Lager A in m */
  a: number;
}

export interface Auflagerkraefte {
  /** Senkrechte Auflagerkraft im Lager A in kN (positiv = nach oben) */
  F_A: number;
  /** Senkrechte Auflagerkraft im Lager B in kN (positiv = nach oben) */
  F_B: number;
}

/**
 * Berechnet die Auflagerkräfte für beliebig viele senkrechte Einzellasten.
 *
 * ΣM_A = 0:  F_B · l − Σ(F_i · a_i) = 0
 * ΣF_y = 0:  F_A + F_B − ΣF_i = 0
 */
export function auflagerkraefte(l: number, lasten: readonly Einzellast[]): Auflagerkraefte {
  if (!(l > 0) || !Number.isFinite(l)) {
    throw new RangeError('Die Stützweite l muss größer als 0 sein.');
  }

  let summeF = 0;
  let summeMomentA = 0;
  for (const { F, a } of lasten) {
    if (!Number.isFinite(F) || !Number.isFinite(a)) {
      throw new RangeError('Last und Abstand müssen endliche Zahlen sein.');
    }
    if (a < 0 || a > l) {
      throw new RangeError(`Der Lastangriffspunkt a = ${a} m liegt außerhalb des Trägers (0 … ${l} m).`);
    }
    summeF += F;
    summeMomentA += F * a;
  }

  const F_B = summeMomentA / l;
  const F_A = summeF - F_B;
  return { F_A, F_B };
}

/**
 * Biegemoment M_b an der Stelle x (in kNm), positiv bei Zug an der Unterseite.
 */
export function biegemoment(l: number, lasten: readonly Einzellast[], x: number): number {
  const { F_A } = auflagerkraefte(l, lasten);
  let M = F_A * x;
  for (const { F, a } of lasten) {
    if (a < x) M -= F * (x - a);
  }
  return M;
}
