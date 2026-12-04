import { describe, expect, it } from 'vitest';
import { einrasten, rasten, winkelRasten, drehen, type P } from './geometry';
import { formel, griechisch } from './svg-parts';
import { SYMBOLE, symbolDef, vollstaendig } from './registry';
import { elementAnker, elementGrenzen, elementSvg, skizzeSvg } from './render';
import { skizzeLesen, skizzeSchema } from './schema';
import { drehenElemente, duplizieren, imRahmen, neuesElement, normWinkel, spiegelnElemente } from './edit';
import type { SkizzenElement } from './types';

describe('Geometrie', () => {
  it('rastet am Raster ein', () => {
    expect(rasten([14, 26], 10)).toEqual([10, 30]);
  });
  it('bevorzugt Punkte vor Kanten', () => {
    const ziele = { punkte: [[100, 100]] as P[], kanten: [[[0, 104], [200, 104]]] as [P, P][] };
    expect(einrasten([103, 103], ziele, 8)).toEqual([100, 100]);
    expect(einrasten([50, 101], ziele, 8)).toEqual([50, 104]);
    expect(einrasten([50, 150], ziele, 8)).toBeNull();
  });
  it('rastet Winkel in 15°-Schritten und die Länge am Raster ein', () => {
    expect(winkelRasten([0, 0], [98, 3], 15, 10)).toEqual([100, 0]);
    const p = winkelRasten([0, 0], [70, -72], 15, 10);
    expect(Math.atan2(-p[1], p[0]) * (180 / Math.PI)).toBeCloseTo(45);
  });
  it('dreht im Uhrzeigersinn (Bildschirm)', () => {
    const p = drehen([10, 0], [0, 0], 90);
    expect(p[0]).toBeCloseTo(0);
    expect(p[1]).toBeCloseTo(10);
  });
});

describe('Formelzeichen', () => {
  it('setzt Index tief und das Zeichen kursiv', () => {
    const { inhalt } = formel('F_A', 15);
    expect(inhalt).toBe('<tspan font-style="italic">F</tspan><tspan font-size="11" dy="5">A</tspan>');
  });
  it('setzt Einheiten nach Zahlen aufrecht und hebt die Tiefstellung wieder auf', () => {
    const { inhalt } = formel('F_A = 4,8 kN', 15);
    expect(inhalt).toContain('<tspan dy="-5"> </tspan>');
    expect(inhalt).toContain('kN');
    expect(inhalt).not.toContain('italic">kN');
    expect(formel('l = 5 m', 15).inhalt).not.toContain('italic">m');
  });
  it('kennt Indizes in Klammern und griechische Buchstaben', () => {
    expect(formel('\\sigma_{zul}', 15).inhalt).toContain('>σ</tspan><tspan font-size="11" dy="5">zul</tspan>');
    expect(griechisch('\\alpha + \\unbekannt')).toBe('α + \\unbekannt');
  });
  it('maskiert HTML', () => {
    expect(formel('<script>', 15).inhalt).toBe('&lt;script&gt;');
  });
});

describe('Symbole', () => {
  it('haben eindeutige Typen und gültige Standardwerte', () => {
    const typen = SYMBOLE.map((s) => s.typ);
    expect(new Set(typen).size).toBe(typen.length);
    for (const s of SYMBOLE) {
      expect(s.punkte === 'n' ? s.start.length >= (s.minPunkte ?? 3) : s.start.length === s.punkte, s.typ).toBe(true);
    }
  });

  it.each(SYMBOLE.map((s) => s.typ))('%s lässt sich zeichnen (ohne NaN, mit Rechteck und Ankern)', (typ) => {
    const el = neuesElement(typ, [200, 200]);
    const svg = elementSvg(el);
    expect(svg.length).toBeGreaterThan(10);
    expect(svg).not.toMatch(/NaN|undefined|Infinity/);
    const b = elementGrenzen(el)!;
    expect(b.x2).toBeGreaterThan(b.x1);
    expect(b.y2).toBeGreaterThan(b.y1);
    expect(elementAnker(el).length).toBeGreaterThan(0);
  });

  it('ersetzt ungültige Eigenschaften durch den Standard', () => {
    const def = symbolDef('balken')!;
    expect(vollstaendig(def, { hoehe: 9999, fuellung: 'lila' })).toEqual({ hoehe: 12, fuellung: 'grau' });
  });

  it('Lager werden um den Bezugspunkt gedreht', () => {
    const el = neuesElement('festlager', [100, 100]);
    expect(elementSvg({ ...el, drehung: 90 })).toContain('translate(100 100) rotate(90)');
    const b = elementGrenzen({ ...el, drehung: 90 })!;
    // nach 90° liegt der Boden links vom Punkt
    expect(b.x1).toBeLessThan(80);
    expect(b.x2).toBeLessThanOrEqual(105);
  });
});

