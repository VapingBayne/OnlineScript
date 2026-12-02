import { describe, expect, it } from 'vitest';
import { blockDiff, zeilenDiff } from './diff';

describe('zeilenDiff', () => {
  it('erkennt gleiche, neue und entfernte Zeilen', () => {
    expect(zeilenDiff('a\nb\nc', 'a\nx\nc')).toEqual([
      { art: 'gleich', text: 'a' },
      { art: 'weg', text: 'b' },
      { art: 'neu', text: 'x' },
      { art: 'gleich', text: 'c' },
    ]);
  });
  it('leerer alter Text: alles neu', () => {
    expect(zeilenDiff('', 'a')).toEqual([{ art: 'neu', text: 'a' }]);
  });
});

describe('blockDiff', () => {
  const b = (id: string, t = id) => ({ id, t });
  it('ordnet Blöcke über die ID zu', () => {
    const d = blockDiff([b('1'), b('2'), b('3')], [b('1'), b('3', 'geändert'), b('4')]);
    expect(d.map((x) => `${x.art}:${(x.neu ?? x.alt)!.id}`)).toEqual(['gleich:1', 'weg:2', 'geaendert:3', 'neu:4']);
  });
  it('erste Version: alle Blöcke neu', () => {
    expect(blockDiff([], [b('1'), b('2')]).every((x) => x.art === 'neu')).toBe(true);
  });
  it('alles entfernt', () => {
    expect(blockDiff([b('1')], []).map((x) => x.art)).toEqual(['weg']);
  });
});
