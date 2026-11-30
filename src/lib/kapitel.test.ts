import { describe, expect, it } from 'vitest';
import {
  entferneNummer,
  gruppiereNachJahrgang,
  nachbarn,
  zerlegeKapitelId,
  zerlegeUnterkapitelId,
  zerlegeZusatzId,
} from './kapitel';

describe('zerlegeKapitelId', () => {
  it('liest Fach und Kapitel aus dem Ordner', () => {
    expect(zerlegeKapitelId('technische-mechanik/03-analytische-methoden/kapitel')).toEqual({
      fach: 'technische-mechanik',
      kapitel: 'analytische-methoden',
    });
  });

  it('meldet falsch abgelegte Dateien verständlich', () => {
    expect(() => zerlegeKapitelId('technische-mechanik/kapitel')).toThrow(/erwarteten Ordner/);
  });
});

describe('zerlegeUnterkapitelId', () => {
  it('trennt Fach, Kapitel und Slug und entfernt die Nummern', () => {
    expect(zerlegeUnterkapitelId('technische-mechanik/03-analytische-methoden/06-einfeldtraeger')).toEqual({
      fach: 'technische-mechanik',
      kapitel: 'analytische-methoden',
      slug: 'einfeldtraeger',
    });
  });

  it('meldet Dateien ohne Kapitelordner', () => {
    expect(() => zerlegeUnterkapitelId('technische-mechanik/01-auflagerreaktionen')).toThrow(/erwarteten Ordner/);
  });
});

describe('zerlegeZusatzId', () => {
  it('liest Quiz-/Übungspfade ohne Nummern', () => {
    expect(zerlegeZusatzId('technische-mechanik/analytische-methoden/einfeldtraeger', 'Quiz')).toEqual({
      fach: 'technische-mechanik',
      kapitel: 'analytische-methoden',
      slug: 'einfeldtraeger',
    });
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
