import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bloeckeSchema } from '../../packages/core/src/schemas/bloecke';
import { abbildungenVon, formeln, mdxZuBloecken, texteVon, zerlegeFrontmatter } from './mdx-to-blocks';

const KAPITEL = fileURLToPath(new URL('../../apps/learn/src/content/chapters/', import.meta.url));

function alleMdx(): string[] {
  const dateien: string[] = [];
  for (const fach of readdirSync(KAPITEL)) {
    for (const kapitel of readdirSync(path.join(KAPITEL, fach))) {
      for (const datei of readdirSync(path.join(KAPITEL, fach, kapitel))) {
        if (datei.endsWith('.mdx')) dateien.push(path.join(KAPITEL, fach, kapitel, datei));
      }
    }
  }
  return dateien;
}

describe('MDX → Blöcke (Beispiel)', () => {
  const quelle = [
    '---',
    'titel: Test',
    'nummer: 1',
    'lernziele: [a]',
    'status: entwurf',
    '---',
    '',
    "import Balkenlager from '@core/components/simulations/technische-mechanik/Balkenlager.svelte';",
    '',
    '## Gleichgewicht',
    '',
    'Es gilt $\\sum F_y = 0$.',
    '',
    '<Merksatz titel="Wichtig">',
    '',
    '$$',
    '\\begin{aligned}',
    'F_B &= \\frac{F \\cdot a}{l} && \\mid : l',
    '\\end{aligned}',
    '$$',
    '',
    '</Merksatz>',
    '',
    '<Abbildung src="/bilder-pruefen/x.png" beschreibung="Ein Träger auf zwei Lagern" breite={320} pruefen />',
    '',
    '<Balkenlager client:visible laenge={6} last={10} />',
    '',
    '| a | b |',
    '| - | - |',
    '| 1 | 2 |',
  ].join('\n');

  const { frontmatter, bloecke, warnungen } = mdxZuBloecken(quelle);

  it('liest das Frontmatter', () => {
    expect(frontmatter).toMatchObject({ titel: 'Test', nummer: 1 });
  });

  it('erzeugt die erwarteten Blocktypen in der richtigen Reihenfolge', () => {
    expect(bloecke.map((b) => b.typ)).toEqual(['text', 'merksatz', 'abbildung', 'simulation', 'text']);
    expect(warnungen).toEqual([]);
  });

  it('übernimmt Attribute', () => {
    expect(bloecke[1]).toMatchObject({ typ: 'merksatz', titel: 'Wichtig' });
    expect(bloecke[2]).toMatchObject({ medium: '/bilder-pruefen/x.png', breite: 320, pruefen: true });
    expect(bloecke[3]).toMatchObject({ name: 'Balkenlager', props: { laenge: 6, last: 10 } });
  });

  it('erhält Formeln und Rechenschritte unverändert', () => {
    const md = bloecke.flatMap(texteVon).join('\n\n');
    expect(formeln(md)).toEqual(formeln(zerlegeFrontmatter(quelle).body));
    expect(md).toContain('&& \\mid : l');
  });

  it('besteht das Block-Schema', () => {
    expect(bloeckeSchema.safeParse(bloecke).success).toBe(true);
  });
});

describe('MDX → Blöcke (alle vorhandenen Unterkapitel)', () => {
  const dateien = alleMdx();

  it('findet die Unterkapitel', () => {
    expect(dateien.length).toBeGreaterThan(90);
  });

  it.each(dateien.map((d) => [path.relative(KAPITEL, d), d]))('%s', (_name, datei) => {
    const quelle = readFileSync(datei, 'utf8');
    const { bloecke, warnungen } = mdxZuBloecken(quelle);
    expect(warnungen).toEqual([]);

    // Schema (Simulations-Props, Alternativtexte, …)
    const pruefung = bloeckeSchema.safeParse(bloecke);
    if (!pruefung.success) throw new Error(JSON.stringify(pruefung.error.issues.slice(0, 3), null, 2));

    // keine Formel geht verloren oder verändert sich
    const vorher = formeln(zerlegeFrontmatter(quelle).body);
    const nachher = bloecke.flatMap(texteVon).flatMap(formeln);
    expect(nachher).toEqual(vorher);

    // alle Komponenten übernommen (Abbildungen auch innerhalb von Beispielen)
    const anzahl = (name: string) => (quelle.match(new RegExp(`^<${name}\\b`, 'gm')) ?? []).length;
    expect(bloecke.filter((b) => b.typ === 'merksatz').length).toBe(anzahl('Merksatz'));
    expect(bloecke.filter((b) => b.typ === 'beispiel').length).toBe(anzahl('Beispiel'));
    expect(abbildungenVon(bloecke).length).toBe(anzahl('Abbildung'));
  });
});
