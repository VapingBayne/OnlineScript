<!--
  Einfeldträger mit Einzellast: Festlager A, Loslager B.
  Last per Schieberegler/Zahlenfeld oder durch Ziehen verschieben,
  Auflagerkräfte live mit maßstäblichen Pfeilen und eingesetzten Werten.
-->
<script lang="ts">
  import katex from 'katex';
  import Regler from '../Regler.svelte';
  import { auflagerkraefte } from '@core/lib/mechanics/einfeldtraeger';
  import { formatZahl, zahlLatex } from '@core/lib/format';

  interface Props {
    /** Stützweite l in m */
    laenge?: number;
    /** Last F in kN */
    last?: number;
    /** Abstand a der Last vom Lager A in m (Standard: Trägermitte) */
    position?: number;
    /** größte einstellbare Last in kN (bestimmt den Kräftemaßstab) */
    maxLast?: number;
    /** größte einstellbare Stützweite in m */
    maxLaenge?: number;
  }

  let { laenge = 6, last = 10, position, maxLast = 50, maxLaenge = 12 }: Props = $props();

  const uid = $props.id();

  // Startwerte aus den Props übernehmen; danach steuert die Simulation selbst.
  // svelte-ignore state_referenced_locally
  let l = $state(laenge);
  // svelte-ignore state_referenced_locally
  let F = $state(last);
  // svelte-ignore state_referenced_locally
  let aRoh = $state(position ?? laenge / 2);
  let freigemacht = $state(true);

  /** a darf nie größer als l sein */
  const a = $derived(Math.min(Math.max(aRoh, 0), l));
  const kraefte = $derived(auflagerkraefte(l, [{ F, a }]));

  // ---------------------------------------------------------------- Zeichnung
  const B = 640; // Breite der Zeichenfläche (SVG-Einheiten)
  const H = 340;
  const X0 = 70; // Lager A
  const X1 = 570; // Lager B
  const OBEN = 150; // Oberkante Träger
  const DICKE = 12;
  const UNTEN = OBEN + DICKE;
  const PFEIL_MAX = 115; // Pfeillänge bei maxLast

  // svelte-ignore state_referenced_locally
  const kraftMassstab = PFEIL_MAX / maxLast; // px pro kN
  const xLast = $derived(X0 + (a / l) * (X1 - X0));
  const lenF = $derived(F * kraftMassstab);
  const lenA = $derived(kraefte.F_A * kraftMassstab);
  const lenB = $derived(kraefte.F_B * kraftMassstab);
  const lastLinks = $derived(xLast < (X0 + X1) / 2);

  const kN = (x: number) => `${formatZahl(x, 2)} kN`;
  const m = (x: number) => `${formatZahl(x, 2)} m`;

  // ---------------------------------------------------------------- Ziehen
  let svg = $state<SVGSVGElement | null>(null);
  let zieht = $state(false);

  function aAusZeiger(e: PointerEvent): number {
    const r = svg!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * B;
    const roh = ((x - X0) / (X1 - X0)) * l;
    return Math.min(l, Math.max(0, Math.round(roh / 0.05) * 0.05));
  }

  function start(e: PointerEvent) {
    zieht = true;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    aRoh = aAusZeiger(e);
  }

  function bewegen(e: PointerEvent) {
    if (zieht) aRoh = aAusZeiger(e);
  }

  function ende() {
    zieht = false;
  }

  // ---------------------------------------------------------------- Formeln
  function tex(s: string): string {
    return katex.renderToString(s, { displayMode: true, throwOnError: false });
  }

  const unit = (x: number, einheit: string) => `${zahlLatex(x, 2)}\\,\\text{${einheit}}`;

  const formelB = $derived(
    tex(
      String.raw`\begin{aligned}
      \textstyle\sum M_A = 0:\quad & F_B \cdot l - F \cdot a = 0\\
      F_B &= \frac{F \cdot a}{l} = \frac{${unit(F, 'kN')} \cdot ${unit(a, 'm')}}{${unit(l, 'm')}} = \mathbf{${unit(kraefte.F_B, 'kN')}}
      \end{aligned}`,
    ),
  );

  const formelA = $derived(
    tex(
      String.raw`\begin{aligned}
      \textstyle\sum M_B = 0:\quad & -F_A \cdot l + F \cdot (l - a) = 0\\
      F_A &= \frac{F \cdot (l - a)}{l} = \frac{${unit(F, 'kN')} \cdot ${unit(l - a, 'm')}}{${unit(l, 'm')}} = \mathbf{${unit(kraefte.F_A, 'kN')}}
      \end{aligned}`,
    ),
  );

  const formelKontrolle = $derived(
    tex(
      String.raw`\textstyle\sum F_y = 0:\quad F_A + F_B - F = ${zahlLatex(kraefte.F_A, 2)} + ${zahlLatex(kraefte.F_B, 2)} - ${zahlLatex(F, 2)} = ${zahlLatex(kraefte.F_A + kraefte.F_B - F, 2)}\,\text{kN}\ \checkmark`,
    ),
  );
