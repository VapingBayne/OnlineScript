import { describe, expect, it } from 'vitest';
import { FAECHER_AT, SCHULTYPEN_AT, jahrgangZuSchulstufe, metadatenSchema, schultypenFuerStufe } from './metadaten';

describe('Metadaten', () => {
  it('Schultypen haben eindeutige Slugs und gültige Stufen', () => {
    const slugs = SCHULTYPEN_AT.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const t of SCHULTYPEN_AT) {
      expect(t.von).toBeGreaterThanOrEqual(1);
      expect(t.bis).toBeLessThanOrEqual(13);
      expect(t.von).toBeLessThanOrEqual(t.bis);
    }
  });

  it('Fächer haben eindeutige Slugs und verweisen nur auf bekannte Schultypen', () => {
    const slugs = FAECHER_AT.map((f) => f.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const typen = new Set(SCHULTYPEN_AT.map((t) => t.slug));
    for (const f of FAECHER_AT) for (const t of f.schultypen) expect(typen.has(t), `${f.slug}: ${t}`).toBe(true);
  });

  it('Volksschule umfasst die Schulstufen 1–4', () => {
    expect(schultypenFuerStufe(2).map((t) => t.slug)).toEqual(['volksschule']);
    expect(schultypenFuerStufe(13).map((t) => t.slug)).toContain('htl');
  });

  it('Jahrgang einer HTL → Schulstufe', () => {
    expect(jahrgangZuSchulstufe(1)).toBe(9);
    expect(jahrgangZuSchulstufe(5)).toBe(13);
    expect(() => jahrgangZuSchulstufe(6)).toThrow(RangeError);
  });

  it('prüft Schulstufen und setzt Standardwerte', () => {
    expect(metadatenSchema.safeParse({ schulstufen: [0] }).success).toBe(false);
    expect(metadatenSchema.safeParse({ schulstufen: [14] }).success).toBe(false);
    const m = metadatenSchema.parse({ schulstufen: [1, 2], schultypen: ['volksschule'] });
    expect(m.schlagworte).toEqual([]);
  });
});