describe('Grundformen und Beschriftung', () => {
  it('Kartoffel ist eine geschlossene, glatte Kurve mit Bezeichnung in der Mitte', () => {
    const el = neuesElement('kartoffel', [100, 100]);
    const svg = elementSvg(el);
    expect(svg).toMatch(/<path d="M [^"]+ C [^"]+ Z"/);
    expect(svg).toMatch(/<text x="100" y="100"[^>]*><tspan font-style="italic">m<\/tspan>/);
    const b = elementGrenzen(el)!;
    expect(b.x2 - b.x1).toBeGreaterThan(90);
    expect(b.x2 - b.x1).toBeLessThan(115);
  });
  it('Linienzug ist offen und braucht nur zwei Punkte', () => {
    const el = { ...neuesElement('linienzug', [0, 0]), punkte: [[0, 0], [50, 0]] as P[] };
    expect(skizzeSchema.safeParse({ version: 1, elemente: [el] }).success).toBe(true);
    expect(elementSvg(el)).toContain('<polyline points="0,0 50,0"');
    const vieleck = { ...neuesElement('polygon', [0, 0]), punkte: [[0, 0], [50, 0]] as P[] };
    expect(skizzeSchema.safeParse({ version: 1, elemente: [vieleck] }).success).toBe(false);
  });
  it('Koordinatensystem: Achsen drehen mit, Beschriftung bleibt aufrecht', () => {
    const el = { ...neuesElement('koordinatensystem', [0, 0]), drehung: 90 };
    const svg = elementSvg(el);
    expect(svg).toContain('rotate(90)');
    // x-Achse zeigt nach unten → Beschriftung „x“ unterhalb, nicht gedreht
    expect(svg).toMatch(/<text x="0" y="92"[^>]*><tspan font-style="italic">x<\/tspan>/);
  });
});

describe('Elektrotechnik', () => {
  it('Leitungen verlaufen rechtwinklig über einen Eckpunkt', () => {
    const el = { ...neuesElement('leitung', [0, 0]), punkte: [[0, 0], [100, 50]] as P[] };
    expect(elementSvg(el)).toContain('points="0,0 100,0 100,50"');
    expect(elementSvg({ ...el, props: { zuerst: 'senkrecht' } })).toContain('points="0,0 0,50 100,50"');
    expect(elementAnker(el)).toContainEqual([100, 0]);
  });
  it('Zweipole: Anschlüsse sind die Griffpunkte, Wert erscheint in der Beschriftung', () => {
    const el = neuesElement('widerstand', [100, 100]);
    el.props = { ...el.props, wert: '100 \\Omega' };
    expect(elementAnker(el)).toEqual([[60, 100], [140, 100], [100, 100]]);
    expect(elementSvg(el)).toContain('100 Ω');
  });
  it('Messgeräte zeigen den Buchstaben aufrecht, auch senkrecht eingebaut', () => {
    const el = { ...neuesElement('voltmeter', [0, 0]), punkte: [[0, 0], [0, 80]] as P[] };
    const svg = elementSvg(el);
    expect(svg).toContain('rotate(90)');
    expect(svg).toMatch(/<text x="0" y="40"[^>]*>V<\/text>/);
  });
});

