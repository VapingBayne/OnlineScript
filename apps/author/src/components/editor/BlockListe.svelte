<script lang="ts">
  /** Liste von Blöcken: einfügen, verschieben, kopieren, löschen (auch für die Teile eines Beispiels) */
  import BlockFeld from './BlockFeld.svelte';
  import { BLOCK_LABEL, feldName, neueId, neuerBlock, type BlockTyp, type EditorBlock, type Fehler, type MediumKurz } from './typen';

  interface Props {
    bloecke?: EditorBlock[];
    erlaubt: readonly BlockTyp[];
    medien: MediumKurz[];
    fehler?: Fehler[];
    schreibgeschuetzt?: boolean;
    /** Unterliste (Beispiel): kompaktere Darstellung */
    unterliste?: boolean;
  }
  let { bloecke = $bindable([]), erlaubt, medien = $bindable(), fehler = [], schreibgeschuetzt = false, unterliste = false }: Props = $props();

  let menueOffen = $state<number | null>(null);

  function einfuegen(typ: BlockTyp, index: number) {
    bloecke = [...bloecke.slice(0, index), neuerBlock(typ), ...bloecke.slice(index)];
    menueOffen = null;
  }
  function verschieben(i: number, richtung: -1 | 1) {
    const j = i + richtung;
    if (j < 0 || j >= bloecke.length) return;
    const neu = [...bloecke];
    [neu[i], neu[j]] = [neu[j]!, neu[i]!];
    bloecke = neu;
  }
  function kopieren(i: number) {
    const kopie = $state.snapshot(bloecke[i]!) as EditorBlock;
    kopie.id = neueId();
    kopie.inhalt?.forEach((u) => (u.id = neueId()));
    bloecke = [...bloecke.slice(0, i + 1), kopie, ...bloecke.slice(i + 1)];
  }
  function loeschen(i: number) {
    if (!confirm(`${BLOCK_LABEL[bloecke[i]!.typ]}-Block löschen?`)) return;
    bloecke = bloecke.filter((_, k) => k !== i);
  }
  const fehlerVon = (i: number) => fehler.filter((f) => f.pfad[0] === i);
</script>

{#snippet einfuegeLeiste(index: number)}
  {#if !schreibgeschuetzt}
    <div class="einfuegen">
      <button type="button" class="plus" aria-expanded={menueOffen === index} onclick={() => (menueOffen = menueOffen === index ? null : index)}>
        + {unterliste ? 'Teil' : 'Block'} einfügen
      </button>
      {#if menueOffen === index}
        <div class="menue">
          {#each erlaubt as typ (typ)}
            <button type="button" onclick={() => einfuegen(typ, index)}>{BLOCK_LABEL[typ]}</button>
          {/each}
        </div>
      {/if}
    </div>
  {/if}
{/snippet}

<div class="blockliste" class:unterliste>
  {@render einfuegeLeiste(0)}
  {#each bloecke as block, i (block.id)}
    <section class="block" class:hat-fehler={fehlerVon(i).length > 0} aria-label={`${BLOCK_LABEL[block.typ]} ${i + 1}`}>
      <header>
        <span class="typ">{BLOCK_LABEL[block.typ]}</span>
        {#if !schreibgeschuetzt}
          <div class="aktionen">
            <button type="button" title="nach oben" aria-label="nach oben" disabled={i === 0} onclick={() => verschieben(i, -1)}>↑</button>
            <button type="button" title="nach unten" aria-label="nach unten" disabled={i === bloecke.length - 1} onclick={() => verschieben(i, 1)}>↓</button>
            <button type="button" title="kopieren" aria-label="kopieren" onclick={() => kopieren(i)}>⧉</button>
            <button type="button" class="gefahr" title="löschen" aria-label="löschen" onclick={() => loeschen(i)}>✕</button>
          </div>
        {/if}
      </header>
      {#if fehlerVon(i).length}
        <ul class="fehler" role="alert">
          {#each fehlerVon(i) as f, k (k)}
            <li>{f.pfad.length > 1 ? `${feldName(f.pfad.slice(1))}: ` : ''}{f.meldung}</li>
          {/each}
        </ul>
      {/if}
      <fieldset disabled={schreibgeschuetzt}>
        <BlockFeld bind:block={bloecke[i]} bind:medien fehler={fehlerVon(i).map((f) => ({ ...f, pfad: f.pfad.slice(1) }))} />
      </fieldset>
    </section>
    {@render einfuegeLeiste(i + 1)}
  {/each}
</div>

<style>
  .blockliste {
    display: grid;
    gap: 0.4rem;
  }
  .block {
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    padding: 0.6rem 0.8rem 0.8rem;
    background: var(--hintergrund);
  }
  .unterliste .block {
    background: var(--flaeche);
  }
  .block.hat-fehler {
    border-color: var(--fehler);
    border-width: 2px;
  }
  .block > fieldset {
    border: none;
    padding: 0;
    margin: 0;
    min-width: 0;
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.4rem;
  }
  .typ {
    font-size: 0.8rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-leise);
  }
  .aktionen {
    display: flex;
    gap: 0.25rem;
  }
  .aktionen button {
    padding: 0.1rem 0.45rem;
  }
  .einfuegen {
    display: grid;
    justify-items: center;
    gap: 0.3rem;
  }
  .plus {
    font-size: 0.85rem;
    padding: 0.1rem 0.7rem;
    border-style: dashed;
    background: transparent;
    color: var(--text-leise);
  }
  .menue {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    justify-content: center;
  }
  .fehler {
    margin: 0 0 0.5rem;
    padding: 0.4rem 0.6rem 0.4rem 1.6rem;
    background: var(--fehler-flaeche);
    color: var(--fehler);
    border-radius: var(--radius);
    font-size: 0.9rem;
  }
</style>
