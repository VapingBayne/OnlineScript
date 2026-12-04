import { describe, expect, it } from 'vitest';
import { dateinameBereinigen, UNTERLAGEN_MAX_GROESSE, unterlageAusFormular, unterlagePruefen, type UnterlageDaten } from './unterlagen';

const pdf = (name = 'skript.pdf', groesse = 1000, typ = 'application/pdf') =>
  new File([new Uint8Array(groesse)], name, { type: typ });

const gueltig = (anders: Partial<UnterlageDaten> = {}): UnterlageDaten => ({
  datei: pdf(),
  titel: 'Skript Fertigungstechnik',
  fach: 'maschinenelemente',
  urheberId: '',
  urheberName: 'Maria Muster',
  kursId: '',
  einverstaendnis: true,
  notiz: '',
  ...anders,
});

describe('unterlagePruefen', () => {
  it('akzeptiert vollständige Angaben', () => {
    expect(unterlagePruefen(gueltig())).toBeNull();
    expect(unterlagePruefen(gueltig({ urheberId: 'abc', urheberName: '' }))).toBeNull();
  });

  it('verlangt ein PDF bis 50 MB', () => {
    expect(unterlagePruefen(gueltig({ datei: null }))).toMatch(/PDF/);
    expect(unterlagePruefen(gueltig({ datei: pdf('bild.png', 10, 'image/png') }))).toMatch(/PDF/);
    expect(unterlagePruefen(gueltig({ datei: pdf('x.pdf', UNTERLAGEN_MAX_GROESSE + 1) }))).toMatch(/50 MB/);
    // manche Browser schicken PDFs ohne Typ
    expect(unterlagePruefen(gueltig({ datei: pdf('Skript.PDF', 10, '') }))).toBeNull();
  });

  it('verlangt Urheber:in, Einverständnis und ein Fach für einen neuen Kurs', () => {
    expect(unterlagePruefen(gueltig({ urheberName: '' }))).toMatch(/Urheber/);
    expect(unterlagePruefen(gueltig({ einverstaendnis: false }))).toMatch(/einverstanden/);
    expect(unterlagePruefen(gueltig({ fach: '' }))).toMatch(/Fach/);
    expect(unterlagePruefen(gueltig({ fach: '', kursId: 'kurs-1' }))).toBeNull();
  });
});

describe('unterlageAusFormular', () => {
  it('liest und trimmt die Felder', () => {
    const form = new FormData();
    form.set('datei', pdf());
    form.set('titel', '  Skript  ');
    form.set('urheber_name', ' Maria ');
    form.set('einverstaendnis', 'ja');
    const d = unterlageAusFormular(form);
    expect(d.titel).toBe('Skript');
    expect(d.urheberName).toBe('Maria');
    expect(d.einverstaendnis).toBe(true);
    expect(d.datei?.name).toBe('skript.pdf');
  });
});

describe('dateinameBereinigen', () => {
  it('entfernt Pfade, Umlaute und Sonderzeichen', () => {
    expect(dateinameBereinigen('C:\\Users\\x\\Übungen Kap. 3.pdf')).toBe('Ubungen_Kap._3.pdf');
    expect(dateinameBereinigen('../../geheim.pdf')).toBe('geheim.pdf');
    expect(dateinameBereinigen('...pdf')).toBe('pdf.pdf');
    expect(dateinameBereinigen('skript')).toBe('skript.pdf');
  });
});
