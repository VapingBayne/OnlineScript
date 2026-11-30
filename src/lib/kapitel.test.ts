import { describe, expect, it } from 'vitest';
import { entferneNummer, gruppiereNachJahrgang, nachbarn, zerlegeKapitelId } from './kapitel';

describe('zerlegeKapitelId', () => {
  it('trennt Fach und Slug und entfernt die Nummer', () => {
    expect(zerlegeKapitelId('technische-mechanik/01-auflagerreaktionen')).toEqual({
      fach: 'technische-mechanik',
      slug: 'auflagerreaktionen',
    });
  });

  it('meldet falsch abgelegte Dateien verständlich', () => {
    expect(() => zerlegeKapitelId('auflagerreaktionen')).toThrow(/erwarteten Ordner/);
  });
});

describe('entferneNummer', () => {
  it('lässt Namen ohne Nummer unverändert', () => {
    expect(entferneNummer('schrauben')).toBe('schrauben');
    expect(entferneNummer('12-schrauben-2')).toBe('schrauben-2');
  });
});

describe('gruppiereNachJahrgang', () => {
  it('gruppiert und sortiert', () => {
    const kapitel = [
      { jahrgang: 2, nummer: 2, n: 'c' },
      { jahrgang: 1, nummer: 5, n: 'b' },
      { jahrgang: 2, nummer: 1, n: 'd' },
      { jahrgang: 1, nummer: 1, n: 'a' },
    ];
    const gruppen = gruppiereNachJahrgang(kapitel, (k) => k);
    expect(gruppen.map((g) => g.jahrgang)).toEqual([1, 2]);
    expect(gruppen.map((g) => g.kapitel.map((k) => k.n))).toEqual([
      ['a', 'b'],
      ['d', 'c'],
    ]);
  });
});

describe('nachbarn', () => {
  it('liefert Vorgänger und Nachfolger', () => {
    expect(nachbarn(['a', 'b', 'c'], 1)).toEqual({ vorher: 'a', nachher: 'c' });
    expect(nachbarn(['a', 'b', 'c'], 0)).toEqual({ vorher: undefined, nachher: 'b' });
    expect(nachbarn(['a'], 0)).toEqual({ vorher: undefined, nachher: undefined });
  });
});
