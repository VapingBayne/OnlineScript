import { describe, expect, it } from 'vitest';
import { bloeckeSchema, blockSchema } from './bloecke';

describe('Block-Schema', () => {
  it('akzeptiert einen typischen Baustein', () => {
    const r = bloeckeSchema.safeParse([
      { id: 'b1', typ: 'text', markdown: 'Gleichgewicht: $\\sum F_y = 0$' },
      { id: 'b2', typ: 'merksatz', markdown: 'Wichtig!' },
      { id: 'b3', typ: 'beispiel', titel: 'Träger', markdown: 'Rechnung …' },
      { id: 'b4', typ: 'abbildung', beschreibung: 'Träger auf zwei Lagern', medium: '/bilder/x.png' },
      { id: 'b5', typ: 'simulation', name: 'Balkenlager', props: { laenge: 6, last: 10 } },
      { id: 'b6', typ: 'download', medium: '/downloads/blatt.pdf', titel: 'Arbeitsblatt' },
    ]);
    expect(r.success).toBe(true);
  });

  it('setzt pruefen standardmäßig auf false', () => {
    const b = blockSchema.parse({ id: 'a', typ: 'abbildung', beschreibung: 'Skizze eines Bolzens' });
    expect(b.typ === 'abbildung' && b.pruefen).toBe(false);
  });

  it('verlangt einen Alternativtext bei Abbildungen', () => {
    expect(blockSchema.safeParse({ id: 'a', typ: 'abbildung', beschreibung: '' }).success).toBe(false);
  });

  it('prüft die Props einer Simulation gegen die Registry', () => {
    const r = blockSchema.safeParse({ id: 's', typ: 'simulation', name: 'Balkenlager', props: { laenge: 999 } });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]!.path).toEqual(['props', 'laenge']);
  });

  it('lehnt unbekannte Simulationen ab', () => {
    expect(blockSchema.safeParse({ id: 's', typ: 'simulation', name: 'Gibtsnicht', props: {} }).success).toBe(false);
  });

  it('meldet doppelte Block-IDs', () => {
    const r = bloeckeSchema.safeParse([
      { id: 'x', typ: 'text', markdown: 'a' },
      { id: 'x', typ: 'text', markdown: 'b' },
    ]);
    expect(r.success).toBe(false);
  });
});
