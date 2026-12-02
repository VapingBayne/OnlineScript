import { describe, expect, it } from 'vitest';
import { bandbremse, keil, keilZustand, reibungsfaecher, reibungswinkel, schiefeEbene, seilreibung, seilreibungsFaktor } from './reibung';

describe('reibungswinkel', () => {
  it('tan ρ = µ', () => {
    expect(reibungswinkel(1)).toBeCloseTo(45);
    expect(reibungswinkel(0.5)).toBeCloseTo(26.565, 2);
  });
});

describe('schiefeEbene', () => {
  it('haftet unterhalb des Reibungswinkels, F_R0 = Hangabtrieb', () => {
    const e = schiefeEbene(100, 20, 0.5);
    expect(e.zustand).toBe('haften');
    expect(e.FGx).toBeCloseTo(34.2, 1);
    expect(e.FN).toBeCloseTo(93.97, 1);
    expect(e.FR0).toBeCloseTo(e.FGx);
    expect(e.Fres).toBeCloseTo(0);
  });

  it('gleitet oberhalb des Reibungswinkels', () => {
    const e = schiefeEbene(100, 35, 0.5);
    expect(e.zustand).toBe('gleiten');
    expect(e.FR0).toBeCloseTo(e.FR0max);
    expect(e.Fres).toBeGreaterThan(0);
  });

  it('erkennt den Grenzfall α = ρ₀', () => {
    expect(schiefeEbene(100, 45, 1).zustand).toBe('grenze');
  });
});

describe('reibungsfaecher', () => {
  it('Reibungskraft wirkt entgegen der Zugkraft und ist begrenzt', () => {
    const r = reibungsfaecher(100, 30, 0, 0.5);
    expect(r.zustand).toBe('haften');
    expect(r.FR).toBeCloseTo(30);
    expect(r.FRx).toBeCloseTo(-30);
    expect(r.FE).toBeCloseTo(Math.hypot(100, 30));
    expect(r.rho).toBeLessThan(r.rho0);
  });

  it('beim Gleiten liegt F_E am Rand des Fächers', () => {
    const r = reibungsfaecher(100, 60, 80, 0.5);
    expect(r.zustand).toBe('gleiten');
    expect(r.FR).toBeCloseTo(50);
    expect(r.rho).toBeCloseTo(r.rho0);
    expect(r.Fres).toBeCloseTo(50);
    expect(Math.hypot(r.FRx, r.FRy)).toBeCloseTo(50);
  });
});

describe('keil', () => {
  // Beispiel aus 5.5: F_G = 1 kN, µ = 0,3, α = 20°
  const k = keil(1000, 20, 0.3);

  it('Anheben: Kräftegleichgewicht und geschlossene Formel stimmen überein', () => {
    expect(k.heben.N2).toBeCloseTo(1194.6, 0);
    expect(k.heben.R2).toBeCloseTo(358.4, 0);
    expect(k.heben.N1).toBeCloseTo(1000);
    expect(k.heben.F).toBeCloseTo(1045.4, 0);
    expect(k.Fheben).toBeCloseTo(k.heben.F, 6);
  });

  it('Lösen: Keil ist selbsthemmend, er muss herausgezogen werden', () => {
    expect(k.loesen.N2).toBeCloseTo(959.4, 0);
    expect(k.loesen.F).toBeCloseTo(-242.4, 0);
    expect(k.Floesen).toBeCloseTo(k.loesen.F, 6);
    expect(k.selbsthemmend).toBe(true);
  });

  it('nicht selbsthemmend bei α > 2ρ', () => {
    const steil = keil(1000, 30, 0.1);
    expect(steil.selbsthemmend).toBe(false);
    expect(steil.Floesen).toBeGreaterThan(0);
  });

  it('Zustand je nach Schiebekraft', () => {
    expect(keilZustand(k, 1100)).toBe('heben');
    expect(keilZustand(k, 500)).toBe('ruhe');
    const steil = keil(1000, 30, 0.1);
    expect(keilZustand(steil, 0)).toBe('sinken');
  });

  it('Wirkungsgrad liegt zwischen 0 und 1', () => {
    expect(k.eta).toBeGreaterThan(0);
    expect(k.eta).toBeLessThan(1);
  });
});

describe('seilreibung', () => {
  it('ohne Umschlingung oder ohne Reibung sind beide Seilkräfte gleich', () => {
    expect(seilreibungsFaktor(0.3, 0)).toBe(1);
    expect(seilreibungsFaktor(0, 180)).toBe(1);
  });

  it('Poller mit zwei Windungen (α = 720°, µ = 0,3)', () => {
    const s = seilreibung(5000, 0.3, 720);
    expect(s.faktor).toBeCloseTo(43.376, 2);
    expect(s.Fmin).toBeCloseTo(115.27, 1);
    expect(s.Fmax).toBeCloseTo(216881, -1);
  });

  it('Heben und Senken über eine feste Rolle (α = 135°, µ = 0,25)', () => {
    const s = seilreibung(1000, 0.25, 135);
    expect(s.Fmax).toBeCloseTo(1802.3, 1);
    expect(s.Fmin).toBeCloseTo(554.85, 1);
  });

  it('lehnt negative Werte ab', () => {
    expect(() => seilreibungsFaktor(-0.1, 90)).toThrow(RangeError);
  });
});

describe('bandbremse', () => {
  it('berechnet Bandkräfte und Bremsmoment', () => {
    const bb = bandbremse(200, 0.1, 0.4, 0.15, 0.3, 270);
    expect(bb.F2).toBeCloseTo(1000);
    expect(bb.F1).toBeCloseTo(4111.2, 1);
    expect(bb.MBr).toBeCloseTo(466.68, 1);
    expect(bb.MBrUmgekehrt).toBeCloseTo(113.51, 1);
  });

  it('bei umgekehrter Drehrichtung ist das Bremsmoment kleiner', () => {
    const bb = bandbremse(100, 0.2, 0.5, 0.2, 0.25, 200);
    expect(bb.MBrUmgekehrt).toBeLessThan(bb.MBr);
  });
});
