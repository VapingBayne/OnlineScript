import { describe, expect, it } from 'vitest';
import {
  hebelarm,
  kugelMittelpunkt,
  kugelSchritt,
  pendelSchritt,
  schwerpunktAbstand,
  schwerpunktHub,
} from './gleichgewichtslagen';

describe('Körper mit Drehpunkt', () => {
  it('stabil: Schwerpunkt wird gehoben, labil: gesenkt, indifferent: bleibt', () => {
    const phi = 0.3;
    expect(schwerpunktHub(schwerpunktAbstand('stabil', 0.5), phi)).toBeGreaterThan(0);
    expect(schwerpunktHub(schwerpunktAbstand('labil', 0.5), phi)).toBeLessThan(0);
    expect(schwerpunktHub(schwerpunktAbstand('indifferent', 0.5), phi)).toBe(0);
  });

  it('Hebelarm l = s · sin φ', () => {
    expect(hebelarm(0.5, Math.PI / 2)).toBeCloseTo(0.5);
    expect(hebelarm(0.5, 0)).toBeCloseTo(0);
  });

  it('stabiles Pendel kehrt zurück, labiles fällt weiter', () => {
    let stabil = { phi: 0.5, omega: 0 };
    let labil = { phi: 0.05, omega: 0 };
    for (let i = 0; i < 600; i++) {
      stabil = pendelSchritt(stabil, 0.5, 1 / 60);
      labil = pendelSchritt(labil, -0.5, 1 / 60);
    }
    expect(Math.abs(stabil.phi)).toBeLessThan(0.05);
    expect(Math.abs(labil.phi)).toBeGreaterThan(1);
  });
});

describe('Kugel auf Fläche', () => {
  it('Mittelpunkt liegt um r über dem Tiefpunkt der Mulde', () => {
    const m = kugelMittelpunkt('stabil', 0);
    expect(m.x).toBeCloseTo(0);
    expect(m.y).toBeCloseTo(0.1);
  });

  it('Kugel in der Mulde rollt zurück, auf der Ebene bleibt sie liegen', () => {
    let mulde = { x: 0.6, v: 0 };
    let ebene = { x: 0.6, v: 0 };
    for (let i = 0; i < 900; i++) {
      mulde = kugelSchritt(mulde, 'stabil', 1 / 60);
      ebene = kugelSchritt(ebene, 'indifferent', 1 / 60);
    }
    expect(Math.abs(mulde.x)).toBeLessThan(0.05);
    expect(ebene.x).toBeCloseTo(0.6);
  });
});
