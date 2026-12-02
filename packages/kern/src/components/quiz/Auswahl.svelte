<!--
  Einfach- und Mehrfachauswahl (Radio-Buttons bzw. Checkboxen).
-->
<script lang="ts">
  interface Props {
    name: string;
    optionen: string[];
    mehrfach: boolean;
    /** richtige Indizes */
    richtig: number[];
    geprueft: boolean;
    onantwort: (wert: number | number[] | null) => void;
  }

  let { name, optionen, mehrfach, richtig, geprueft, onantwort }: Props = $props();

  let gewaehlt = $state<number[]>([]);

  function aendern(i: number, an: boolean) {
    if (mehrfach) {
      gewaehlt = an ? [...gewaehlt, i].sort((a, b) => a - b) : gewaehlt.filter((x) => x !== i);
      onantwort(gewaehlt.length > 0 ? gewaehlt : null);
    } else {
      gewaehlt = [i];
      onantwort(i);
    }
  }

  function zustand(i: number): string {
    if (!geprueft) return '';
    const soll = richtig.includes(i);
    const ist = gewaehlt.includes(i);
    if (soll) return 'soll';
    if (ist) return 'falsch';
    return '';
  }
</script>

{#if mehrfach}
  <p class="hinweis">Mehrere Antworten können richtig sein.</p>
{/if}
<ul class="optionen">
  {#each optionen as html, i (i)}
    <li class={zustand(i)}>
      <label>
        <input
          type={mehrfach ? 'checkbox' : 'radio'}
          {name}
          value={i}
          checked={gewaehlt.includes(i)}
          disabled={geprueft}
          onchange={(e) => aendern(i, e.currentTarget.checked)}
        />
        <span>{@html html}</span>
        {#if zustand(i) === 'soll'}
          <span class="visually-hidden">(richtige Antwort)</span>
        {:else if zustand(i) === 'falsch'}
          <span class="visually-hidden">(falsch gewählt)</span>
        {/if}
      </label>
    </li>
  {/each}
</ul>

<style>
  .hinweis {
    font-size: 0.9rem;
    color: var(--text-leise);
    margin: 0 0 0.5rem;
  }

  .optionen {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.4rem;
  }

  label {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 2.75rem;
    padding: 0.4rem 0.75rem;
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    cursor: pointer;
    background: var(--hintergrund);
  }

  input {
    width: 1.2rem;
    height: 1.2rem;
    flex-shrink: 0;
    accent-color: var(--akzent);
  }

  li.soll label {
    border-color: var(--erfolg);
    background: var(--erfolg-flaeche);
  }

  li.falsch label {
    border-color: var(--fehler);
    background: var(--fehler-flaeche);
  }
</style>
