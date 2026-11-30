import { describe, expect, it } from 'vitest';
import { auflagerkraefte, biegemoment } from './einfeldtraeger';

describe('auflagerkraefte', () => {
  it('teilt eine Last in Trägermitte gleichmäßig auf', () => {
    const { F_A, F_B } = auflagerkraefte(6, [{ F: 12, a: 3 }]);
    expect(F_A).toBeCloseTo(6);
    expect(F_B).toBeCloseTo(6);
  });

  it('berechnet eine außermittige Last richtig', () => {
    const { F_A, F_B } = auflagerkraefte(5, [{ F: 8, a: 2 }]);
    expect(F_A).toBeCloseTo(4.8);
    expect(F_B).toBeCloseTo(3.2);
  });

  it('leitet eine Last direkt über dem Lager vollständig in dieses Lager', () => {
    expect(auflagerkraefte(4, [{ F: 10, a: 0 }])).toEqual({ F_A: 10, F_B: 0 });
    expect(auflagerkraefte(4, [{ F: 10, a: 4 }])).toEqual({ F_A: 0, F_B: 10 });
  });

  it('überlagert mehrere Einzellasten', () => {
    const { F_A, F_B } = auflagerkraefte(6, [
      { F: 10, a: 1.5 },
      { F: 6, a: 4 },
    ]);
    expect(F_B).toBeCloseTo(6.5);
    expect(F_A).toBeCloseTo(9.5);
  });

  it('erfüllt immer ΣF_y = 0', () => {
    const lasten = [
      { F: 3.7, a: 0.4 },
      { F: 11.2, a: 2.9 },
      { F: 0.8, a: 3.6 },
    ];
    const { F_A, F_B } = auflagerkraefte(3.8, lasten);
    expect(F_A + F_B).toBeCloseTo(3.7 + 11.2 + 0.8);
  });

  it('liefert 0 ohne Lasten', () => {
    expect(auflagerkraefte(5, [])).toEqual({ F_A: 0, F_B: 0 });
  });

  it('lehnt ungültige Eingaben ab', () => {
    expect(() => auflagerkraefte(0, [])).toThrow(RangeError);
    expect(() => auflagerkraefte(-2, [])).toThrow(RangeError);
    expect(() => auflagerkraefte(5, [{ F: 1, a: 6 }])).toThrow(RangeError);
    expect(() => auflagerkraefte(5, [{ F: 1, a: -0.1 }])).toThrow(RangeError);
    expect(() => auflagerkraefte(5, [{ F: Number.NaN, a: 1 }])).toThrow(RangeError);
  });
});

describe('biegemoment', () => {
  it('ist an den Lagern null', () => {
    const lasten = [{ F: 8, a: 2 }];
    expect(biegemoment(5, lasten, 0)).toBeCloseTo(0);
    expect(biegemoment(5, lasten, 5)).toBeCloseTo(0);
  });

  it('ist unter der Einzellast maximal: M = F_A · a', () => {
    expect(biegemoment(5, [{ F: 8, a: 2 }], 2)).toBeCloseTo(9.6);
  });
});
