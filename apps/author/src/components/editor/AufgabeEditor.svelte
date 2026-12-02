<script lang="ts">
  /** Editor für eine Aufgabe (Übungsbeispiel): Angabe, Skizze, Ergebnis, Lösungsweg */
  import MarkdownFeld from './MarkdownFeld.svelte';
  import MedienWahl from './MedienWahl.svelte';
  import { aufgabeInhaltSchema } from '@core/schemas/inhalte';
  import type { Fehler, MediumKurz } from './typen';

  interface Inhalt {
    titel: string;
    angabe: string;
    ergebnis: string;
    loesungsweg: string;
    bild?: string;
    bild_alt?: string;
  }
  interface Props {
    aufgabeId: string;
    start: Inhalt;
    startMedien: MediumKurz[];
    schreibgeschuetzt: boolean;
    eingereicht: boolean;
  }
  const { aufgabeId, start, startMedien, schreibgeschuetzt, eingereicht }: Props = $props();

  let inhalt = $state<Inhalt>(JSON.parse(JSON.stringify(start)) as Inhalt);
  let medien = $state<MediumKurz[]>(startMedien);
  let kommentar = $state('');
  let fehler = $state<Fehler[]>([]);
  let meldung = $state<{ art: 'erfolg' | 'fehler' | 'info'; text: string } | null>(null);
  let speichert = $state(false);
  const stand = () => JSON.stringify($state.snapshot(inhalt));
  let gespeichert = $state(stand());
  const geaendert = $derived(stand() !== gespeichert);

  $effect(() => {
    const warnen = (e: BeforeUnloadEvent) => {
      if (geaendert) e.preventDefault();
    };
    window.addEventListener('beforeunload', warnen);
    return () => window.removeEventListener('beforeunload', warnen);
  });

  const fehlerFuer = (feld: string) => fehler.filter((f) => f.pfad[0] === feld).map((f) => f.meldung);

  async function speichern() {
    meldung = null;
    const roh = { ...$state.snapshot(inhalt) };
    if (!roh.bild) {
      delete roh.bild;
      delete roh.bild_alt;
    }
    const p = aufgabeInhaltSchema.safeParse(roh);
    if (!p.success) {
      fehler = p.error.issues.map((i) => ({ pfad: i.path as (string | number)[], meldung: i.message }));
      meldung = { art: 'fehler', text: 'Bitte die markierten Felder ausfüllen.' };
      return;
    }
    fehler = [];
    speichert = true;
    try {
      const antwort = await fetch(`/api/aufgaben/${aufgabeId}/version`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inhalt: p.data, kommentar: kommentar || undefined }),
      });
      const daten = await antwort.json();
      if (!antwort.ok) throw new Error((daten.fehler as Fehler[] | undefined)?.map((f) => f.meldung).join(' ') || 'Speichern fehlgeschlagen.');
      gespeichert = stand();
      kommentar = '';
      if (daten.unveraendert) meldung = { art: 'info', text: 'Keine Änderungen.' };
      else {
        meldung = { art: 'erfolg', text: `Gespeichert als Version ${daten.version.nummer}.` };
        setTimeout(() => location.reload(), 600);
      }
    } catch (e) {
      meldung = { art: 'fehler', text: (e as Error).message };
    } finally {
      speichert = false;
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      if (!schreibgeschuetzt) speichern();
    }
  }}
/>

<div class="aufgabe-editor">
  {#if !schreibgeschuetzt}
    <div class="leiste">
      <input type="text" bind:value={kommentar} placeholder="Was wurde geändert? (optional)" aria-label="Kommentar zur Version" />
      <button type="button" class="primaer" disabled={speichert || !geaendert} onclick={speichern}>
        {speichert ? 'Speichert …' : geaendert ? 'Speichern' : 'Gespeichert'}
      </button>
    </div>
  {/if}
  {#if eingereicht && geaendert}
    <p class="meldung warnung">Die Aufgabe ist eingereicht. Speichern setzt sie zurück in den Entwurf.</p>
  {/if}
  {#if meldung}<p class="meldung {meldung.art}" role={meldung.art === 'fehler' ? 'alert' : 'status'}>{meldung.text}</p>{/if}

  <fieldset disabled={schreibgeschuetzt}>
    <label>
      Titel
      <input type="text" bind:value={inhalt.titel} placeholder="z. B. Einzellast außermittig" />
      {#each fehlerFuer('titel') as m (m)}<span class="feldfehler">{m}</span>{/each}
    </label>
    <MarkdownFeld bind:wert={inhalt.angabe} label="Angabe" zeilen={5} />
    {#each fehlerFuer('angabe') as m (m)}<span class="feldfehler">{m}</span>{/each}

    <div class="bild">
      <span class="feldname">Skizze (optional)</span>
      <MedienWahl
        bind:medien
        gewaehlt={inhalt.bild}
        art="bild"
        onwahl={(m) => {
          inhalt.bild = m.id;
          if (!(inhalt.bild_alt ?? '').trim()) inhalt.bild_alt = m.alt;
        }}
      />
      {#if inhalt.bild}
        <label>
          Beschreibung der Skizze (Alternativtext)
          <input type="text" bind:value={inhalt.bild_alt} />
          {#each fehlerFuer('bild_alt') as m (m)}<span class="feldfehler">{m}</span>{/each}
        </label>
        <div><button type="button" class="link-knopf" onclick={() => { inhalt.bild = undefined; inhalt.bild_alt = undefined; }}>Skizze entfernen</button></div>
      {/if}
    </div>

    <MarkdownFeld bind:wert={inhalt.ergebnis} label="Ergebnis (kurz)" zeilen={2} />
    {#each fehlerFuer('ergebnis') as m (m)}<span class="feldfehler">{m}</span>{/each}
    <MarkdownFeld bind:wert={inhalt.loesungsweg} label="Lösungsweg – jeder Schritt in eigener Zeile (Werkzeug „Rechenweg“)" zeilen={10} />
    {#each fehlerFuer('loesungsweg') as m (m)}<span class="feldfehler">{m}</span>{/each}
  </fieldset>
</div>

<style>
  .aufgabe-editor {
    display: grid;
    gap: 0.75rem;
  }
  .leiste {
    position: sticky;
    top: 0;
    z-index: 5;
    display: flex;
    gap: 0.5rem;
    justify-content: flex-end;
    padding: 0.5rem 0;
    background: var(--hintergrund);
    border-bottom: 1px solid var(--rand);
  }
  .leiste input {
    max-width: 22rem;
  }
  fieldset {
    border: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 0.9rem;
    min-width: 0;
  }
  label,
  .bild {
    display: grid;
    gap: 0.25rem;
    font-weight: 600;
  }
  .feldfehler {
    color: var(--fehler);
    font-size: 0.9rem;
    font-weight: 600;
  }
</style>
