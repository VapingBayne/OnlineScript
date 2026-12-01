import { describe, expect, it } from 'vitest';
import {
  euler,
  grenzschlankheit,
  hertzLinie,
  hertzPunkt,
  knickform,
  knicklaengenbeiwert,
  kreisflaeche,
  polarTraegheitKreis,
  polarWiderstandKreis,
  schwingspiel,
  traegheitKreis,
  traegheitRechteck,
  vergleichsspannung,
  widerstandKreis,
  widerstandRechteck,
  zugstab,
} from './festigkeit';

describe('Querschnittswerte', () => {
  it('Vollkreis d = 30 mm', () => {
    expect(kreisflaeche(30)).toBeCloseTo(706.86, 2);
    expect(traegheitKreis(30)).toBeCloseTo(39760.8, 1);
    expect(widerstandKreis(30)).toBeCloseTo(2650.7, 1);
    expect(polarTraegheitKreis(30)).toBeCloseTo(79521.6, 1);
    expect(polarWiderstandKreis(30)).toBeCloseTo(5301.4, 1);
  });

  it('W = I/e gilt für Kreis und Rechteck', () => {
    expect(widerstandKreis(40)).toBeCloseTo(traegheitKreis(40) / 20, 6);
    expect(widerstandRechteck(20, 40)).toBeCloseTo(traegheitRechteck(20, 40) / 20, 6);
    expect(widerstandRechteck(20, 40)).toBeCloseTo(5333.33, 2);
  });
});

describe('zugstab', () => {
  it('Stahlstab d = 10 mm, l = 2 m, F = 12 kN', () => {
    const z = zugstab(12000, 10, 2000, 210000, 0.3);
    expect(z.sigma).toBeCloseTo(152.79, 2);
    expect(z.epsilon).toBeCloseTo(7.276e-4, 6);
    expect(z.dl).toBeCloseTo(1.455, 3);
    expect(z.dd).toBeCloseTo(-0.00218, 5);
  });

  it('lehnt ungültige Werte ab', () => {
    expect(() => zugstab(1000, 0, 100, 210000, 0.3)).toThrow(RangeError);
  });
});

describe('Knickung nach Euler', () => {
  it('Knicklängenbeiwerte', () => {
    expect(knicklaengenbeiwert(1)).toBe(2);
    expect(knicklaengenbeiwert(2)).toBe(1);
    expect(knicklaengenbeiwert(3)).toBeCloseTo(0.707, 3);
    expect(knicklaengenbeiwert(4)).toBe(0.5);
  });

  it('Rundstab d = 20 mm, L = 1 m, Fall 2', () => {
    const k = euler(210000, traegheitKreis(20), kreisflaeche(20), 1000, 2);
    expect(k.i).toBeCloseTo(5, 6);
    expect(k.lambda).toBeCloseTo(200, 6);
    expect(k.Fk).toBeCloseTo(16278.3, 1);
    expect(k.sigmaK).toBeCloseTo(51.82, 2);
    expect(k.sigmaK).toBeCloseTo(k.Fk / kreisflaeche(20), 6);
  });

  it('Fall 1 trägt ein Viertel, Fall 4 das Vierfache von Fall 2', () => {
    const I = traegheitKreis(20);
    const A = kreisflaeche(20);
    const f2 = euler(210000, I, A, 1000, 2).Fk;
    expect(euler(210000, I, A, 1000, 1).Fk).toBeCloseTo(f2 / 4, 6);
    expect(euler(210000, I, A, 1000, 4).Fk).toBeCloseTo(f2 * 4, 6);
    expect(euler(210000, I, A, 1000, 3).Fk).toBeCloseTo(f2 * 2, 6);
  });

  it('Grenzschlankheit für S235 ≈ 105', () => {
    expect(grenzschlankheit(210000, 235)).toBeCloseTo(105.0, 0);
  });

  it('Knickform: Randbedingungen und Größtwert 1', () => {
    for (const fall of [1, 2, 3, 4] as const) {
      expect(knickform(fall, 0)).toBeCloseTo(0, 6);
      let max = 0;
      for (let k = 0; k <= 200; k++) max = Math.max(max, knickform(fall, k / 200));
      expect(max).toBeCloseTo(1, 3);
    }
    expect(knickform(1, 1)).toBeCloseTo(1, 6);
    expect(knickform(2, 1)).toBeCloseTo(0, 6);
    expect(knickform(3, 1)).toBeCloseTo(0, 6);
    expect(knickform(4, 1)).toBeCloseTo(0, 6);
  });
});

describe('Vergleichsspannung', () => {
  it('Welle mit σ_b = 63,66 und τ_t = 23,87 N/mm²', () => {
    expect(vergleichsspannung(63.66, 23.87, 'GEH')).toBeCloseTo(75.91, 1);
    expect(vergleichsspannung(63.66, 23.87, 'SH')).toBeCloseTo(79.57, 1);
    expect(vergleichsspannung(63.66, 23.87, 'NH')).toBeCloseTo(71.62, 1);
  });

  it('ohne Schubspannung sind alle Hypothesen gleich σ', () => {
    for (const h of ['NH', 'SH', 'GEH'] as const) {
      expect(vergleichsspannung(100, 0, h)).toBeCloseTo(100, 6);
    }
  });
});

describe('Schwingspiel', () => {
  it('σ_o = 120, σ_u = −40 N/mm²', () => {
    const s = schwingspiel(120, -40);
    expect(s.sigmaM).toBe(40);
    expect(s.sigmaA).toBe(80);
    expect(s.kappa).toBeCloseTo(-1 / 3, 6);
  });

  it('Lastfälle: statisch κ = 1, schwellend κ = 0, wechselnd κ = −1', () => {
    expect(schwingspiel(100, 100).kappa).toBe(1);
    expect(schwingspiel(100, 0).kappa).toBe(0);
    expect(schwingspiel(100, -100).kappa).toBe(-1);
  });
});

describe('Hertzsche Pressung', () => {
  it('Stahlkugel r = 5 mm auf Ebene, F = 500 N', () => {
    expect(hertzPunkt(500, 210000, 0.3, 5, 1.5)).toBeCloseTo(3721, -1);
  });

  it('Stahlzylinder r = 10 mm, l = 20 mm auf Ebene, F = 5 kN', () => {
    expect(hertzLinie(5000, 210000, 0.3, 10, 20, 0.5)).toBeCloseTo(958.2, 0);
  });
});
