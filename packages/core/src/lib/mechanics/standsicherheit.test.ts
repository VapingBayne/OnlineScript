import { describe, expect, it } from 'vitest';
import { kippenGleiten, standsicherheit, trapezSchwerpunkt } from './standsicherheit';

describe('standsicherheit', () => {
  it('S = M_s / M_k = b / f', () => {
    const s = standsicherheit(1000, 300, 0.8, 0.6);
    expect(s.Mk).toBeCloseTo(240);
    expect(s.Ms).toBeCloseTo(300);
    expect(s.S).toBeCloseTo(1.25);
    expect(s.f).toBeCloseTo(0.24);
    expect(s.S).toBeCloseTo(s.b / s.f);
    expect(s.kippt).toBe(false);
  });

  it('kippt bei S < 1 und liefert die Grenzwerte', () => {
    const s = standsicherheit(1000, 500, 0.8, 0.6);
    expect(s.kippt).toBe(true);
    expect(s.aKrit).toBeCloseTo(0.6);
    expect(s.FKipp).toBeCloseTo(375);
  });

  it('ohne Kraft ist die Standsicherheit unendlich', () => {
    expect(standsicherheit(1000, 0, 0.8, 0.6).S).toBe(Infinity);
  });
});

describe('trapezSchwerpunkt', () => {
  it('Rechteck: H/2, Dreieck: H/3', () => {
    expect(trapezSchwerpunkt(1, 1)).toBeCloseTo(0.5);
    expect(trapezSchwerpunkt(1, 0)).toBeCloseTo(1 / 3);
  });
});

describe('kippenGleiten', () => {
  const H = 0.8;

  it('in Ruhe: a = F·h/F_G, S = b/a', () => {
    const k = kippenGleiten(100, 30, 0.5, 0.4, H, 0.5);
    expect(k.gleitet).toBe(false);
    expect(k.FR).toBeCloseTo(30);
    expect(k.a).toBeCloseTo(0.15);
    expect(k.S).toBeCloseTo(0.2 / 0.15);
    expect(k.hGrenze).toBeCloseTo(0.4);
  });

  it('gleitet, wenn F größer als µ₀·F_G ist', () => {
    const k = kippenGleiten(100, 60, 0.1, 0.4, H, 0.5);
    expect(k.gleitet).toBe(true);
    expect(k.FR).toBeCloseTo(50);
    expect(k.kippt).toBe(false);
  });

  it('kippt bei hohem Kraftangriff', () => {
    const k = kippenGleiten(100, 40, 0.7, 0.4, H, 0.5);
    expect(k.gleitet).toBe(false);
    expect(k.kippt).toBe(true);
  });
});
