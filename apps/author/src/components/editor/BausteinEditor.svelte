<script lang="ts">
  /**
   * Editor für den Inhalt eines Bausteins: Blöcke und Abschlussquiz. Speichern legt eine neue
   * Version an (die alte bleibt im Verlauf). Geprüft wird mit denselben Schemas wie beim Build.
   */
  import BlockListe from './BlockListe.svelte';
  import QuizEditor from './QuizEditor.svelte';
  import { bloeckeSchema, BLOCKTYPEN } from '@core/schemas/bloecke';
  import { quizSchema } from '@core/schemas/inhalte';
  import { bereinigen, type EditorBlock, type EditorQuiz, type Fehler, type MediumKurz } from './typen';

  interface Props {
    bausteinId: string;
    startBloecke: EditorBlock[];
    startQuiz: EditorQuiz | null;
    startMedien: MediumKurz[];
    schreibgeschuetzt: boolean;
    eingereicht: boolean;
  }
  const { bausteinId, startBloecke, startQuiz, startMedien, schreibgeschuetzt, eingereicht }: Props = $props();
  const klonen = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

  let bloecke = $state<EditorBlock[]>(klonen(startBloecke));
  let quiz = $state<EditorQuiz>((startQuiz ? klonen(startQuiz) : null) ?? { bestehensgrenze: 0.7, mischen: false, fragen: [] });
  let medien = $state<MediumKurz[]>(startMedien);
  let tab = $state<'inhalt' | 'quiz'>('inhalt');
  let kommentar = $state('');
  let blockFehler = $state<Fehler[]>([]);
  let quizFehler = $state<Fehler[]>([]);
  let meldung = $state<{ art: 'erfolg' | 'fehler' | 'info'; text: string } | null>(null);
  let speichert = $state(false);

  const stand = () => JSON.stringify({ b: $state.snapshot(bloecke), q: $state.snapshot(quiz) });
  let gespeicherterStand = $state(stand());
  const geaendert = $derived(stand() !== gespeicherterStand);

  $effect(() => {
    const warnen = (e: BeforeUnloadEvent) => {
      if (geaendert) e.preventDefault();
    };
    window.addEventListener('beforeunload', warnen);
    return () => window.removeEventListener('beforeunload', warnen);
  });

  const BLOCKTYP_LISTE = BLOCKTYPEN.map((b) => b.typ);

  function pruefen() {
    const roh = $state.snapshot(bloecke).map(bereinigen);
    const b = bloeckeSchema.safeParse(roh);
    blockFehler = b.success ? [] : b.error.issues.map((i) => ({ pfad: i.path as (string | number)[], meldung: i.message }));
    const q = $state.snapshot(quiz);
    let quizDaten = null;
    if (q.fragen.length) {
      const bereinigt = {
        ...q,
        fragen: q.fragen.map((f) => {
          const kopie = { ...f };
          if (!kopie.erklaerung?.trim()) delete kopie.erklaerung;
          if (kopie.typ === 'zahl' && !kopie.einheit?.trim()) delete kopie.einheit;
          return kopie;
        }),
      };
      const r = quizSchema.safeParse(bereinigt);
      quizFehler = r.success ? [] : r.error.issues.map((i) => ({ pfad: i.path as (string | number)[], meldung: i.message }));
      quizDaten = r.success ? r.data : null;
    } else quizFehler = [];
    return { ok: b.success && quizFehler.length === 0, bloecke: b.success ? b.data : null, quiz: quizDaten };
  }

  async function speichern() {
    meldung = null;
    const p = pruefen();
    if (!p.ok) {
      tab = blockFehler.length ? 'inhalt' : 'quiz';
      meldung = { art: 'fehler', text: 'Bitte die markierten Stellen korrigieren – dann speichern.' };
      return;
    }
    speichert = true;
    try {
      const antwort = await fetch(`/api/bausteine/${bausteinId}/version`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bloecke: p.bloecke, quiz: p.quiz, kommentar: kommentar || undefined }),
      });
      const daten = await antwort.json();
      if (!antwort.ok) {
        const liste: Fehler[] = daten.fehler ?? [];
        blockFehler = liste.filter((f) => f.pfad[0] === 'bloecke').map((f) => ({ ...f, pfad: f.pfad.slice(1) }));
        quizFehler = liste.filter((f) => f.pfad[0] === 'quiz').map((f) => ({ ...f, pfad: f.pfad.slice(1) }));
        throw new Error(liste.filter((f) => f.pfad.length === 0).map((f) => f.meldung).join(' ') || 'Speichern fehlgeschlagen.');
      }
      gespeicherterStand = stand();
      kommentar = '';
      if (daten.unveraendert) meldung = { art: 'info', text: 'Keine Änderungen – nichts zu speichern.' };
      else {
        meldung = { art: 'erfolg', text: `Gespeichert als Version ${daten.version.nummer}.` };
        // Status und Verlauf in der Seite aktualisieren
        setTimeout(() => location.reload(), 600);
      }
    } catch (e) {
      meldung = { art: 'fehler', text: (e as Error).message };
    } finally {
      speichert = false;
    }
  }

  function tastatur(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      if (!schreibgeschuetzt) speichern();
    }
  }
