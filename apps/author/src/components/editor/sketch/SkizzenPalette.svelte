<script lang="ts">
  /** Symbolleiste: Symbole nach Gruppen, Klick wählt das Symbol zum Einfügen */
  import { GRUPPEN, SYMBOLE } from '@core/sketch/registry';
  import { elementGrenzen, elementSvg } from '@core/sketch/render';
  import { neuesElement } from '@core/sketch/edit';

  import type { Bereich } from '@core/sketch/types';

  interface Props {
    aktiv: string | null;
    /** Fachgebiet, dessen Gruppen angezeigt werden (Beschriftung immer) */
    bereich: Bereich | 'alle';
    onwahl: (typ: string | null) => void;
    /** Zeiger auf einem Symbol gedrückt – der Editor entscheidet, ob daraus Ziehen wird */
    onziehen: (typ: string, e: PointerEvent) => void;
  }
  let { aktiv, bereich, onwahl, onziehen }: Props = $props();
  const gruppen = $derived(GRUPPEN.filter((g) => bereich === 'alle' || !g.bereiche || g.bereiche.includes(bereich)));

  /** Vorschaubild je Symbol (ohne Beschriftung, außer beim Text) */
  const symbole = SYMBOLE.map((def) => {
    const el = neuesElement(def.typ, [0, 0]);
    el.props = { ...el.props, name: '', text: def.typ === 'text' ? 'Abc' : def.typ === 'hinweislinie' ? 'T' : '' };
    const b = elementGrenzen(el) ?? { x1: -10, y1: -10, x2: 10, y2: 10 };
    const rand = 4;
    return {
      def,
      svg: elementSvg(el),
      viewBox: `${b.x1 - rand} ${b.y1 - rand} ${b.x2 - b.x1 + 2 * rand} ${b.y2 - b.y1 + 2 * rand}`,
    };
  });
</script>

<div class="palette" role="toolbar" aria-label="Symbole" aria-orientation="vertical">
  {#each gruppen as g (g.id)}
    {@const liste = symbole.filter((s) => s.def.gruppe === g.id)}
    {#if liste.length > 0}
      <h3>{g.label}</h3>
      <div class="raster">
        {#each liste as s (s.def.typ)}
          <button
            type="button"
            class:aktiv={aktiv === s.def.typ}
            aria-pressed={aktiv === s.def.typ}
            title={s.def.punktweise
              ? `${s.def.label} – wählen und Punkt für Punkt zeichnen, oder auf die Zeichenfläche ziehen`
              : `${s.def.label} – auf die Zeichenfläche ziehen oder wählen und auf die Fläche tippen`}
            onclick={() => onwahl(aktiv === s.def.typ ? null : s.def.typ)}
            onpointerdown={(e) => onziehen(s.def.typ, e)}
          >
            <svg viewBox={s.viewBox} width="34" height="22" aria-hidden="true" font-family="Arial, Helvetica, sans-serif" font-size="15">
              {@html s.svg}
            </svg>
            <span>{s.def.kurz ?? s.def.label}</span>
          </button>
        {/each}
      </div>
    {/if}
  {/each}
</div>

<style>
  .palette {
    display: grid;
    gap: 0.25rem;
    align-content: start;
  }
  h3 {
    margin: 0.35rem 0 0.1rem;
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-leise);
  }
  .raster {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.2rem;
  }
  button {
    display: grid;
    justify-items: center;
    gap: 0.1rem;
    padding: 0.2rem 0.1rem;
    font-size: 0.66rem;
    line-height: 1.05;
    min-width: 0;
    cursor: grab;
    /* waagrechtes Ziehen gehört dem Editor (Drag & Drop), senkrecht scrollt die Leiste */
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
  }
  button span {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  button svg {
    background: #fff;
    border-radius: 3px;
  }
  button.aktiv {
    outline: 2px solid var(--akzent);
    outline-offset: -2px;
    background: var(--flaeche-2);
  }
</style>
