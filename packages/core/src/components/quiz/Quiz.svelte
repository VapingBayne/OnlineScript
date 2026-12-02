<!--
  Abschlussquiz. Auswertung im Browser über src/lib/quiz.ts.
-->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { bewerteQuiz, istBeantwortet, mische, type QuizErgebnis } from '@core/lib/quiz';
  import { formatZahl } from '@core/lib/format';
  import type { VorbereiteteFrage } from './typen';
  import Auswahl from './Auswahl.svelte';
  import ZahlEingabe from './ZahlEingabe.svelte';
  import WahrFalsch from './WahrFalsch.svelte';
  import Zuordnung from './Zuordnung.svelte';

  interface Props {
    fragen: VorbereiteteFrage[];
    bestehensgrenze: number;
    mischen?: boolean;
  }

  let { fragen, bestehensgrenze, mischen = false }: Props = $props();

  const startReihenfolge = () => fragen.map((_, i) => i);

  let reihenfolge = $state<number[]>(startReihenfolge());
  /** Antworten nach Original-Index der Frage */
  let antworten = $state<unknown[]>([]);
  let ergebnis = $state<QuizErgebnis | null>(null);
  /** erzwingt das Neuaufbauen der Eingaben beim Wiederholen */
  let durchlauf = $state(0);
  let ergebnisBox = $state<HTMLElement | null>(null);

  const offen = $derived(fragen.filter((f, i) => !istBeantwortet(f.daten, antworten[i])).length);

  onMount(() => {
    if (mischen) reihenfolge = mische(startReihenfolge());
  });

  async function auswerten() {
    ergebnis = bewerteQuiz(
      { bestehensgrenze, fragen: fragen.map((f) => f.daten) },
      fragen.map((_, i) => antworten[i]),
    );
    await tick();
    ergebnisBox?.focus();
    ergebnisBox?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function wiederholen() {
    antworten = [];
    ergebnis = null;
    durchlauf += 1;
    reihenfolge = mischen ? mische(startReihenfolge()) : startReihenfolge();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setze(i: number, wert: unknown) {
    antworten[i] = wert;
  }

  const prozent = (x: number) => `${formatZahl(x * 100, 0)} %`;
</script>

<div class="quiz">
  {#if ergebnis}
    <section
      class="ergebnis"
      class:bestanden={ergebnis.bestanden}
      bind:this={ergebnisBox}
      tabindex="-1"
      aria-live="polite"
    >
      <h2>{ergebnis.bestanden ? 'Bestanden!' : 'Noch nicht bestanden'}</h2>
      <p>
        Du hast <strong>{formatZahl(ergebnis.punkte)} von {formatZahl(ergebnis.maxPunkte)} Punkten</strong>
        ({prozent(ergebnis.anteil)}) erreicht. Zum Bestehen sind {prozent(bestehensgrenze)} nötig.
      </p>
      <p class="leise">Unten siehst du bei jeder Frage, was richtig war, und eine Erklärung.</p>
      <button type="button" class="knopf" onclick={wiederholen}>Quiz wiederholen</button>
    </section>
  {/if}

  {#key durchlauf}
    <ol class="fragen">
      {#each reihenfolge as i, position (i)}
        {@const f = fragen[i]!}
        {@const fe = ergebnis?.fragen[i]}
        {@const geprueft = ergebnis !== null}
        <li class="frage" class:richtig={fe?.richtig} class:falsch={fe && !fe.richtig}>
          <fieldset>
            <legend>
              <span class="nr">Frage {position + 1}</span>
              <span class="text">{@html f.html.frage}</span>
            </legend>

            {#if f.daten.typ === 'einfachauswahl' || f.daten.typ === 'mehrfachauswahl'}
              <Auswahl
                name="frage-{i}"
                optionen={f.html.optionen ?? []}
                mehrfach={f.daten.typ === 'mehrfachauswahl'}
                richtig={f.daten.typ === 'mehrfachauswahl' ? f.daten.richtig : [f.daten.richtig]}
                {geprueft}
                onantwort={(w) => setze(i, w)}
              />
            {:else if f.daten.typ === 'zahl'}
              <ZahlEingabe
                id="frage-{i}"
                einheit={f.daten.einheit}
                richtig={f.daten.richtig}
                {geprueft}
                onantwort={(w) => setze(i, w.trim() === '' ? null : w)}
              />
            {:else if f.daten.typ === 'wahrfalsch'}
              <WahrFalsch name="frage-{i}" richtig={f.daten.richtig} {geprueft} onantwort={(w) => setze(i, w)} />
            {:else if f.daten.typ === 'zuordnung'}
              <Zuordnung
                id="frage-{i}"
                links={f.html.links ?? []}
                rechts={f.daten.paare.map((p) => p.rechts)}
                {geprueft}
                onantwort={(w) => setze(i, w)}
              />
            {/if}

            {#if fe}
              <div class="feedback">
                <p class="urteil">
                  {#if fe.richtig}
                    ✓ Richtig
                  {:else if !fe.beantwortet}
                    ✗ Nicht beantwortet
                  {:else}
                    ✗ Leider falsch
                  {/if}
                </p>
                {#if f.html.erklaerung}
                  <div class="erklaerung">{@html f.html.erklaerung}</div>
                {/if}
              </div>
            {/if}
          </fieldset>
        </li>
      {/each}
    </ol>
  {/key}

  {#if !ergebnis}
    <div class="abschicken">
      <button type="button" class="knopf" onclick={auswerten}>Auswerten</button>
      {#if offen > 0}
        <span class="leise">
          {offen === 1 ? 'Eine Frage ist' : `${offen} Fragen sind`} noch unbeantwortet.
        </span>
      {/if}
    </div>
  {/if}
</div>

<style>
  .fragen {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 1.25rem;
  }

  .frage {
    border: 1px solid var(--rand);
    border-left: 4px solid var(--fach-farbe);
    border-radius: var(--radius);
    background: var(--flaeche);
    padding: 1rem 1.25rem;
  }

  .frage.richtig {
    border-left-color: var(--erfolg);
  }

  .frage.falsch {
    border-left-color: var(--fehler);
  }

  fieldset {
    border: 0;
    margin: 0;
    padding: 0;
    min-width: 0;
  }

  legend {
    padding: 0;
    margin-bottom: 0.75rem;
    font-size: 1.05rem;
  }

  .nr {
    display: block;
    font-size: 0.8rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-leise);
  }

  .text {
    font-weight: 600;
  }

  .feedback {
    margin-top: 1rem;
    padding-top: 0.75rem;
    border-top: 1px dashed var(--rand);
  }

  .urteil {
    font-weight: 700;
    margin: 0 0 0.25rem;
  }

  .richtig .urteil {
    color: var(--erfolg);
  }

  .falsch .urteil {
    color: var(--fehler);
  }

  .erklaerung :global(p:last-child) {
    margin-bottom: 0;
  }

  .abschicken {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem;
    margin-top: 1.5rem;
  }

  .ergebnis {
    border: 2px solid var(--fehler);
    background: var(--fehler-flaeche);
    border-radius: var(--radius);
    padding: 1rem 1.25rem;
    margin-bottom: 1.5rem;
    scroll-margin-top: 1rem;
  }

  .ergebnis.bestanden {
    border-color: var(--erfolg);
    background: var(--erfolg-flaeche);
  }

  .ergebnis h2 {
    margin-top: 0;
  }
</style>
