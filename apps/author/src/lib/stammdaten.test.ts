import { describe, expect, it } from 'vitest';
import { fachPasst, teileFaecher, type Fach } from './stammdaten';

const fach = (slug: string, schultypen: string[], aktiv = true): Fach => ({ slug, titel: slug, schultypen, aktiv });

const FAECHER = [
  fach('mechanik', ['htl', 'fachschule']),
  fach('deutsch', []),
  fach('sachunterricht', ['volksschule']),
  fach('alt', ['htl'], false),
];

describe('fachPasst', () => {
  it('passt bei gemeinsamem Schultyp', () => {
    expect(fachPasst(fach('x', ['htl', 'hak']), ['htl'])).toBe(true);
    expect(fachPasst(fach('x', ['volksschule']), ['htl'])).toBe(false);
  });

  it('Fach ohne Schultypen passt überall, Lehrkraft ohne Schultypen sieht alles', () => {
    expect(fachPasst(fach('x', []), ['htl'])).toBe(true);
    expect(fachPasst(fach('x', ['volksschule']), [])).toBe(true);
  });
});

describe('teileFaecher', () => {
  it('trennt passende und weitere Fächer, ausgeblendete fallen weg', () => {
    const { passend, weitere } = teileFaecher(FAECHER, ['htl']);
    expect(passend.map((f) => f.slug)).toEqual(['mechanik', 'deutsch']);
    expect(weitere.map((f) => f.slug)).toEqual(['sachunterricht']);
  });

  it('ohne eigene Schultypen sind alle aktiven Fächer passend', () => {
    const { passend, weitere } = teileFaecher(FAECHER, []);
    expect(passend.map((f) => f.slug)).toEqual(['mechanik', 'deutsch', 'sachunterricht']);
    expect(weitere).toEqual([]);
  });

  it('das gewählte Fach bleibt sichtbar, auch wenn es nicht passt oder ausgeblendet ist', () => {
    expect(teileFaecher(FAECHER, ['htl'], 'sachunterricht').passend.map((f) => f.slug)).toContain('sachunterricht');
    expect(teileFaecher(FAECHER, ['htl'], 'alt').passend.map((f) => f.slug)).toContain('alt');
  });
});
