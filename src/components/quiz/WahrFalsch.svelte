<script lang="ts">
  interface Props {
    name: string;
    richtig: boolean;
    geprueft: boolean;
    onantwort: (wert: boolean) => void;
  }

  let { name, richtig, geprueft, onantwort }: Props = $props();

  let gewaehlt = $state<boolean | null>(null);

  const optionen = [
    { wert: true, text: 'Wahr' },
    { wert: false, text: 'Falsch' },
  ];

  function zustand(wert: boolean): string {
    if (!geprueft) return '';
    if (wert === richtig) return 'soll';
    if (wert === gewaehlt) return 'falsch';
    return '';
  }
</script>

<div class="wahl">
  {#each optionen as o (o.text)}
    <label class={zustand(o.wert)}>
      <input
        type="radio"
        {name}
        checked={gewaehlt === o.wert}
        disabled={geprueft}
        onchange={() => {
          gewaehlt = o.wert;
          onantwort(o.wert);
        }}
      />
      {o.text}
      {#if zustand(o.wert) === 'soll'}<span class="visually-hidden">(richtig)</span>{/if}
    </label>
  {/each}
</div>

<style>
  .wahl {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }

  label {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-height: 2.75rem;
    min-width: 8rem;
    padding: 0.4rem 1rem;
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    background: var(--hintergrund);
    cursor: pointer;
  }

  input {
    width: 1.2rem;
    height: 1.2rem;
    accent-color: var(--akzent);
  }

  .soll {
    border-color: var(--erfolg);
    background: var(--erfolg-flaeche);
  }

  .falsch {
    border-color: var(--fehler);
    background: var(--fehler-flaeche);
  }
</style>
