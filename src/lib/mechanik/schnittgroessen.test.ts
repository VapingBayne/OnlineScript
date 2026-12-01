import { describe, expect, it } from 'vitest';
import { auflager, maxBiegemoment, schnittgroessen, type Traegerbelastung } from './schnittgroessen';

/** Beispiel aus dem Skript: F = 10 kN, α = 30°, a = 4 m, b = 2 m */
const schraeg: Traegerbelastung = { l: 6, F: 10, alphaGrad: 30, a: 4, q: 0 };

describe('auflager', () => {
  it('berechnet die Auflagerkräfte bei schräger Einzelkraft', () => {
    const { F_Az, F_Ay, F_By } = auflager(schraeg);
    expect(F_Az).toBeCloseTo(8.6603, 3);
    expect(F_Ay).toBeCloseTo(1.6667, 3);
    expect(F_By).toBeCloseTo(3.3333, 3);
  });

  it('teilt eine Streckenlast gleichmäßig auf', () => {
    const { F_Az, F_Ay, F_By } = auflager({ l: 4, F: 0, alphaGrad: 90, a: 0, q: 3 });
    expect(F_Az).toBeCloseTo(0);
    expect(F_Ay).toBeCloseTo(6);
    expect(F_By).toBeCloseTo(6);
  });

  it('lehnt eine Kraft außerhalb des Trägers ab', () => {
    expect(() => auflager({ ...schraeg, a: 7 })).toThrow(RangeError);
  });
});

describe('schnittgroessen', () => {
  it('Abschnitt I: F_N = −F cos α, F_Q = F_Ay, M_B = F_Ay · z', () => {
    const s = schnittgroessen(schraeg, 2);
    expect(s.F_N).toBeCloseTo(-8.6603, 3);
    expect(s.F_Q).toBeCloseTo(1.6667, 3);
    expect(s.M_B).toBeCloseTo(3.3333, 3);
  });

  it('Abschnitt II: F_N = 0, F_Q = −F_By, M_B = F_By · (l − z)', () => {
    const s = schnittgroessen(schraeg, 5);
    expect(s.F_N).toBeCloseTo(0);
    expect(s.F_Q).toBeCloseTo(-3.3333, 3);
    expect(s.M_B).toBeCloseTo(3.3333, 3);
  });

  it('das Biegemoment ist an beiden Lagern null', () => {
    const b: Traegerbelastung = { l: 5, F: 7, alphaGrad: 60, a: 1.5, q: 2 };
    expect(schnittgroessen(b, 0).M_B).toBeCloseTo(0);
    expect(schnittgroessen(b, 5).M_B).toBeCloseTo(0);
  });

  it('größtes Biegemoment unter der Einzelkraft: F sin α · a · b / l', () => {
    const m = maxBiegemoment(schraeg);
    expect(m.z).toBeCloseTo(4);
    expect(m.M_B).toBeCloseTo(6.6667, 3);
  });

  it('größtes Biegemoment bei reiner Streckenlast: q l² / 8 in Trägermitte', () => {
    const m = maxBiegemoment({ l: 4, F: 0, alphaGrad: 90, a: 0, q: 3 });
    expect(m.z).toBeCloseTo(2);
    expect(m.M_B).toBeCloseTo(6);
  });
});
