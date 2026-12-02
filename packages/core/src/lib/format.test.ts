import { describe, expect, it } from 'vitest';
import { formatZahl, parseZahl, zahlLatex } from './format';

describe('formatZahl', () => {
  it('verwendet das Dezimalkomma', () => {
    expect(formatZahl(4.8)).toBe('4,8');
    expect(formatZahl(3.3333)).toBe('3,33');
  });

  it('beachtet Mindeststellen', () => {
    expect(formatZahl(5, 2, 2)).toBe('5,00');
  });

  it('zeigt kein „-0“', () => {
    expect(formatZahl(-0.0001)).toBe('0');
  });
});

describe('zahlLatex', () => {
  it('setzt das Komma ohne Abstand', () => {
    expect(zahlLatex(4.8)).toBe('4{,}8');
  });

  it('trennt Tausender mit schmalem Abstand', () => {
    expect(zahlLatex(12345.5, 1)).toBe('12\\,345{,}5');
  });
});

describe('parseZahl', () => {
  it('akzeptiert Komma und Punkt', () => {
    expect(parseZahl('4,8')).toBe(4.8);
    expect(parseZahl('4.8')).toBe(4.8);
    expect(parseZahl(' -2,5 ')).toBe(-2.5);
  });

  it('akzeptiert Tausenderpunkte in Kombination mit Komma', () => {
    expect(parseZahl('1.234,5')).toBe(1234.5);
  });

  it('akzeptiert Leerzeichen als Tausendertrennung', () => {
    expect(parseZahl('12 000')).toBe(12000);
  });

  it('liefert null bei ungültiger Eingabe', () => {
    expect(parseZahl('')).toBeNull();
    expect(parseZahl('abc')).toBeNull();
    expect(parseZahl('4,8 kN')).toBeNull();
    expect(parseZahl('1,2,3')).toBeNull();
  });
});
