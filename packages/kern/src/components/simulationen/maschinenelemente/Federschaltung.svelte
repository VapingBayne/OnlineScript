<!--
  Federschaltung: zwei Federn parallel oder in Serie. Federraten und Kraft per
  Schieberegler/Zahlenfeld; Gesamtfederrate, Federweg und Kennlinien live.
-->
<script lang="ts">
  import katex from 'katex';
  import Regler from '../Regler.svelte';
  import { federParallel, federSerie, federarbeit } from '@kern/lib/maschinenelemente/berechnung';
  import { formatZahl, zahlLatex } from '@kern/lib/format';

  interface Props {
    /** Federraten in N/mm */
    rate1?: number;
    rate2?: number;
    /** Kraft in N */
    kraft?: number;
  }

  let { rate1 = 10, rate2 = 20, kraft = 200 }: Props = $props();

  const uid = $props.id();

  // svelte-ignore state_referenced_locally
  let R1 = $state(rate1);
  // svelte-ignore state_referenced_locally
  let R2 = $state(rate2);
  // svelte-ignore state_referenced_locally
  let F = $state(kraft);
  let art = $state<'parallel' | 'serie'>('parallel');

  const Rges = $derived(art === 'parallel' ? federParallel(R1, R2) : federSerie(R1, R2));
  const s = $derived(F / Rges);
  const W = $derived(federarbeit(Rges, s));
  /** Kräfte bzw. Wege der einzelnen Federn */
  const F1 = $derived(art === 'parallel' ? R1 * s : F);
  const F2 = $derived(art === 'parallel' ? R2 * s : F);
  const s1 = $derived(F1 / R1);
  const s2 = $derived(F2 / R2);

  // ---------------------------------------------------------------- Kennlinien
  const B = 640;
  const H = 300;
  const X0 = 60;
  const Y0 = 260;
  const XB = 560;
  const YB = 220;
  const sMax = $derived(Math.max(s, s1, s2) * 1.25 || 1);
  const FMax = $derived(Math.max(F, F1, F2) * 1.25 || 1);
  const X = (w: number) => X0 + (w / sMax) * XB;
  const Y = (k: number) => Y0 - (k / FMax) * YB;
  const linie = (R: number) => {
    const wEnde = Math.min(sMax, FMax / R);
    return { x2: X(wEnde), y2: Y(R * wEnde) };
  };
  const l1 = $derived(linie(R1));
  const l2 = $derived(linie(R2));
  const lg = $derived(linie(Rges));

  const N = (x: number) => `${formatZahl(x, 1)} N`;
  const mm = (x: number) => `${formatZahl(x, 2)} mm`;

  function tex(t: string): string {
    return katex.renderToString(t, { displayMode: true, throwOnError: false });
  }

  const formeln = $derived(
    art === 'parallel'
      ? tex(
          String.raw`\begin{aligned}
          R_{ges} &= R_1 + R_2 = ${zahlLatex(R1, 1)} + ${zahlLatex(R2, 1)} = ${zahlLatex(Rges, 2)}\,\tfrac{\text{N}}{\text{mm}} \\
          s &= \frac{F}{R_{ges}} = \frac{${zahlLatex(F, 0)}\,\text{N}}{${zahlLatex(Rges, 2)}\,\text{N/mm}} = ${zahlLatex(s, 2)}\,\text{mm} \\
          W &= \frac{F \cdot s}{2} = \frac{${zahlLatex(F, 0)}\,\text{N} \cdot ${zahlLatex(s, 2)}\,\text{mm}}{2} = ${zahlLatex(W, 0)}\,\text{N·mm}
          \end{aligned}`,
        )
      : tex(
          String.raw`\begin{aligned}
          \frac{1}{R_{ges}} &= \frac{1}{R_1} + \frac{1}{R_2} = \frac{1}{${zahlLatex(R1, 1)}} + \frac{1}{${zahlLatex(R2, 1)}} \\
          R_{ges} &= ${zahlLatex(Rges, 2)}\,\tfrac{\text{N}}{\text{mm}} \\
          s &= \frac{F}{R_{ges}} = \frac{${zahlLatex(F, 0)}\,\text{N}}{${zahlLatex(Rges, 2)}\,\text{N/mm}} = ${zahlLatex(s, 2)}\,\text{mm} \\
          W &= \frac{F \cdot s}{2} = \frac{${zahlLatex(F, 0)}\,\text{N} \cdot ${zahlLatex(s, 2)}\,\text{mm}}{2} = ${zahlLatex(W, 0)}\,\text{N·mm}
          \end{aligned}`,
        ),
  );
</script>