describe('Bauteile', () => {
  it('Welle mit Absatz: Umriss springt am Absatz vom großen auf den kleinen Durchmesser', () => {
    const el = neuesElement('welle', [0, 0]);
    el.props = { ...el.props, l1: 100, d1: 40, l2: 60, d2: 20, fasen: false };
    const svg = elementSvg(el);
    expect(svg).toContain('-80,-20 20,-20 20,-10 80,-10');
    const b = elementGrenzen(el)!;
    expect(b.x2 - b.x1).toBeGreaterThan(160);
  });
  it('ohne Absatz ist die Welle ein einfacher Zylinder', () => {
    const el = neuesElement('welle', [0, 0]);
    el.props = { ...el.props, l1: 100, d1: 40, l2: 0, fasen: false };
    expect(elementSvg(el)).toContain('points="-50,-20 50,-20 50,20 -50,20"');
  });
  it('Platte mit Bohrung im Schnitt besteht aus zwei schraffierten Teilen', () => {
    const el = neuesElement('platte', [0, 0]);
    el.props = { ...el.props, bohrung: 20 };
    const svg = elementSvg(el);
    expect(svg.match(/url\(#sk-s\)/g)?.length).toBe(2);
  });
  it('Niet vor dem Schlagen hat einen Überstand statt des Schließkopfs', () => {
    const el = neuesElement('niet', [0, 0]);
    const vorher = elementGrenzen({ ...el, props: { ...el.props, schliesskopf: 'ohne' } })!;
    const nachher = elementGrenzen(el)!;
    expect(vorher.y2).toBeGreaterThan(nachher.y2);
  });
  it('Kugellager: Ringe gegensinnig schraffiert, Kugeln ungeschnitten, passt auf die Welle', () => {
    const el = neuesElement('kugellager', [0, 0]);
    const svg = elementSvg(el);
    expect(svg.match(/url\(#sk-s\)/g)?.length).toBe(2);
    expect(svg.match(/url\(#sk-s2\)/g)?.length).toBe(2);
    expect(svg.match(/<circle[^>]*fill="#fff"/g)?.length).toBe(2);
    // Bohrung 40 = Standarddurchmesser der Welle → Anker auf der Wellenoberfläche
    expect(elementAnker(el)).toContainEqual([0, -20]);
    const halb = elementGrenzen({ ...el, props: { ...el.props, beideSeiten: false } })!;
    expect(halb.y2).toBeLessThan(5);
  });
  it('Fachgebiet „bauteile“ ist gültig', () => {
    expect(skizzeLesen({ version: 1, bereich: 'bauteile', elemente: [] }).bereich).toBe('bauteile');
  });
});

describe('Schema', () => {
  const kraft: SkizzenElement = { id: 'e1', typ: 'kraft', punkte: [[0, 0], [0, 50]], drehung: 0, spiegeln: false, props: { name: 'F_A' } };

  it('akzeptiert eine gültige Skizze und ergänzt Standardwerte', () => {
    const s = skizzeLesen({ version: 1, elemente: [kraft] });
    expect(s.elemente[0]!.props.farbe).toBe('rot');
    expect(s.raster).toBe(10);
  });
  it('meldet unbekannte Symbole, falsche Punktanzahl und doppelte IDs', () => {
    const r = skizzeSchema.safeParse({
      version: 1,
      elemente: [kraft, { ...kraft }, { ...kraft, id: 'e2', typ: 'rakete' }, { ...kraft, id: 'e3', punkte: [[0, 0]] }],
    });
    expect(r.success).toBe(false);
    const meldungen = r.error!.issues.map((i) => i.message).join(' | ');
    expect(meldungen).toContain('Doppelte');
    expect(meldungen).toContain('rakete');
    expect(meldungen).toContain('2 Punkt(e)');
  });
  it('meldet ungültige Eigenschaften', () => {
    const r = skizzeSchema.safeParse({ version: 1, elemente: [{ ...kraft, props: { farbe: 'lila' } }] });
    expect(r.success).toBe(false);
  });
  it('ältere Skizzen ohne Fachgebiet gelten als Mechanik', () => {
    expect(skizzeLesen({ version: 1, elemente: [] }).bereich).toBe('mechanik');
    expect(skizzeLesen({ version: 1, bereich: 'elektrotechnik', elemente: [] }).bereich).toBe('elektrotechnik');
  });
  it('liefert bei kaputten Daten eine leere Skizze', () => {
    expect(skizzeLesen({ foo: 1 }).elemente).toEqual([]);
  });
});

describe('Bearbeiten', () => {
  it('dreht ein Lager um seinen Bezugspunkt', () => {
    const el = neuesElement('loslager', [100, 100]);
    const [g] = drehenElemente([el], 15);
    expect(g!.punkte[0]).toEqual([100, 100]);
    expect(g!.drehung).toBe(15);
  });
  it('dreht einen Balken um seine Mitte', () => {
    const el = neuesElement('balken', [200, 200]);
    const [g] = drehenElemente([el], 90);
    expect(g!.punkte[0]![0]).toBeCloseTo(200);
    expect(g!.punkte[0]![1]).toBeCloseTo(80);
  });
  it('spiegelt Symbole, aber keinen Text', () => {
    const lager = neuesElement('festlager', [100, 100]);
    const text = neuesElement('text', [200, 100]);
    const [l, t] = spiegelnElemente([lager, text]);
    expect(l!.spiegeln).toBe(true);
    expect(t!.spiegeln).toBe(false);
    // Lager und Text tauschen die Seiten
    expect(l!.punkte[0]![0]).toBeGreaterThan(t!.punkte[0]![0]);
  });
  it('dupliziert mit neuen IDs und Versatz', () => {
    const el = neuesElement('kraft', [0, 0]);
    const [d] = duplizieren([el], [20, 20]);
    expect(d!.id).not.toBe(el.id);
    expect(d!.punkte[1]).toEqual([20, 20]);
  });
  it('wählt Elemente im Rahmen aus', () => {
    const a = neuesElement('gelenk', [50, 50]);
    const b = neuesElement('gelenk', [300, 300]);
    expect(imRahmen([a, b], { x1: 0, y1: 0, x2: 100, y2: 100 })).toEqual([a.id]);
  });
  it('normiert Winkel', () => {
    expect(normWinkel(195)).toBe(-165);
    expect(normWinkel(-180)).toBe(180);
  });
});

describe('SVG-Ausgabe', () => {
  it('schneidet auf den Inhalt zu und trägt die Beschreibung ein', () => {
    const svg = skizzeSvg({ elemente: [neuesElement('gelenk', [500, 400])] }, 'Gelenk <A>');
    expect(svg).toMatch(/viewBox="48\d 38\d \d+ \d+"/);
    expect(svg).toContain('<title>Gelenk &lt;A&gt;</title>');
    expect(svg).toContain('fill="#fff"');
  });
  it('leere Skizze ergibt ein kleines leeres SVG', () => {
    expect(skizzeSvg({ elemente: [] })).toContain('viewBox="-12 -12 124 84"');
  });
});
