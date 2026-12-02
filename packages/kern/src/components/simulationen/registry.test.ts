import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { SIMULATIONEN, SIMULATIONSNAMEN, propsSchema, standardProps, type Feld } from './registry';

const ORDNER = path.dirname(fileURLToPath(import.meta.url));
const einbindung = readFileSync(path.join(ORDNER, '../bloecke/Simulation.astro'), 'utf8');

/** alle Simulations-Komponenten im Ordner (ohne Hilfskomponenten wie Regler, Pfeil) */
function komponenten(): Map<string, string> {
  const map = new Map<string, string>();
  for (const fach of readdirSync(ORDNER, { withFileTypes: true })) {
    if (!fach.isDirectory()) continue;
    for (const datei of readdirSync(path.join(ORDNER, fach.name))) {
      if (datei.endsWith('.svelte')) {
        map.set(datei.replace('.svelte', ''), readFileSync(path.join(ORDNER, fach.name, datei), 'utf8'));
      }
    }
  }
  return map;
}

describe('Simulations-Registry', () => {
  const dateien = komponenten();

  it('jede Simulations-Komponente ist in der Registry eingetragen und umgekehrt', () => {
    expect([...dateien.keys()].sort()).toEqual([...SIMULATIONSNAMEN].sort());
  });

  it('jede Simulation ist in Simulation.astro eingebunden', () => {
    for (const name of SIMULATIONSNAMEN) {
      expect(einbindung, name).toContain(`name === '${name}' && <${name} client:visible`);
    }
  });

  it('jedes Registry-Feld ist eine Prop der Komponente', () => {
    for (const name of SIMULATIONSNAMEN) {
      const quelltext = dateien.get(name)!;
      for (const f of SIMULATIONEN[name].felder as readonly Feld[]) {
        expect(quelltext, `${name}.${f.name}`).toMatch(new RegExp(`\\b${f.name}\\?:`));
      }
    }
  });

  it('Startwerte liegen innerhalb der Grenzen und bestehen das Prüfschema', () => {
    for (const name of SIMULATIONSNAMEN) {
      for (const f of SIMULATIONEN[name].felder as readonly Feld[]) {
        if (f.typ === 'zahl') {
          expect(f.min, `${name}.${f.name}`).toBeLessThan(f.max);
          if (f.standard !== undefined) {
            expect(f.standard).toBeGreaterThanOrEqual(f.min);
            expect(f.standard).toBeLessThanOrEqual(f.max);
          }
        }
      }
      expect(propsSchema(name).safeParse(standardProps(name)).success, name).toBe(true);
    }
  });

  it('Prüfschema lehnt Werte außerhalb der Grenzen und unbekannte Props ab', () => {
    expect(propsSchema('Balkenlager').safeParse({ laenge: 0 }).success).toBe(false);
    expect(propsSchema('Balkenlager').safeParse({ farbe: 'rot' }).success).toBe(false);
    expect(propsSchema('Knickung').safeParse({ fall: 5 }).success).toBe(false);
    expect(propsSchema('Knickung').safeParse({ fall: 3 }).success).toBe(true);
  });
});
