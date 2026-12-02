import { describe, expect, it } from 'vitest';
import {
  aequivalenteLast,
  bolzen,
  bolzenDurchmesser,
  dMinBiegung,
  dMinTorsion,
  federarbeit,
  federParallel,
  federSerie,
  kritischeDrehzahl,
  lebensdauer,
  nachgiebigkeit,
  niet,
  passfeder,
  passung,
  radpaar,
  stirnrad,
  tragzahlErforderlich,
  vergleichsmoment,
  verspannung,
} from './berechnung';

describe('passung', () => {
  it('Ø25 H7/g6 ist eine Spielpassung', () => {
    const p = passung(25, 21, 0, -7, -20);
    expect(p.art).toBe('Spielpassung');
    expect(p.Sg).toBe(41);
    expect(p.Sk).toBe(7);
    expect(p.Tp).toBe(34);
    expect(p.GoB).toBeCloseTo(25.021, 6);
    expect(p.GuW).toBeCloseTo(24.98, 6);
  });

  it('Ø25 H7/k6 ist eine Übergangspassung', () => {
    const p = passung(25, 21, 0, 15, 2);
    expect(p.art).toBe('Übergangspassung');
    expect(p.Sg).toBe(19);
    expect(p.Sk).toBe(-15);
  });

  it('Ø25 H7/s6 ist eine Übermaßpassung', () => {
    const p = passung(25, 21, 0, 48, 35);
    expect(p.art).toBe('Übermaßpassung');
    expect(-p.Sk).toBe(48); // Höchstübermaß
    expect(-p.Sg).toBe(14); // Mindestübermaß
  });

  it('Skript-Beispiel Ø15 h5/N6 ist eine Übermaßpassung', () => {
    const p = passung(15, -9, -20, 0, -8);
    expect(p.art).toBe('Übermaßpassung');
    expect(p.GoB).toBeCloseTo(14.991, 6);
    expect(p.GuW).toBeCloseTo(14.992, 6);
  });

  it('lehnt vertauschte Abmaße ab', () => {
    expect(() => passung(25, 0, 21, 0, -13)).toThrow(RangeError);
  });
});

describe('bolzen', () => {
  it('Einbaufälle bei F = 12 kN, d = 16, t_S = 16, t_G = 8', () => {
    const f1 = bolzen(12000, 16, 16, 8, 1);
    expect(f1.Mb).toBe(48000);
    expect(f1.sigmaB).toBeCloseTo(117.19, 2);
    expect(f1.tauMax).toBeCloseTo(39.79, 2);
    expect(f1.pS).toBeCloseTo(46.875, 3);
    expect(f1.pG).toBeCloseTo(46.875, 3);
    expect(bolzen(12000, 16, 16, 8, 2).Mb).toBe(24000);
    expect(bolzen(12000, 16, 16, 8, 3).Mb).toBe(24000);
  });

  it('Bemessungsgleichung', () => {
    expect(bolzenDurchmesser(1.6, 1.2, 10000, 120)).toBeCloseTo(16, 6);
  });
});

describe('niet', () => {
  it('zwei Niete d = 13 mm, einschnittig, t = 8 mm, F = 20 kN', () => {
    const n = niet(20000, 13, 2, 1, 8);
    expect(n.tauA).toBeCloseTo(75.34, 2);
    expect(n.sigmaL).toBeCloseTo(96.15, 2);
  });
});

describe('verspannung', () => {
  it('Φ = 0,25 bei δ_S = 3·δ_T', () => {
    const v = verspannung(20000, 8000, 3e-6, 1e-6);
    expect(v.phi).toBeCloseTo(0.25, 9);
    expect(v.FBS).toBeCloseTo(2000, 6);
    expect(v.FBT).toBeCloseTo(6000, 6);
    expect(v.FKl).toBeCloseTo(14000, 6);
    expect(v.FSges).toBeCloseTo(22000, 6);
    expect(v.fS).toBeCloseTo(0.06, 9);
  });

  it('Nachgiebigkeit eines Stabes', () => {
    expect(nachgiebigkeit(40, 210000, 58)).toBeCloseTo(3.284e-6, 9);
  });
});

describe('Federn', () => {
  it('Parallel- und Serienschaltung', () => {
    expect(federParallel(10, 20)).toBe(30);
    expect(federSerie(10, 20)).toBeCloseTo(6.667, 3);
    expect(federSerie(2, 3, 6)).toBeCloseTo(1, 9);
    expect(federarbeit(20, 30)).toBe(9000);
  });
});

describe('Wellen', () => {
  it('Vergleichsmoment und Entwurfsdurchmesser', () => {
    const Mv = vergleichsmoment(150000, 200000, 0.7);
    expect(Mv).toBeCloseTo(192873, 0);
    expect(dMinBiegung(Mv, 60)).toBeCloseTo(31.99, 2);
    expect(dMinTorsion(200000, 30)).toBeCloseTo(32.38, 2);
  });

  it('biegekritische Drehzahl', () => {
    expect(kritischeDrehzahl(0.1)).toBeCloseTo(2991.5, 1);
  });
});

describe('passfeder', () => {
  it('Form A, M_t = 150 N·m, d = 35 mm', () => {
    const p = passfeder(150000, 1.25, 35, 10, 8, 5, 45);
    expect(p.Fu).toBeCloseTo(10714.3, 1);
    expect(p.lt).toBe(35);
    expect(p.tau).toBeCloseTo(30.61, 2);
    expect(p.pWelle).toBeCloseTo(61.22, 2);
    expect(p.pNabe).toBeCloseTo(102.04, 2);
  });

  it('zwei Passfedern tragen nur 1,5-fach', () => {
    const eine = passfeder(150000, 1.25, 35, 10, 8, 5, 45, 1);
    const zwei = passfeder(150000, 1.25, 35, 10, 8, 5, 45, 2);
    expect(eine.pNabe / zwei.pNabe).toBeCloseTo(1.5, 9);
  });
});

describe('Wälzlager', () => {
  it('Rillenkugellager C = 19,5 kN, P = 2 kN, n = 1500/min', () => {
    const l = lebensdauer(19.5, 2, 3, 1500);
    expect(l.L10).toBeCloseTo(926.86, 2);
    expect(l.L10h).toBeCloseTo(10298, 0);
  });

  it('erforderliche Tragzahl ist die Umkehrung', () => {
    const C = tragzahlErforderlich(2, 10298.4375, 1500, 3);
    expect(C).toBeCloseTo(19.5, 6);
  });

  it('äquivalente Last', () => {
    expect(aequivalenteLast(3, 1, 0.56, 1.8)).toBeCloseTo(3.48, 9);
  });
});

describe('Zahnräder', () => {
  it('Stirnrad m = 3, z = 20', () => {
    const r = stirnrad(3, 20);
    expect(r.d).toBe(60);
    expect(r.da).toBe(66);
    expect(r.df).toBeCloseTo(52.5, 9);
    expect(r.h).toBeCloseTo(6.75, 9);
    expect(r.p).toBeCloseTo(9.4248, 4);
  });

  it('Radpaar m = 2, z₁ = 18, z₂ = 54, n₁ = 1500/min', () => {
    const p = radpaar(2, 18, 54, 1500);
    expect(p.i).toBe(3);
    expect(p.a).toBe(72);
    expect(p.n2).toBe(500);
    expect(p.v).toBeCloseTo(2.8274, 4);
  });

  it('ungültige Eingaben werden abgefangen', () => {
    expect(() => stirnrad(0, 20)).toThrow(RangeError);
  });
});
