/**
 * Schnittgrößen am Einfeldträger: Festlager A bei z = 0, Loslager B bei z = l.
 *
 * Belastung: eine schräge Einzelkraft F an der Stelle a (zeigt nach links unten,
 * Winkel α zur Balkenachse) und eine konstante Streckenlast q über die ganze Länge.
 *
 * Vorzeichen (positives Schnittufer = rechtes Ende des linken Teilstücks):
 * - F_N positiv als Zug (zeigt aus der Schnittfläche heraus)
 * - F_Q positiv nach unten
 * - M_B positiv, wenn unten Zug entsteht (Balken hängt durch)
 *
 * Einheiten: Kräfte in kN, Längen in m, q in kN/m, Momente in kNm.
 */

export interface Traegerbelastung {
  /** Stützweite l in m */
  l: number;
  /** Betrag der Einzelkraft F in kN */
  F: number;
  /** Winkel α zwischen Kraft und Balkenachse in Grad (90° = senkrecht) */
  alphaGrad: number;
  /** Abstand a der Kraft vom Lager A in m */
  a: number;
  /** konstante Streckenlast q in kN/m (nach unten) */
  q: number;
}

export interface Auflager {
  /** waagrechte Auflagerkraft in A, positiv nach rechts */
  F_Az: number;
  /** senkrechte Auflagerkraft in A, positiv nach oben */
  F_Ay: number;
  /** senkrechte Auflagerkraft in B, positiv nach oben */
  F_By: number;
}

export interface Schnitt {
  F_N: number;
  F_Q: number;
  M_B: number;
}

/** Komponenten der Einzelkraft: waagrecht (nach links) und senkrecht (nach unten) */
export function kraftKomponenten(F: number, alphaGrad: number): { Fz: number; Fy: number } {
  const alpha = (alphaGrad * Math.PI) / 180;
  return { Fz: F * Math.cos(alpha), Fy: F * Math.sin(alpha) };
}

function pruefe(b: Traegerbelastung): void {
  if (!(b.l > 0) || !Number.isFinite(b.l)) throw new RangeError('Die Stützweite l muss größer als 0 sein.');
  if (b.a < 0 || b.a > b.l) throw new RangeError(`Die Kraft greift außerhalb des Trägers an (a = ${b.a} m).`);
}

/**
 * ΣF_z = 0:  F_Az − F·cos α = 0
 * ΣM_A = 0:  F_By·l − F·sin α·a − q·l·l/2 = 0
 * ΣF_y = 0:  F_Ay + F_By − F·sin α − q·l = 0
 */
export function auflager(b: Traegerbelastung): Auflager {
  pruefe(b);
  const { Fz, Fy } = kraftKomponenten(b.F, b.alphaGrad);
  const F_By = (Fy * b.a) / b.l + (b.q * b.l) / 2;
  const F_Ay = Fy + b.q * b.l - F_By;
  return { F_Az: Fz, F_Ay, F_By };
}

/**
 * Schnittgrößen an der Stelle z (Gleichgewicht am linken Teilstück).
 * Genau an der Kraft (z = a) gilt der Wert links der Kraft.
 */
export function schnittgroessen(b: Traegerbelastung, z: number): Schnitt {
  const { F_Az, F_Ay } = auflager(b);
  const { Fz, Fy } = kraftKomponenten(b.F, b.alphaGrad);
  const rechts = z > b.a;
  return {
    F_N: -F_Az + (rechts ? Fz : 0),
    F_Q: F_Ay - b.q * z - (rechts ? Fy : 0),
    M_B: F_Ay * z - (b.q * z * z) / 2 - (rechts ? Fy * (z - b.a) : 0),
  };
}

/** Größtes Biegemoment und seine Stelle (Suche dort, wo F_Q das Vorzeichen wechselt). */
export function maxBiegemoment(b: Traegerbelastung): { z: number; M_B: number } {
  const kandidaten = [0, b.a, b.l];
  const { F_Ay } = auflager(b);
  const { Fy } = kraftKomponenten(b.F, b.alphaGrad);
  if (b.q > 0) {
    // F_Q = 0 links bzw. rechts der Kraft
    const zLinks = F_Ay / b.q;
    const zRechts = (F_Ay - Fy) / b.q;
    if (zLinks > 0 && zLinks < b.a) kandidaten.push(zLinks);
    if (zRechts > b.a && zRechts < b.l) kandidaten.push(zRechts);
  }
  let best = { z: 0, M_B: schnittgroessen(b, 0).M_B };
  for (const z of kandidaten) {
    const M_B = schnittgroessen(b, z).M_B;
    if (Math.abs(M_B) > Math.abs(best.M_B)) best = { z, M_B };
  }
  return best;
}
