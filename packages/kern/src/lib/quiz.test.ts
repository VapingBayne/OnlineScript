import { describe, expect, it } from 'vitest';
import {
  bewerteFrage,
  bewerteQuiz,
  imToleranzbereich,
  istBeantwortet,
  mische,
  type Frage,
} from './quiz';

const einfach: Frage = { typ: 'einfachauswahl', frage: 'x', antworten: ['a', 'b', 'c'], richtig: 1 };
const mehrfach: Frage = { typ: 'mehrfachauswahl', frage: 'x', antworten: ['a', 'b', 'c', 'd'], richtig: [0, 2] };
const zahl: Frage = { typ: 'zahl', frage: 'x', richtig: 6, toleranz: 0.01, einheit: 'kN' };
const wahrfalsch: Frage = { typ: 'wahrfalsch', frage: 'x', richtig: false };
const zuordnung: Frage = {
  typ: 'zuordnung',
  frage: 'x',
  paare: [
    { links: 'A', rechts: '1' },
    { links: 'B', rechts: '2' },
    { links: 'C', rechts: '3' },
  ],
};

describe('imToleranzbereich', () => {
  it('prüft relativ zum Sollwert', () => {
    expect(imToleranzbereich(6.05, 6, 0.01)).toBe(true);
    expect(imToleranzbereich(6.07, 6, 0.01)).toBe(false);
    expect(imToleranzbereich(-6.05, -6, 0.01)).toBe(true);
  });

  it('prüft beim Sollwert 0 absolut', () => {
    expect(imToleranzbereich(0.005, 0, 0.01)).toBe(true);
    expect(imToleranzbereich(0.02, 0, 0.01)).toBe(false);
  });
});

describe('bewerteFrage', () => {
  it('Einfachauswahl', () => {
    expect(bewerteFrage(einfach, 1).richtig).toBe(true);
    expect(bewerteFrage(einfach, 0).richtig).toBe(false);
    expect(bewerteFrage(einfach, null).beantwortet).toBe(false);
  });

  it('Mehrfachauswahl verlangt genau die richtigen Antworten', () => {
    expect(bewerteFrage(mehrfach, [2, 0]).richtig).toBe(true);
    expect(bewerteFrage(mehrfach, [0]).richtig).toBe(false);
    expect(bewerteFrage(mehrfach, [0, 1, 2]).richtig).toBe(false);
    expect(bewerteFrage(mehrfach, []).beantwortet).toBe(false);
  });

  it('Zahl akzeptiert Komma und Toleranz', () => {
    expect(bewerteFrage(zahl, '6').richtig).toBe(true);
    expect(bewerteFrage(zahl, '6,04').richtig).toBe(true);
    expect(bewerteFrage(zahl, '6.04').richtig).toBe(true);
    expect(bewerteFrage(zahl, 6).richtig).toBe(true);
    expect(bewerteFrage(zahl, '6,2').richtig).toBe(false);
    expect(bewerteFrage(zahl, 'sechs').beantwortet).toBe(false);
  });

  it('Zahl ohne Toleranzangabe verwendet 1 %', () => {
    const f: Frage = { typ: 'zahl', frage: 'x', richtig: 100 };
    expect(bewerteFrage(f, '100,9').richtig).toBe(true);
    expect(bewerteFrage(f, '101,1').richtig).toBe(false);
  });

  it('Wahr/Falsch', () => {
    expect(bewerteFrage(wahrfalsch, false).richtig).toBe(true);
    expect(bewerteFrage(wahrfalsch, true).richtig).toBe(false);
    expect(bewerteFrage(wahrfalsch, 'false').beantwortet).toBe(false);
  });

  it('Zuordnung', () => {
    expect(bewerteFrage(zuordnung, [0, 1, 2]).richtig).toBe(true);
    expect(bewerteFrage(zuordnung, [1, 0, 2]).richtig).toBe(false);
    expect(istBeantwortet(zuordnung, [0, null, 2])).toBe(false);
  });

  it('vergibt die eingestellte Punktezahl', () => {
    const f: Frage = { ...einfach, punkte: 3 };
    expect(bewerteFrage(f, 1)).toEqual({ beantwortet: true, richtig: true, punkte: 3, maxPunkte: 3 });
    expect(bewerteFrage(f, 2).punkte).toBe(0);
  });
});

describe('bewerteQuiz', () => {
  const quiz = { bestehensgrenze: 0.7, fragen: [einfach, mehrfach, zahl, wahrfalsch, zuordnung] };

  it('zählt Punkte und prüft die Bestehensgrenze', () => {
    const alleRichtig = bewerteQuiz(quiz, [1, [0, 2], '6', false, [0, 1, 2]]);
    expect(alleRichtig).toMatchObject({ punkte: 5, maxPunkte: 5, anteil: 1, bestanden: true });

    const vierRichtig = bewerteQuiz(quiz, [1, [0, 2], '6', false, null]);
    expect(vierRichtig.anteil).toBeCloseTo(0.8);
    expect(vierRichtig.bestanden).toBe(true);

    const dreiRichtig = bewerteQuiz(quiz, [1, [0], '6', false, null]);
    expect(dreiRichtig.bestanden).toBe(false);
  });

  it('besteht genau an der Grenze', () => {
    const q = { bestehensgrenze: 0.6, fragen: [einfach, mehrfach, zahl, wahrfalsch, zuordnung] };
    expect(bewerteQuiz(q, [1, [0, 2], '6', true, null]).bestanden).toBe(true);
  });

  it('kommt mit fehlenden Antworten zurecht', () => {
    expect(bewerteQuiz(quiz, []).punkte).toBe(0);
  });
});

describe('mische', () => {
  it('behält alle Elemente und verändert das Original nicht', () => {
    const original = [1, 2, 3, 4, 5];
    const gemischt = mische(original);
    expect([...gemischt].sort()).toEqual(original);
    expect(original).toEqual([1, 2, 3, 4, 5]);
  });

  it('ist mit fester Zufallsquelle reproduzierbar', () => {
    const zufall = () => 0;
    expect(mische([1, 2, 3, 4], zufall)).toEqual([2, 3, 4, 1]);
  });
});
