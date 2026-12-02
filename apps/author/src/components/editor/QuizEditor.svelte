<script lang="ts">
  /** Abschlussquiz eines Bausteins: Fragen anlegen (alle Fragetypen der Lernseite) */
  import { formatZahl, parseZahl } from '@core/lib/format';
  import type { EditorFrage, EditorQuiz, Fehler, FrageTyp } from './typen';

  interface Props {
    quiz: EditorQuiz;
    fehler?: Fehler[];
    schreibgeschuetzt?: boolean;
  }
  let { quiz = $bindable(), fehler = [], schreibgeschuetzt = false }: Props = $props();

  const TYPEN: { typ: FrageTyp; label: string }[] = [
    { typ: 'einfachauswahl', label: 'Eine richtige Antwort' },
    { typ: 'mehrfachauswahl', label: 'Mehrere richtige Antworten' },
    { typ: 'zahl', label: 'Zahl eingeben' },
    { typ: 'wahrfalsch', label: 'Wahr oder falsch' },
    { typ: 'zuordnung', label: 'Zuordnen' },
  ];

  function neueFrage(typ: FrageTyp, frage = ''): EditorFrage {
    switch (typ) {
      case 'einfachauswahl':
        return { typ, frage, antworten: ['', ''], richtig: 0 };
      case 'mehrfachauswahl':
        return { typ, frage, antworten: ['', '', ''], richtig: [] };
      case 'zahl':
        return { typ, frage, richtig: 0, toleranz: 0.01, einheit: '' };
      case 'wahrfalsch':
        return { typ, frage, richtig: true };
      case 'zuordnung':
        return { typ, frage, paare: [{ links: '', rechts: '' }, { links: '', rechts: '' }] };
    }
  }

  function typWechseln(i: number, typ: FrageTyp) {
    const alt = quiz.fragen[i]!;
    quiz.fragen[i] = { ...neueFrage(typ, alt.frage), erklaerung: alt.erklaerung };
  }
  function verschieben(i: number, r: -1 | 1) {
    const j = i + r;
    if (j < 0 || j >= quiz.fragen.length) return;
    const neu = [...quiz.fragen];
    [neu[i], neu[j]] = [neu[j]!, neu[i]!];
    quiz.fragen = neu;
  }
  function loeschen(i: number) {
    if (confirm(`Frage ${i + 1} löschen?`)) quiz.fragen = quiz.fragen.filter((_, k) => k !== i);
  }
  function mehrfachUmschalten(f: EditorFrage, k: number) {
    const liste = Array.isArray(f.richtig) ? f.richtig : [];
    f.richtig = liste.includes(k) ? liste.filter((x) => x !== k) : [...liste, k].sort((a, b) => a - b);
  }
  function antwortEntfernen(f: EditorFrage, k: number) {
    f.antworten = (f.antworten ?? []).filter((_, x) => x !== k);
    if (typeof f.richtig === 'number') f.richtig = f.richtig === k ? 0 : f.richtig > k ? f.richtig - 1 : f.richtig;
    if (Array.isArray(f.richtig)) f.richtig = f.richtig.filter((x) => x !== k).map((x) => (x > k ? x - 1 : x));
  }
  const fehlerVon = (i: number) => fehler.filter((f) => f.pfad[0] === 'fragen' && f.pfad[1] === i);
  const allgemeineFehler = $derived(fehler.filter((f) => f.pfad[0] !== 'fragen' || f.pfad.length < 2));
</script>