</script>

<figure class="simulation" aria-labelledby="{uid}-titel">
  <figcaption id="{uid}-titel">
    <strong>Simulation:</strong> Einfeldträger mit Einzellast
  </figcaption>

  <svg
    bind:this={svg}
    viewBox="0 0 {B} {H}"
    role="img"
    aria-label="Einfeldträger, Länge {m(l)}, Last {kN(F)} bei a = {m(a)}. Auflagerkräfte F_A = {kN(kraefte.F_A)}, F_B = {kN(kraefte.F_B)}."
  >
    <defs>
      <marker id="{uid}-spitze-last" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M0,0 L10,5 L0,10 z" class="f-last" />
      </marker>
      <marker id="{uid}-spitze-reaktion" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M0,0 L10,5 L0,10 z" class="f-reaktion" />
      </marker>
      <marker id="{uid}-mass" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="8" markerHeight="8" orient="auto">
        <path d="M5,0 L5,10" class="masslinie" />
      </marker>
    </defs>

    <!-- Lager (beim Freimachen blass, da durch Kräfte ersetzt) -->
    <g class="lager" class:blass={freigemacht}>
      <!-- Festlager A -->
      <path d="M{X0},{UNTEN} l-16,26 h32 z" />
      <line x1={X0 - 24} y1={UNTEN + 26} x2={X0 + 24} y2={UNTEN + 26} />
      {#each [-20, -10, 0, 10, 20] as dx (dx)}
        <line class="schraffur" x1={X0 + dx} y1={UNTEN + 26} x2={X0 + dx - 7} y2={UNTEN + 34} />
      {/each}
      <!-- Loslager B -->
      <path d="M{X1},{UNTEN} l-16,22 h32 z" />
      <line x1={X1 - 22} y1={UNTEN + 26} x2={X1 + 22} y2={UNTEN + 26} />
      <line x1={X1 - 24} y1={UNTEN + 31} x2={X1 + 24} y2={UNTEN + 31} />
      {#each [-20, -10, 0, 10, 20] as dx (dx)}
        <line class="schraffur" x1={X1 + dx} y1={UNTEN + 31} x2={X1 + dx - 7} y2={UNTEN + 39} />
      {/each}
    </g>
    <text x={X0} y={UNTEN + 56} class="lagername" text-anchor="middle">A</text>
    <text x={X1} y={UNTEN + 56} class="lagername" text-anchor="middle">B</text>

    <!-- Träger -->
    <rect x={X0 - 10} y={OBEN} width={X1 - X0 + 20} height={DICKE} rx="2" class="traeger" />

    <!-- Auflagerkräfte -->
    {#if freigemacht}
      {#if lenA > 0.5}
        <line
          x1={X0}
          y1={UNTEN + lenA}
          x2={X0}
          y2={UNTEN + 1}
          class="pfeil reaktion"
          marker-end="url(#{uid}-spitze-reaktion)"
        />
      {/if}
      <text x={X0 + 10} y={UNTEN + Math.max(lenA, 20) - 4} class="beschriftung reaktion-text">
        F<tspan class="index" dy="4">A</tspan><tspan dy="-4">&#160;= {kN(kraefte.F_A)}</tspan>
      </text>
      {#if lenB > 0.5}
        <line
          x1={X1}
          y1={UNTEN + lenB}
          x2={X1}
          y2={UNTEN + 1}
          class="pfeil reaktion"
          marker-end="url(#{uid}-spitze-reaktion)"
        />
      {/if}
      <text x={X1 - 10} y={UNTEN + Math.max(lenB, 20) - 4} class="beschriftung reaktion-text" text-anchor="end">
        F<tspan class="index" dy="4">B</tspan><tspan dy="-4">&#160;= {kN(kraefte.F_B)}</tspan>
      </text>
    {/if}

    <!-- Last (ziehbar) -->
    <g
      class="last"
      class:zieht
      onpointerdown={start}
      onpointermove={bewegen}
      onpointerup={ende}
      onpointercancel={ende}
      aria-hidden="true"
    >
      <rect x={xLast - 22} y={OBEN - PFEIL_MAX - 10} width="44" height={PFEIL_MAX + 10} class="griff" />
      {#if lenF > 0.5}
        <line
          x1={xLast}
          y1={OBEN - lenF}
          x2={xLast}
          y2={OBEN - 1}
          class="pfeil lastpfeil"
          marker-end="url(#{uid}-spitze-last)"
        />
      {/if}
      <circle cx={xLast} cy={OBEN - lenF} r="7" class="knauf" />
    </g>
    <text
      x={lastLinks ? xLast + 14 : xLast - 14}
      y={OBEN - lenF + 5}
      class="beschriftung last-text"
      text-anchor={lastLinks ? 'start' : 'end'}
    >
      F = {kN(F)}
    </text>

    <!-- Bemaßung -->
    <g class="bemassung">
      <line x1={X0} y1={UNTEN + 70} x2={X0} y2={UNTEN + 150} class="hilfslinie" />
      <line x1={X1} y1={UNTEN + 70} x2={X1} y2={UNTEN + 150} class="hilfslinie" />
      <line x1={xLast} y1={UNTEN + 70} x2={xLast} y2={UNTEN + 120} class="hilfslinie" />
      {#if a > 0}
        <line x1={X0} y1={UNTEN + 105} x2={xLast} y2={UNTEN + 105} class="masslinie" marker-start="url(#{uid}-mass)" marker-end="url(#{uid}-mass)" />
        <text x={(X0 + xLast) / 2} y={UNTEN + 99} text-anchor="middle">a = {m(a)}</text>
      {/if}
      {#if a < l}
        <line x1={xLast} y1={UNTEN + 105} x2={X1} y2={UNTEN + 105} class="masslinie" marker-start="url(#{uid}-mass)" marker-end="url(#{uid}-mass)" />
        <text x={(xLast + X1) / 2} y={UNTEN + 99} text-anchor="middle">l − a = {m(l - a)}</text>
      {/if}
      <line x1={X0} y1={UNTEN + 140} x2={X1} y2={UNTEN + 140} class="masslinie" marker-start="url(#{uid}-mass)" marker-end="url(#{uid}-mass)" />
      <text x={(X0 + X1) / 2} y={UNTEN + 134} text-anchor="middle">l = {m(l)}</text>
    </g>
  </svg>

  <p class="hinweis leise">
    Alle Kraftpfeile sind im selben Maßstab gezeichnet (größte Pfeillänge ≙ {kN(maxLast)}).
    Die Last lässt sich auch direkt in der Zeichnung verschieben.
  </p>

  <div class="eingaben">
    <Regler id="{uid}-l" label="Stützweite <var>l</var>" einheit="m" min={1} max={maxLaenge} schritt={0.1} bind:wert={l} />
    <Regler id="{uid}-F" label="Last <var>F</var>" einheit="kN" min={0} max={maxLast} schritt={0.5} bind:wert={F} />
    <Regler id="{uid}-a" label="Abstand <var>a</var>" einheit="m" min={0} max={l} schritt={0.05} bind:wert={aRoh} />
    <label class="umschalter">
      <input type="checkbox" bind:checked={freigemacht} />
      Lager durch Auflagerkräfte ersetzen (freimachen)
    </label>
  </div>

  <div class="ergebnisse" aria-live="polite">
    <p class="kurz">
      <span><var>F</var><sub>A</sub> = <strong>{kN(kraefte.F_A)}</strong></span>
      <span><var>F</var><sub>B</sub> = <strong>{kN(kraefte.F_B)}</strong></span>
    </p>
  </div>
  <div class="formeln">
    <div>{@html formelB}</div>
    <div>{@html formelA}</div>
    <div>{@html formelKontrolle}</div>
  </div>
</figure>

<style>
  .simulation {
    margin: 1.5rem 0;
    padding: 1rem;
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    background: var(--flaeche);
  }

  figcaption {
    margin-bottom: 0.5rem;
  }

  svg {
    display: block;
    width: 100%;
    height: auto;
    background: var(--hintergrund);
    border-radius: var(--radius);
    user-select: none;
    font-family: var(--schrift);
    font-size: 15px;
  }

  svg text {
    fill: var(--text);
  }

  .traeger {
    fill: var(--sim-traeger);
  }

  .lager path {
    fill: none;
    stroke: var(--sim-lager);
    stroke-width: 2;
  }

  .lager line {
    stroke: var(--sim-lager);
    stroke-width: 2;
  }

  .lager .schraffur {
    stroke-width: 1.2;
  }

  .lager.blass {
    opacity: 0.3;
  }

  .lagername {
    font-weight: 700;
  }

  .pfeil {
    stroke-width: 4;
    stroke-linecap: round;
  }

  .lastpfeil {
    stroke: var(--sim-last);
  }

  .reaktion {
    stroke: var(--sim-reaktion);
  }

  .f-last {
    fill: var(--sim-last);
  }

  .f-reaktion {
    fill: var(--sim-reaktion);
  }

  .beschriftung {
    font-weight: 700;
  }

  svg .last-text {
    fill: var(--sim-last);
  }

  svg .reaktion-text {
    fill: var(--sim-reaktion);
  }

  .index {
    font-size: 11px;
  }

  .last {
    cursor: grab;
    touch-action: none;
  }

  .last.zieht {
    cursor: grabbing;
  }

  .griff {
    fill: transparent;
  }

  .knauf {
    fill: var(--hintergrund);
    stroke: var(--sim-last);
    stroke-width: 3;
  }

  .bemassung text {
    font-size: 13px;
  }

  .hilfslinie {
    stroke: var(--text-leise);
    stroke-width: 1;
    stroke-dasharray: 3 3;
  }

  .masslinie {
    stroke: var(--text-leise);
    stroke-width: 1.2;
    fill: none;
  }

  .hinweis {
    font-size: 0.85rem;
    margin: 0.5rem 0 1rem;
  }

  .eingaben {
    display: grid;
    gap: 0.5rem;
  }

  .umschalter {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-height: 2.75rem;
    cursor: pointer;
  }

  .umschalter input {
    width: 1.2rem;
    height: 1.2rem;
    accent-color: var(--fach-farbe);
  }

  .kurz {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 2rem;
    font-size: 1.15rem;
    margin: 1rem 0 0.25rem;
  }

  .formeln {
    background: var(--hintergrund);
    border-radius: var(--radius);
    padding: 0 0.75rem;
    overflow-x: auto;
  }
</style>
