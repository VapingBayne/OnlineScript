<!--
  Volltextsuche über alle Unterkapitel (Pagefind-Index, läuft komplett im Browser).
  Der Suchbegriff steht in der URL (?q=…), damit Suchergebnisse verlinkbar sind.
-->
<script lang="ts">
  import { onMount } from 'svelte';

  interface Props {
    /** Basis-URL der Seite (import.meta.env.BASE_URL) */
    basis: string;
    /** Fächer für den Filter */
    faecher: string[];
  }

  let { basis, faecher }: Props = $props();

  // Minimale Typen der Pagefind-Browser-API
  interface Unterergebnis {
    title: string;
    url: string;
    excerpt: string;
  }
  interface Treffer {
    url: string;
    excerpt: string;
    meta: { title?: string; kapitel?: string };
    filters: { fach?: string[] };
    sub_results: Unterergebnis[];
  }
  interface Pagefind {
    options(o: Record<string, unknown>): Promise<void>;
    init(): Promise<void>;
    debouncedSearch(
      begriff: string,
      optionen?: { filters?: Record<string, string> },
      ms?: number,
    ): Promise<{ results: { data(): Promise<Treffer> }[] } | null>;
  }

  const MAX = 20;
  const uid = $props.id();

  let pagefind: Pagefind | undefined;
  let zustand = $state<'laden' | 'bereit' | 'fehlt'>('laden');
  let begriff = $state('');
  let fach = $state('');
  let treffer = $state<Treffer[]>([]);
  let anzahl = $state(0);
  let sucht = $state(false);

  const wurzel = basis.replace(/\/$/, '');

  onMount(async () => {
    const params = new URLSearchParams(location.search);
    begriff = params.get('q') ?? '';
    fach = params.get('fach') ?? '';
    try {
      pagefind = (await import(/* @vite-ignore */ `${wurzel}/pagefind/pagefind.js`)) as Pagefind;
      await pagefind.options({ baseUrl: `${wurzel}/`, excerptLength: 24 });
      await pagefind.init();
      zustand = 'bereit';
      void suchen();
    } catch {
      zustand = 'fehlt';
    }
  });

  async function suchen() {
    const url = new URL(location.href);
    if (begriff) url.searchParams.set('q', begriff);
    else url.searchParams.delete('q');
    if (fach) url.searchParams.set('fach', fach);
    else url.searchParams.delete('fach');
    history.replaceState(null, '', url);

    if (!pagefind) return;
    const text = begriff.trim();
    if (!text) {
      treffer = [];
      anzahl = 0;
      return;
    }
    sucht = true;
    const antwort = await pagefind.debouncedSearch(text, fach ? { filters: { fach } } : {}, 200);
    if (antwort === null) return; // von einer neueren Eingabe überholt
    anzahl = antwort.results.length;
    treffer = await Promise.all(antwort.results.slice(0, MAX).map((r) => r.data()));
    sucht = false;
  }

  /** Unterergebnisse (Abschnitte), ohne den Seitenanfang selbst */
  function abschnitte(t: Treffer): Unterergebnis[] {
    return t.sub_results
      .filter((s) => s.url.includes('#') && !s.url.endsWith('#lernziele'))
      .slice(0, 3);
  }
</script>

<div class="suche">
  <form role="search" onsubmit={(e) => e.preventDefault()}>
    <label for="{uid}-q" class="sr-only">Suchbegriff</label>
    <input
      id="{uid}-q"
      type="search"
      bind:value={begriff}
      oninput={suchen}
      placeholder="z. B. Biegespannung, Seilreibung, Ritterschnitt …"
      autocomplete="off"
    />
    {#if faecher.length > 1}
      <label for="{uid}-fach" class="sr-only">Fach</label>
      <select id="{uid}-fach" bind:value={fach} onchange={suchen}>
        <option value="">alle Fächer</option>
        {#each faecher as f (f)}
          <option value={f}>{f}</option>
        {/each}
      </select>
    {/if}
  </form>

  <div aria-live="polite">
    {#if zustand === 'laden'}
      <p class="leise">Suche wird geladen …</p>
    {:else if zustand === 'fehlt'}
      <p class="hinweis">
        Der Suchindex ist noch nicht vorhanden. Er wird mit <code>npm run build</code> erstellt
        (danach funktioniert die Suche auch mit <code>npm run dev</code>).
      </p>
    {:else if begriff.trim() && !sucht}
      <p class="leise">
        {#if anzahl === 0}
          Keine Treffer für „{begriff}“.
        {:else}
          {anzahl} Treffer für „{begriff}“{anzahl > MAX
            ? ` – die ersten ${MAX} werden angezeigt`
            : ''}.
        {/if}
      </p>
    {/if}
  </div>

  {#if treffer.length > 0}
    <ol class="treffer">
      {#each treffer as t (t.url)}
        <li>
          <p class="ort leise">
            {#if t.filters.fach?.[0]}{t.filters.fach[0]} · {/if}{t.meta.kapitel ?? ''}
          </p>
          <a class="titel" href={t.url}>{t.meta.title ?? t.url}</a>
          <!-- Pagefind liefert den Auszug HTML-maskiert, nur <mark> ist enthalten -->
          <p class="auszug">{@html t.excerpt}</p>
          {#if abschnitte(t).length > 0}
            <ul class="abschnitte">
              {#each abschnitte(t) as s (s.url)}
                <li>
                  <a href={s.url}>{s.title}</a>
                  <span class="auszug">{@html s.excerpt}</span>
                </li>
              {/each}
            </ul>
          {/if}
        </li>
      {/each}
    </ol>
  {/if}
</div>

<style>
  form {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 1rem 0;
  }

  input,
  select {
    font: inherit;
    color: var(--text);
    background: var(--hintergrund);
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    padding: 0.6rem 0.75rem;
    min-height: 2.75rem;
  }

  input {
    flex: 1 1 16rem;
    font-size: 1.1rem;
  }

  input:focus,
  select:focus {
    outline: 2px solid var(--fach-farbe, currentColor);
    outline-offset: 1px;
  }

  .hinweis {
    border-left: 4px solid var(--rand);
    padding: 0.25rem 0.75rem;
  }

  .treffer {
    list-style: none;
    padding: 0;
    margin: 1rem 0;
  }

  .treffer > li {
    padding: 0.9rem 0;
    border-bottom: 1px solid var(--rand);
  }

  .ort {
    margin: 0;
    font-size: 0.85rem;
  }

  .titel {
    font-size: 1.15rem;
    font-weight: 600;
  }

  .auszug {
    margin: 0.25rem 0 0;
    font-size: 0.95rem;
  }

  .auszug :global(mark) {
    background: color-mix(in srgb, var(--fach-farbe, #f5c400) 30%, transparent);
    color: inherit;
    padding: 0 0.1em;
    border-radius: 2px;
  }

  .abschnitte {
    margin: 0.4rem 0 0;
    padding-left: 1.2rem;
    font-size: 0.9rem;
  }

  .abschnitte li {
    margin: 0.2rem 0;
  }

  .abschnitte .auszug {
    display: block;
    font-size: 0.85rem;
    color: var(--text-leise);
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
</style>
