<script lang="ts">
  /**
   * Textfeld für Markdown mit Formeln: Werkzeugleiste und Live-Vorschau (KaTeX, wie auf der Lernseite).
   * Formelfehler werden sofort angezeigt.
   */
  import { markdownZuHtml } from '@core/lib/markdown';

  interface Props {
    wert?: string;
    label: string;
    zeilen?: number;
    /** Vorschau in einem Rahmen (z. B. Merksatz-Kasten) */
    rahmen?: 'merksatz' | undefined;
  }
  let { wert = $bindable(''), label, zeilen = 6, rahmen }: Props = $props();

  let feld: HTMLTextAreaElement | undefined = $state();
  let html = $state('');
  let formelFehler = $state<string[]>([]);
  const id = `md-${Math.random().toString(36).slice(2, 9)}`;

  // Vorschau verzögert neu berechnen (nicht bei jedem Tastendruck)
  $effect(() => {
    const text = wert;
    const zeit = setTimeout(async () => {
      try {
        html = await markdownZuHtml(text || '');
        const fehler = [...html.matchAll(/class="katex-error"[^>]*title="([^"]*)"/g)].map((m) =>
          m[1]!.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&'),
        );
        formelFehler = fehler;
      } catch (e) {
        html = '';
        formelFehler = [(e as Error).message];
      }
    }, 250);
    return () => clearTimeout(zeit);
  });

  /** Text an der Cursorposition einfügen bzw. die Auswahl einschließen */
  function einfuegen(vor: string, nach = '', platzhalter = '') {
    if (!feld) return;
    const { selectionStart: a, selectionEnd: e } = feld;
    const auswahl = wert.slice(a, e) || platzhalter;
    wert = wert.slice(0, a) + vor + auswahl + nach + wert.slice(e);
    const cursor = a + vor.length;
    requestAnimationFrame(() => {
      feld!.focus();
      feld!.setSelectionRange(cursor, cursor + auswahl.length);
    });
  }

  /** neue Zeile(n) als eigener Absatz */
  const absatz = (text: string) => {
    const davor = feld && feld.selectionStart > 0 && !wert.slice(0, feld.selectionStart).endsWith('\n\n') ? '\n\n' : '';
    einfuegen(davor + text, '\n\n');
  };

  const werkzeuge = [
    { titel: 'Fett', zeichen: 'F', aktion: () => einfuegen('**', '**', 'fett') },
    { titel: 'Kursiv', zeichen: 'K', aktion: () => einfuegen('*', '*', 'kursiv') },
    { titel: 'Überschrift', zeichen: 'Ü', aktion: () => absatz('## Überschrift') },
    { titel: 'Aufzählung', zeichen: '•', aktion: () => absatz('- erster Punkt\n- zweiter Punkt') },
    { titel: 'Formel im Text', zeichen: '$x$', aktion: () => einfuegen('$', '$', 'F_A') },
    { titel: 'Formel (eigene Zeile)', zeichen: '$$', aktion: () => absatz('$$\nF = m \\cdot a\n$$') },
    {
      titel: 'Rechenweg (Schritt für Schritt)',
      zeichen: '⇣ Rechenweg',
      aktion: () =>
        absatz(
          '$$\n\\begin{aligned}\nF_B \\cdot l - F \\cdot a &= 0 && \\mid + F \\cdot a \\\\\nF_B \\cdot l &= F \\cdot a && \\mid : l \\\\\nF_B &= \\frac{F \\cdot a}{l}\n\\end{aligned}\n$$',
        ),
    },
    { titel: 'Bruch', zeichen: 'a/b', aktion: () => einfuegen('\\frac{', '}{b}', 'a') },
    { titel: 'Einheit', zeichen: 'kN', aktion: () => einfuegen('\\,\\text{', '}', 'kN') },
    { titel: 'Tabelle', zeichen: '▦', aktion: () => absatz('| Größe | Wert |\n|---|---|\n| $F$ | 10 kN |') },
  ];
</script>

<div class="md-feld">
  <label for={id}>{label}</label>
  <div class="werkzeuge" role="toolbar" aria-label="Formatieren">
    {#each werkzeuge as w (w.titel)}
      <button type="button" title={w.titel} aria-label={w.titel} onclick={w.aktion}>{w.zeichen}</button>
    {/each}
    <a
      class="hilfe"
      href="/hilfe/formeln"
      target="_blank"
      rel="noopener"
      title="Hilfe zu Formeln und Text, Anleitung für eine KI (öffnet einen neuen Tab)"
    >? Hilfe</a>
  </div>
  <div class="spalten">
    <textarea {id} bind:this={feld} bind:value={wert} rows={zeilen} spellcheck="true" lang="de-AT"></textarea>
    <div class="vorschau" aria-label="Vorschau" class:merksatz={rahmen === 'merksatz'}>
      {#if wert.trim()}
        {@html html}
      {:else}
        <p class="leer">Vorschau</p>
      {/if}
    </div>
  </div>
  {#if formelFehler.length}
    <p class="formelfehler" role="alert">
      ⚠ Formelfehler: {formelFehler.join(' · ')}
    </p>
  {/if}
</div>

<style>
  .md-feld {
    display: grid;
    gap: 0.3rem;
  }
  label {
    font-weight: 600;
  }
  .werkzeuge {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }
  .werkzeuge button {
    padding: 0.15rem 0.5rem;
    font-size: 0.85rem;
  }
  .hilfe {
    margin-left: auto;
    align-self: center;
    font-size: 0.85rem;
  }
  .spalten {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
    align-items: start;
  }
  @media (max-width: 50rem) {
    .spalten {
      grid-template-columns: 1fr;
    }
  }
  .vorschau {
    border: 1px dashed var(--rand);
    border-radius: var(--radius);
    padding: 0.25rem 0.75rem;
    min-height: 3rem;
    overflow-x: auto;
    background: var(--hintergrund);
  }
  .vorschau.merksatz {
    background: var(--merksatz-flaeche);
    border: 1px solid var(--merksatz-rand);
    border-left-width: 5px;
  }
  .leer {
    color: var(--text-leise);
    font-style: italic;
  }
  .formelfehler {
    margin: 0;
    color: var(--fehler);
    font-size: 0.9rem;
  }
</style>
