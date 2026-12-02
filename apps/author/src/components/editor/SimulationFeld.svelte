<script lang="ts">
  /**
   * Simulation aus der Bibliothek wählen und Startwerte einstellen. Das Formular entsteht aus
   * den Feldern der Registry; die Vorschau ist die echte Simulation.
   */
  import type { Component } from 'svelte';
  import { SIMULATIONEN, SIMULATIONSNAMEN, standardProps, type Feld, type SimulationName } from '@core/components/simulations/registry';
  import { formatZahl, parseZahl } from '@core/lib/format';

  interface Props {
    name?: SimulationName;
    props?: Record<string, string | number>;
  }
  let { name = $bindable(SIMULATIONSNAMEN[0]!), props = $bindable({}) }: Props = $props();

  // alle Simulationen; geladen wird nur die gewählte
  const module = import.meta.glob<{ default: Component<Record<string, unknown>> }>(
    '../../../../../packages/core/src/components/simulations/*/*.svelte',
  );
  const ladeKomponente = (n: string) => {
    const pfad = Object.keys(module).find((p) => p.endsWith(`/${n}.svelte`));
    return pfad ? module[pfad]!().then((m) => m.default) : Promise.reject(new Error(`Simulation ${n} nicht gefunden`));
  };

  const faecher = [...new Set(SIMULATIONSNAMEN.map((n) => SIMULATIONEN[n].fach))];
  const fachTitel: Record<string, string> = {
    'technische-mechanik': 'Technische Mechanik',
    maschinenelemente: 'Maschinenelemente',
  };

  const eintrag = $derived(SIMULATIONEN[name]);
  const felder = $derived(eintrag.felder as readonly Feld[]);
  let vorschauSchluessel = $state(0);
  let vorschauAnzeigen = $state(true);

  function wechseln(neu: SimulationName) {
    name = neu;
    props = standardProps(neu);
  }

  function zahlSetzen(f: Extract<Feld, { typ: 'zahl' }>, eingabe: string) {
    const z = parseZahl(eingabe);
    const neu = { ...props };
    if (z === null) delete neu[f.name];
    else neu[f.name] = z;
    props = neu;
  }

  const ausserhalb = (f: Extract<Feld, { typ: 'zahl' }>) => {
    const w = props[f.name];
    return typeof w === 'number' && (w < f.min || w > f.max);
  };

  // Vorschau nach einer Änderung kurz verzögert neu aufbauen (Simulationen übernehmen Startwerte nur beim Start)
  $effect(() => {
    JSON.stringify(props);
    name;
    const t = setTimeout(() => vorschauSchluessel++, 400);
    return () => clearTimeout(t);
  });
</script>

<div class="sim-feld">
  <label>
    Simulation
    <select value={name} onchange={(e) => wechseln((e.currentTarget as HTMLSelectElement).value as SimulationName)}>
      {#each faecher as fach (fach)}
        <optgroup label={fachTitel[fach] ?? fach}>
          {#each SIMULATIONSNAMEN.filter((n) => SIMULATIONEN[n].fach === fach) as n (n)}
            <option value={n}>{SIMULATIONEN[n].titel}</option>
          {/each}
        </optgroup>
      {/each}
    </select>
  </label>
  <p class="hinweis">{eintrag.beschreibung}</p>

  {#if felder.length}
    <fieldset>
      <legend>Startwerte</legend>
      <div class="felder">
        {#each felder as f (f.name)}
          {#if f.typ === 'zahl'}
            <label>
              <span>{f.label}{f.einheit ? ` in ${f.einheit}` : ''}</span>
              <input
                type="text"
                inputmode="decimal"
                value={props[f.name] === undefined ? '' : formatZahl(Number(props[f.name]), 4)}
                placeholder={f.standard === undefined ? 'automatisch' : `Standard ${formatZahl(f.standard, 4)}`}
                onchange={(e) => zahlSetzen(f, (e.currentTarget as HTMLInputElement).value)}
                aria-invalid={ausserhalb(f)}
              />
              <span class="hinweis" class:fehler={ausserhalb(f)}>{formatZahl(f.min, 4)} bis {formatZahl(f.max, 4)}{f.einheit ? ` ${f.einheit}` : ''}</span>
            </label>
          {:else}
            <label>
              <span>{f.label}</span>
              <select
                value={String(props[f.name] ?? f.standard)}
                onchange={(e) => {
                  const roh = (e.currentTarget as HTMLSelectElement).value;
                  const opt = f.optionen.find((o) => String(o.wert) === roh);
                  props = { ...props, [f.name]: opt ? opt.wert : roh };
                }}
              >
                {#each f.optionen as o (o.wert)}
                  <option value={String(o.wert)}>{o.label}</option>
                {/each}
              </select>
            </label>
          {/if}
        {/each}
      </div>
    </fieldset>
  {/if}

  <label class="checkbox"><input type="checkbox" bind:checked={vorschauAnzeigen} /> Vorschau anzeigen</label>
  {#if vorschauAnzeigen}
    <div class="vorschau">
      {#key `${name}-${vorschauSchluessel}`}
        {#await ladeKomponente(name)}
          <p class="leise">Simulation wird geladen …</p>
        {:then Sim}
          <Sim {...props} />
        {:catch e}
          <p class="meldung fehler">{e.message}</p>
        {/await}
      {/key}
    </div>
  {/if}
</div>

<style>
  .sim-feld {
    display: grid;
    gap: 0.6rem;
  }
  .sim-feld > label {
    display: grid;
    gap: 0.25rem;
    font-weight: 600;
  }
  .felder {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
    gap: 0.6rem 1rem;
  }
  .felder label {
    display: grid;
    gap: 0.2rem;
    font-size: 0.92rem;
  }
  .hinweis.fehler {
    color: var(--fehler);
    font-weight: 600;
  }
  .vorschau {
    border: 1px dashed var(--rand);
    border-radius: var(--radius);
    padding: 0.5rem;
  }
</style>
