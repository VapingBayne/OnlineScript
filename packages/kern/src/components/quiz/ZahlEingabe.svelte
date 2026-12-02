<script lang="ts">
  import { formatZahl, parseZahl } from '@kern/lib/format';

  interface Props {
    id: string;
    einheit?: string;
    richtig: number;
    geprueft: boolean;
    onantwort: (wert: string) => void;
  }

  let { id, einheit, richtig, geprueft, onantwort }: Props = $props();

  let text = $state('');
  const ungueltig = $derived(text.trim() !== '' && parseZahl(text) === null);
</script>

<div class="zeile">
  <label for={id}>Deine Antwort</label>
  <input
    {id}
    type="text"
    inputmode="decimal"
    autocomplete="off"
    bind:value={text}
    oninput={() => onantwort(text)}
    disabled={geprueft}
    aria-invalid={ungueltig}
    aria-describedby={ungueltig ? `${id}-fehler` : undefined}
  />
  {#if einheit}<span class="einheit">{einheit}</span>{/if}
</div>
{#if ungueltig}
  <p id="{id}-fehler" class="fehler">Bitte eine Zahl eingeben (Komma oder Punkt als Dezimaltrennzeichen).</p>
{/if}
{#if geprueft}
  <p class="soll">Richtiger Wert: {formatZahl(richtig, 4)}{einheit ? ` ${einheit}` : ''}</p>
{/if}

<style>
  .zeile {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
  }

  input {
    font: inherit;
    width: 9rem;
    min-height: 2.75rem;
    padding: 0.4rem 0.6rem;
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    background: var(--hintergrund);
    color: var(--text);
    text-align: right;
  }

  input[aria-invalid='true'] {
    border-color: var(--fehler);
  }

  .einheit {
    font-weight: 600;
  }

  .fehler {
    color: var(--fehler);
    font-size: 0.9rem;
    margin: 0.4rem 0 0;
  }

  .soll {
    margin: 0.5rem 0 0;
    font-size: 0.95rem;
  }
</style>
