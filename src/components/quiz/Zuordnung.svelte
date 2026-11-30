<!--
  Zuordnung: Zu jedem linken Begriff wird per Auswahlliste der passende
  rechte Begriff gewählt. Die Liste ist alphabetisch sortiert, damit die
  Reihenfolge nichts verrät und Server/Browser gleich rendern.
-->
<script lang="ts">
  interface Props {
    id: string;
    /** HTML der linken Seiten */
    links: string[];
    /** Klartext der rechten Seiten (Reihenfolge = richtige Zuordnung) */
    rechts: string[];
    geprueft: boolean;
    onantwort: (wert: (number | null)[]) => void;
  }

  let { id, links, rechts, geprueft, onantwort }: Props = $props();

  // Startwert genügt: beim Wiederholen wird die Komponente neu aufgebaut.
  // svelte-ignore state_referenced_locally
  let auswahl = $state<(number | null)[]>(links.map(() => null));

  const optionen = $derived(
    rechts.map((text, index) => ({ text, index })).sort((a, b) => a.text.localeCompare(b.text, 'de-AT')),
  );

  function setze(i: number, wert: string) {
    auswahl[i] = wert === '' ? null : Number(wert);
    onantwort([...auswahl]);
  }
</script>

<ul class="zuordnung">
  {#each links as html, i (i)}
    {@const ok = auswahl[i] === i}
    <li class={geprueft ? (ok ? 'soll' : 'falsch') : ''}>
      <label for="{id}-{i}">{@html html}</label>
      <select
        id="{id}-{i}"
        disabled={geprueft}
        value={auswahl[i] === null ? '' : String(auswahl[i])}
        onchange={(e) => setze(i, e.currentTarget.value)}
      >
        <option value="">– bitte wählen –</option>
        {#each optionen as o (o.index)}
          <option value={String(o.index)}>{o.text}</option>
        {/each}
      </select>
      {#if geprueft && !ok}
        <span class="soll-text">richtig: {rechts[i]}</span>
      {/if}
    </li>
  {/each}
</ul>

<style>
  .zuordnung {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.5rem;
  }

  li {
    display: grid;
    grid-template-columns: minmax(8rem, 1fr) minmax(10rem, 1.4fr);
    align-items: center;
    gap: 0.25rem 1rem;
    padding: 0.4rem 0.75rem;
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    background: var(--hintergrund);
  }

  @media (max-width: 30rem) {
    li {
      grid-template-columns: 1fr;
    }
  }

  label {
    font-weight: 600;
  }

  select {
    font: inherit;
    min-height: 2.75rem;
    padding: 0.3rem 0.5rem;
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    background: var(--hintergrund);
    color: var(--text);
    width: 100%;
  }

  .soll {
    border-color: var(--erfolg);
    background: var(--erfolg-flaeche);
  }

  .falsch {
    border-color: var(--fehler);
    background: var(--fehler-flaeche);
  }

  .soll-text {
    grid-column: 1 / -1;
    font-size: 0.9rem;
  }
</style>
