<script lang="ts">
  /**
   * Datei auswählen (vorhandene Medien) oder neu hochladen. Beim Hochladen sind
   * Alternativtext und die Bestätigung der Rechte Pflicht.
   */
  import type { MediumKurz } from './typen';

  interface Props {
    medien: MediumKurz[];
    gewaehlt: string | undefined;
    /** nur Bilder oder nur PDFs anbieten */
    art: 'bild' | 'datei';
    onwahl: (m: MediumKurz) => void;
  }
  let { medien = $bindable(), gewaehlt, art, onwahl }: Props = $props();

  let offen = $state(false);
  let modus = $state<'liste' | 'hochladen'>('liste');
  let suche = $state('');
  let fehler = $state('');
  let laeuft = $state(false);

  const passend = $derived(
    medien.filter(
      (m) =>
        (art === 'bild' ? m.mime_typ?.startsWith('image/') : true) &&
        (!suche || m.alt.toLowerCase().includes(suche.toLowerCase())),
    ),
  );
  const aktuell = $derived(medien.find((m) => m.id === gewaehlt));

  async function hochladen(e: SubmitEvent) {
    e.preventDefault();
    fehler = '';
    laeuft = true;
    try {
      const antwort = await fetch('/api/medien', { method: 'POST', body: new FormData(e.currentTarget as HTMLFormElement) });
      const daten = await antwort.json();
      if (!antwort.ok) throw new Error(daten.fehler ?? 'Hochladen fehlgeschlagen.');
      medien = [daten.medium, ...medien];
      onwahl(daten.medium);
      offen = false;
      modus = 'liste';
    } catch (err) {
      fehler = (err as Error).message;
    } finally {
      laeuft = false;
    }
  }
</script>

<div class="medienwahl">
  {#if aktuell}
    <div class="aktuell">
      {#if aktuell.mime_typ?.startsWith('image/')}
        <img src={aktuell.url} alt={aktuell.alt} />
      {:else}
        <span class="datei">📄</span>
      {/if}
      <span>{aktuell.alt}{#if aktuell.pruefen}<strong class="pruefen"> · Urheberrecht prüfen</strong>{/if}</span>
    </div>
  {:else if gewaehlt}
    <p class="leise">Datei {gewaehlt} (nicht in deiner Liste)</p>
  {/if}
  <button type="button" onclick={() => (offen = !offen)} aria-expanded={offen}>
    {gewaehlt ? 'Andere Datei wählen' : art === 'bild' ? 'Bild wählen oder hochladen' : 'Datei wählen oder hochladen'}
  </button>
  {#if art === 'bild'}
    <a class="skizze-link" href="/skizzen" target="_blank" rel="noopener">Skizze zeichnen ↗</a>
  {/if}

  {#if offen}
    <div class="dialog">
      <div class="knopfleiste" role="tablist">
        <button type="button" role="tab" aria-selected={modus === 'liste'} class:primaer={modus === 'liste'} onclick={() => (modus = 'liste')}>Vorhandene</button>
        <button type="button" role="tab" aria-selected={modus === 'hochladen'} class:primaer={modus === 'hochladen'} onclick={() => (modus = 'hochladen')}>Neu hochladen</button>
      </div>

      {#if modus === 'liste'}
        <input type="search" placeholder="Suchen (Beschreibung)" bind:value={suche} aria-label="Medien durchsuchen" />
        <ul class="raster">
          {#each passend.slice(0, 60) as m (m.id)}
            <li>
              <button type="button" class="kachel" class:gewaehlt={m.id === gewaehlt} onclick={() => { onwahl(m); offen = false; }} title={m.alt}>
                {#if m.mime_typ?.startsWith('image/')}
                  <img src={m.url} alt="" loading="lazy" />
                {:else}
                  <span class="datei">📄</span>
                {/if}
                <span class="text">{m.alt}</span>
                {#if m.pruefen}<span class="pruefen">prüfen</span>{/if}
              </button>
            </li>
          {:else}
            <li class="leise">Keine passenden Dateien.</li>
          {/each}
        </ul>
        {#if passend.length > 60}<p class="leise">{passend.length - 60} weitere – bitte die Suche verfeinern.</p>{/if}
      {:else}
        <form class="formular" onsubmit={hochladen}>
          {#if fehler}<p class="meldung fehler" role="alert">{fehler}</p>{/if}
          <label>
            Datei
            <input type="file" name="datei" required accept={art === 'bild' ? 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml' : 'application/pdf,image/*'} />
          </label>
          <label>
            Was ist zu sehen? (Alternativtext)
            <input type="text" name="alt" required minlength="5" placeholder="z. B. Skizze: Balken mit zwei Lagern und Einzellast" />
          </label>
          <label>
            Urheber (optional)
            <input type="text" name="urheber" placeholder="z. B. eigener Name" />
          </label>
          <label class="checkbox">
            <input type="checkbox" name="rechte" value="ja" required />
            Ich habe die Datei selbst erstellt oder besitze die Rechte, sie hier zu veröffentlichen.
          </label>
          <label class="checkbox">
            <input type="checkbox" name="pruefen" value="ja" />
            Unsicher, ob ich sie verwenden darf (z. B. aus einem Buch) – nur intern anzeigen, nie veröffentlichen.
          </label>
          <div><button type="submit" class="primaer" disabled={laeuft}>{laeuft ? 'Lädt hoch …' : 'Hochladen'}</button></div>
        </form>
      {/if}
    </div>
  {/if}
</div>

<style>
  .medienwahl {
    display: grid;
    gap: 0.5rem;
    justify-items: start;
  }
  .aktuell {
    display: flex;
    gap: 0.75rem;
    align-items: center;
  }
  .aktuell img {
    max-height: 6rem;
    max-width: 10rem;
    background: #fff;
    border-radius: 0.25rem;
  }
  .dialog {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    padding: 0.75rem;
    display: grid;
    gap: 0.6rem;
    background: var(--flaeche);
  }
  .raster {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
    gap: 0.5rem;
    max-height: 22rem;
    overflow-y: auto;
  }
  .kachel {
    display: grid;
    gap: 0.25rem;
    width: 100%;
    height: 100%;
    padding: 0.35rem;
    font-size: 0.78rem;
    text-align: left;
    background: var(--hintergrund);
    align-content: start;
  }
  .kachel.gewaehlt {
    outline: 3px solid var(--akzent);
  }
  .kachel img {
    width: 100%;
    height: 5rem;
    object-fit: contain;
    background: #fff;
  }
  .kachel .text {
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  .datei {
    font-size: 2rem;
  }
  .pruefen {
    color: var(--fehler);
    font-weight: 700;
  }
</style>
