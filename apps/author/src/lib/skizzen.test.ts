import { describe, expect, it } from 'vitest';
import { mitUnterordnern, ordnerBaum, ordnerOptionen, ordnerPfad, type Ordner } from './skizzen';

const liste: Ordner[] = [
  { id: 'm', name: 'Mechanik', eltern_id: null },
  { id: 's', name: 'Statik', eltern_id: 'm' },
  { id: 'r', name: 'Reibung', eltern_id: 'm' },
  { id: 'l', name: 'Lager', eltern_id: 's' },
  { id: 'e', name: 'Elektrotechnik', eltern_id: null },
];

describe('Skizzen-Ordner', () => {
  it('baut einen alphabetisch sortierten Baum', () => {
    const baum = ordnerBaum(liste);
    expect(baum.map((k) => k.name)).toEqual(['Elektrotechnik', 'Mechanik']);
    expect(baum[1]!.kinder.map((k) => k.name)).toEqual(['Reibung', 'Statik']);
    expect(baum[1]!.kinder[1]!.kinder[0]!.name).toBe('Lager');
  });

  it('liefert den Pfad für die Brotkrumen', () => {
    expect(ordnerPfad(liste, 'l').map((o) => o.name)).toEqual(['Mechanik', 'Statik', 'Lager']);
    expect(ordnerPfad(liste, null)).toEqual([]);
  });

  it('findet alle Unterordner', () => {
    expect([...mitUnterordnern(liste, 'm')].sort()).toEqual(['l', 'm', 'r', 's']);
  });

  it('lässt beim Verschieben den Ordner selbst und seine Unterordner aus', () => {
    const optionen = ordnerOptionen(liste, 's').map((o) => o.id);
    expect(optionen).toEqual(['e', 'm', 'r']);
  });
});