<fieldset class="quiz" disabled={schreibgeschuetzt}>
  <p class="hinweis">
    Formeln wie im Text mit <code>$…$</code>. Ohne Fragen hat der Baustein kein Quiz.
  </p>
  <div class="einstellungen">
    <label>
      Bestanden ab (in %)
      <input
        type="number"
        min="0"
        max="100"
        step="5"
        value={Math.round(quiz.bestehensgrenze * 100)}
        onchange={(e) => (quiz.bestehensgrenze = Math.min(100, Math.max(0, Number((e.currentTarget as HTMLInputElement).value))) / 100)}
      />
    </label>
    <label class="checkbox"><input type="checkbox" bind:checked={quiz.mischen} /> Reihenfolge der Fragen mischen</label>
  </div>
  {#if allgemeineFehler.length}
    <ul class="fehler" role="alert">{#each allgemeineFehler as f, k (k)}<li>{f.meldung}</li>{/each}</ul>
  {/if}

  {#each quiz.fragen as f, i (i)}
    <section class="frage" class:hat-fehler={fehlerVon(i).length > 0}>
      <header>
        <strong>Frage {i + 1}</strong>
        <select value={f.typ} onchange={(e) => typWechseln(i, (e.currentTarget as HTMLSelectElement).value as FrageTyp)} aria-label="Fragetyp">
          {#each TYPEN as t (t.typ)}<option value={t.typ}>{t.label}</option>{/each}
        </select>
        <span class="aktionen">
          <button type="button" aria-label="nach oben" disabled={i === 0} onclick={() => verschieben(i, -1)}>↑</button>
          <button type="button" aria-label="nach unten" disabled={i === quiz.fragen.length - 1} onclick={() => verschieben(i, 1)}>↓</button>
          <button type="button" class="gefahr" aria-label="löschen" onclick={() => loeschen(i)}>✕</button>
        </span>
      </header>
      {#if fehlerVon(i).length}
        <ul class="fehler" role="alert">{#each fehlerVon(i) as e, k (k)}<li>{e.meldung}</li>{/each}</ul>
      {/if}
      <label>Frage <textarea rows="2" bind:value={f.frage}></textarea></label>

      {#if f.typ === 'einfachauswahl' || f.typ === 'mehrfachauswahl'}
        <div class="antworten">
          <span class="hinweis">Antworten – {f.typ === 'einfachauswahl' ? 'die richtige markieren' : 'alle richtigen markieren'}</span>
          {#each f.antworten ?? [] as _, k (k)}
            <div class="antwort">
              {#if f.typ === 'einfachauswahl'}
                <input type="radio" name={`richtig-${i}`} checked={f.richtig === k} onchange={() => (f.richtig = k)} aria-label={`Antwort ${k + 1} ist richtig`} />
              {:else}
                <input type="checkbox" checked={Array.isArray(f.richtig) && f.richtig.includes(k)} onchange={() => mehrfachUmschalten(f, k)} aria-label={`Antwort ${k + 1} ist richtig`} />
              {/if}
              <input type="text" bind:value={f.antworten![k]} aria-label={`Antwort ${k + 1}`} />
              <button type="button" aria-label="Antwort entfernen" disabled={(f.antworten?.length ?? 0) <= 2} onclick={() => antwortEntfernen(f, k)}>✕</button>
            </div>
          {/each}
          <div><button type="button" onclick={() => (f.antworten = [...(f.antworten ?? []), ''])}>+ Antwort</button></div>
        </div>
      {:else if f.typ === 'zahl'}
        <div class="reihe">
          <label>
            Richtiges Ergebnis
            <input type="text" inputmode="decimal" value={typeof f.richtig === 'number' ? formatZahl(f.richtig, 6) : ''} onchange={(e) => (f.richtig = parseZahl((e.currentTarget as HTMLInputElement).value) ?? 0)} />
          </label>
          <label>
            Einheit
            <input type="text" bind:value={f.einheit} placeholder="z. B. kN" />
          </label>
          <label>
            Toleranz in %
            <input type="text" inputmode="decimal" value={formatZahl((f.toleranz ?? 0) * 100, 3)} onchange={(e) => (f.toleranz = (parseZahl((e.currentTarget as HTMLInputElement).value) ?? 0) / 100)} />
          </label>
        </div>
      {:else if f.typ === 'wahrfalsch'}
        <div class="reihe">
          <label class="checkbox"><input type="radio" name={`wf-${i}`} checked={f.richtig === true} onchange={() => (f.richtig = true)} /> wahr</label>
          <label class="checkbox"><input type="radio" name={`wf-${i}`} checked={f.richtig === false} onchange={() => (f.richtig = false)} /> falsch</label>
        </div>
      {:else if f.typ === 'zuordnung'}
        <div class="antworten">
          <span class="hinweis">Paare (die rechten Seiten werden gemischt angeboten)</span>
          {#each f.paare ?? [] as p, k (k)}
            <div class="paar">
              <input type="text" bind:value={p.links} aria-label={`Paar ${k + 1} links`} />
              <span aria-hidden="true">↔</span>
              <input type="text" bind:value={p.rechts} aria-label={`Paar ${k + 1} rechts`} />
              <button type="button" aria-label="Paar entfernen" disabled={(f.paare?.length ?? 0) <= 2} onclick={() => (f.paare = f.paare!.filter((_, x) => x !== k))}>✕</button>
            </div>
          {/each}
          <div><button type="button" onclick={() => (f.paare = [...(f.paare ?? []), { links: '', rechts: '' }])}>+ Paar</button></div>
        </div>
      {/if}
      <label>Erklärung (wird nach dem Antworten gezeigt, optional) <textarea rows="2" bind:value={f.erklaerung}></textarea></label>
    </section>
  {/each}

  <div class="knopfleiste">
    {#each TYPEN as t (t.typ)}
      <button type="button" onclick={() => (quiz.fragen = [...quiz.fragen, neueFrage(t.typ)])}>+ {t.label}</button>
    {/each}
  </div>
</fieldset>

<style>
  .quiz {
    border: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 0.75rem;
  }
  .einstellungen,
  .reihe {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem 1.25rem;
    align-items: end;
  }
  .einstellungen input[type='number'] {
    width: 6rem;
  }
  label {
    display: grid;
    gap: 0.2rem;
    font-weight: 600;
  }
  .frage {
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    padding: 0.6rem 0.8rem;
    display: grid;
    gap: 0.5rem;
  }
  .frage.hat-fehler {
    border: 2px solid var(--fehler);
  }
  .frage header {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
  }
  .frage header select {
    width: auto;
  }
  .aktionen {
    margin-left: auto;
    display: flex;
    gap: 0.25rem;
  }
  .antworten {
    display: grid;
    gap: 0.35rem;
  }
  .antwort,
  .paar {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
  .fehler {
    margin: 0;
    padding: 0.4rem 0.6rem 0.4rem 1.6rem;
    background: var(--fehler-flaeche);
    color: var(--fehler);
    border-radius: var(--radius);
    font-size: 0.9rem;
  }
</style>
