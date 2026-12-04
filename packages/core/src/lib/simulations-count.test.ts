import { describe, expect, it } from 'vitest';
import { countSimulations } from './simulations-count';

describe('countSimulations', () => {
  it('zählt Simulationsblöcke aus der Datenbank', () => {
    expect(
      countSimulations({ bloecke: [{ typ: 'text' }, { typ: 'simulation' }, { typ: 'simulation' }, { typ: 'merksatz' }] }),
    ).toBe(2);
  });

  it('ohne Simulationsblock: 0 (MDX-Körper wird dann ignoriert)', () => {
    expect(
      countSimulations({
        bloecke: [{ typ: 'text' }],
        body: "import X from '@core/components/simulations/a/X.svelte';",
      }),
    ).toBe(0);
  });

  it('zählt Simulations-Imports im MDX', () => {
    const body = [
      "import Balkenlager from '@core/components/simulations/technische-mechanik/Balkenlager.svelte';",
      'import Keil from "@core/components/simulations/technische-mechanik/Keil.svelte";',
      "import Merksatz from '@core/components/content/Merksatz.astro';",
      '',
      '## Theorie',
      '<Balkenlager client:visible laenge={6} />',
    ].join('\n');
    expect(countSimulations({ body })).toBe(2);
  });

  it('ohne Inhalt: 0', () => {
    expect(countSimulations({})).toBe(0);
    expect(countSimulations({ body: 'Nur Text, keine Simulation.' })).toBe(0);
  });
});
