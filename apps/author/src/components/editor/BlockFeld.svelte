<script lang="ts">
  /** Eingabefelder eines einzelnen Blocks je nach Typ */
  import MarkdownFeld from './MarkdownFeld.svelte';
  import MedienWahl from './MedienWahl.svelte';
  import SimulationFeld from './SimulationFeld.svelte';
  import BlockListe from './BlockListe.svelte';
  import type { EditorBlock, Fehler, MediumKurz } from './typen';

  interface Props {
    block: EditorBlock;
    medien: MediumKurz[];
    fehler?: Fehler[];
  }
  let { block = $bindable(), medien = $bindable(), fehler = [] }: Props = $props();

  const unterFehler = $derived(fehler.filter((f) => f.pfad[0] === 'inhalt').map((f) => ({ ...f, pfad: f.pfad.slice(1) })));
  const medium = $derived(medien.find((m) => m.id === block.medium));
</script>

{#if block.typ === 'text'}
  <MarkdownFeld bind:wert={block.markdown} label="Text (Markdown, Formeln mit $…$)" zeilen={8} />
{:else if block.typ === 'tabelle'}
  <MarkdownFeld bind:wert={block.markdown} label="Tabelle (Markdown)" zeilen={5} />
{:else if block.typ === 'merksatz'}
  <div class="felder">
    <label>
      Überschrift (optional, sonst „Merksatz“)
      <input type="text" bind:value={block.titel} placeholder="Merksatz" />
    </label>
    <MarkdownFeld bind:wert={block.markdown} label="Inhalt" zeilen={4} rahmen="merksatz" />
  </div>
{:else if block.typ === 'beispiel'}
  <div class="felder">
    <label>
      Titel (optional)
      <input type="text" bind:value={block.titel} placeholder="z. B. Einzellast außermittig" />
    </label>
    <BlockListe bind:bloecke={block.inhalt} bind:medien erlaubt={['text', 'abbildung', 'tabelle']} fehler={unterFehler} unterliste />
  </div>
{:else if block.typ === 'abbildung'}
  <div class="felder">
    <MedienWahl
      bind:medien
      gewaehlt={block.medium}
      art="bild"
      onwahl={(m) => {
        block.medium = m.id;
        if (!(block.beschreibung ?? '').trim()) block.beschreibung = m.alt;
        block.pruefen = m.pruefen;
      }}
    />
    <p class="hinweis">Ohne Bild erscheint ein Platzhalter „Abbildung folgt“ mit der Beschreibung.</p>
    <label>
      Beschreibung (Alternativtext, Pflicht)
      <input type="text" bind:value={block.beschreibung} required minlength="5" />
    </label>
    <label>
      Größte Breite in px (optional)
      <input type="number" min="50" max="1200" step="10" bind:value={block.breite} />
    </label>
    <label class="checkbox">
      <input type="checkbox" bind:checked={block.pruefen} disabled={medium?.pruefen} />
      Urheberrecht prüfen – nur intern anzeigen, nicht veröffentlichen
    </label>
  </div>
{:else if block.typ === 'simulation'}
  <SimulationFeld bind:name={block.name} bind:props={block.props} />
{:else if block.typ === 'download'}
  <div class="felder">
    <label>
      Titel des Downloads
      <input type="text" bind:value={block.titel} placeholder="z. B. Arbeitsblatt Auflagerkräfte (PDF)" />
    </label>
    <MedienWahl
      bind:medien
      gewaehlt={block.medium || undefined}
      art="datei"
      onwahl={(m) => {
        block.medium = m.id;
        if (!(block.titel ?? '').trim()) block.titel = m.alt;
      }}
    />
  </div>
{/if}

<style>
  .felder {
    display: grid;
    gap: 0.6rem;
  }
  .felder > label {
    display: grid;
    gap: 0.25rem;
    font-weight: 600;
  }
  .felder input[type='number'] {
    max-width: 10rem;
  }
</style>