</script>

<svelte:window onkeydown={tastatur} />

<div class="editor">
  <div class="leiste">
    <div class="knopfleiste" role="tablist">
      <button type="button" role="tab" aria-selected={tab === 'inhalt'} class:primaer={tab === 'inhalt'} onclick={() => (tab = 'inhalt')}>
        Inhalt ({bloecke.length} Blöcke){blockFehler.length ? ' ⚠' : ''}
      </button>
      <button type="button" role="tab" aria-selected={tab === 'quiz'} class:primaer={tab === 'quiz'} onclick={() => (tab = 'quiz')}>
        Quiz ({quiz.fragen.length} Fragen){quizFehler.length ? ' ⚠' : ''}
      </button>
    </div>
    {#if !schreibgeschuetzt}
      <div class="speichern">
        <input type="text" bind:value={kommentar} placeholder="Was wurde geändert? (optional)" aria-label="Kommentar zur Version" maxlength="500" />
        <button type="button" class="primaer" disabled={speichert || !geaendert} onclick={speichern} title="Strg+S">
          {speichert ? 'Speichert …' : geaendert ? 'Speichern' : 'Gespeichert'}
        </button>
      </div>
    {/if}
  </div>
  {#if eingereicht && geaendert}
    <p class="meldung warnung">Der Baustein ist zur Prüfung eingereicht. Wenn du jetzt speicherst, geht er zurück in den Entwurf und muss neu eingereicht werden.</p>
  {/if}
  {#if meldung}
    <p class="meldung {meldung.art}" role={meldung.art === 'fehler' ? 'alert' : 'status'}>{meldung.text}</p>
  {/if}

  <div hidden={tab !== 'inhalt'}>
    {#if bloecke.length === 0}
      <p class="leise">Noch keine Blöcke. Füge unten den ersten Block ein – meist einen Text.</p>
    {/if}
    <BlockListe bind:bloecke bind:medien erlaubt={BLOCKTYP_LISTE} fehler={blockFehler} {schreibgeschuetzt} />
  </div>
  <div hidden={tab !== 'quiz'}>
    <QuizEditor bind:quiz fehler={quizFehler} {schreibgeschuetzt} />
  </div>
</div>

<style>
  .editor {
    display: grid;
    gap: 0.75rem;
  }
  .leiste {
    position: sticky;
    top: 0;
    z-index: 5;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.5rem 0;
    background: var(--hintergrund);
    border-bottom: 1px solid var(--rand);
  }
  .speichern {
    display: flex;
    gap: 0.5rem;
    flex: 1 1 20rem;
    justify-content: flex-end;
  }
  .speichern input {
    max-width: 22rem;
  }
</style>