<figure class="simulation" aria-labelledby="{uid}-titel">
  <figcaption id="{uid}-titel">
    <strong>Simulation:</strong> Federschaltung – Kennlinien und Gesamtfederrate
  </figcaption>

  <svg
    viewBox="0 0 {B} {H}"
    role="img"
    aria-label="{art === 'parallel' ? 'Parallelschaltung' : 'Serienschaltung'}: R1 = {formatZahl(R1, 1)} N/mm, R2 = {formatZahl(R2, 1)} N/mm, Gesamtfederrate {formatZahl(Rges, 2)} N/mm, Federweg {mm(s)}."
  >
    <line x1={X0} y1={Y0} x2={X0 + XB + 20} y2={Y0} class="achse" />
    <line x1={X0} y1={Y0} x2={X0} y2={Y0 - YB - 20} class="achse" />
    <text x={X0 + XB + 18} y={Y0 + 20} text-anchor="end" class="klein">Federweg s</text>
    <text x={X0 + 6} y={Y0 - YB - 22} class="klein">Kraft F</text>

    <!-- Arbeit als Fläche -->
    <polygon points="{X0},{Y0} {X(s)},{Y0} {X(s)},{Y(F)}" class="arbeit" />

    <line x1={X0} y1={Y0} x2={l1.x2} y2={l1.y2} class="feder1" />
    <line x1={X0} y1={Y0} x2={l2.x2} y2={l2.y2} class="feder2" />
    <line x1={X0} y1={Y0} x2={lg.x2} y2={lg.y2} class="gesamt" />

    <text x={l1.x2 - 4} y={l1.y2 - 6} text-anchor="end" class="klein f1-text">R₁</text>
    <text x={l2.x2 - 4} y={l2.y2 - 6} text-anchor="end" class="klein f2-text">R₂</text>
    <text x={lg.x2 - 4} y={lg.y2 - 6} text-anchor="end" class="ges-text">R<tspan class="index" dy="4">ges</tspan></text>

    <!-- Arbeitspunkt -->
    <line x1={X(s)} y1={Y0} x2={X(s)} y2={Y(F)} class="hilfe" />
    <line x1={X0} y1={Y(F)} x2={X(s)} y2={Y(F)} class="hilfe" />
    <circle cx={X(s)} cy={Y(F)} r="5" class="punkt" />
    <text x={X(s * 0.7)} y={Y0 - 10} text-anchor="middle" class="klein">W = {formatZahl(W, 0)} N·mm</text>
  </svg>

  <div class="eingaben">
    <fieldset class="auswahl">
      <legend>Schaltung</legend>
      <label><input type="radio" bind:group={art} value="parallel" /> Parallelschaltung</label>
      <label><input type="radio" bind:group={art} value="serie" /> Serienschaltung</label>
    </fieldset>
    <Regler id="{uid}-R1" label="Federrate <var>R</var><sub>1</sub>" einheit="N/mm" min={1} max={100} schritt={1} bind:wert={R1} />
    <Regler id="{uid}-R2" label="Federrate <var>R</var><sub>2</sub>" einheit="N/mm" min={1} max={100} schritt={1} bind:wert={R2} />
    <Regler id="{uid}-F" label="Kraft <var>F</var>" einheit="N" min={0} max={2000} schritt={10} bind:wert={F} />
  </div>

  <div class="ergebnisse" aria-live="polite">
    <p class="kurz">
      <span><var>R</var><sub>ges</sub> = <strong>{formatZahl(Rges, 2)} N/mm</strong></span>
      <span><var>s</var> = <strong>{mm(s)}</strong></span>
    </p>
    <p class="leise">
      {#if art === 'parallel'}
        Beide Federn werden gleich weit zusammengedrückt (s = {mm(s)}), die Kraft teilt sich auf:
        F₁ = {N(F1)}, F₂ = {N(F2)}.
      {:else}
        Beide Federn tragen die volle Kraft F = {N(F)}, die Wege addieren sich: s₁ = {mm(s1)},
        s₂ = {mm(s2)}.
      {/if}
    </p>
  </div>
  <div class="formeln">{@html formeln}</div>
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
    font-family: var(--schrift);
    font-size: 15px;
  }

  svg text {
    fill: var(--text);
  }

  .achse {
    stroke: var(--text);
    stroke-width: 1.5;
  }

  .feder1 {
    stroke: var(--sim-traeger);
    stroke-width: 3;
  }

  .feder2 {
    stroke: var(--sim-lager);
    stroke-width: 3;
  }

  .gesamt {
    stroke: var(--sim-last);
    stroke-width: 4;
  }

  .arbeit {
    fill: var(--sim-last);
    fill-opacity: 0.15;
  }

  .hilfe {
    stroke: var(--text);
    stroke-dasharray: 5 4;
    opacity: 0.6;
  }

  .punkt {
    fill: var(--sim-last);
  }

  .klein {
    font-size: 13px;
  }

  .index {
    font-size: 11px;
  }

  svg .f1-text {
    fill: var(--sim-traeger);
    font-weight: 700;
  }

  svg .f2-text {
    fill: var(--sim-lager);
    font-weight: 700;
  }

  svg .ges-text {
    fill: var(--sim-last);
    font-weight: 700;
  }

  .eingaben {
    display: grid;
    gap: 0.5rem;
    margin-top: 1rem;
  }

  .auswahl {
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    padding: 0.4rem 0.75rem;
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1.5rem;
  }

  .auswahl label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    cursor: pointer;
  }

  .auswahl input {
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
