<!--
  Verspannungsschaubild einer Schraubenverbindung: Vorspannkraft, Betriebskraft und
  Nachgiebigkeiten von Schraube und verspannten Teilen per Schieberegler/Zahlenfeld.
  Zusatzkraft, Entlastung, Restklemmkraft und Gesamtschraubenkraft live.
-->
<script lang="ts">
  import katex from 'katex';
  import Regler from '../Regler.svelte';
  import { verspannung } from '@kern/lib/maschinenelemente/berechnung';
  import { formatZahl, zahlLatex } from '@kern/lib/format';

  interface Props {
    /** Vorspannkraft in kN */
    vorspannkraft?: number;
    /** Betriebskraft in kN */
    betriebskraft?: number;
    /** Nachgiebigkeit der Schraube in µm/kN */
    nachgiebigkeitSchraube?: number;
    /** Nachgiebigkeit der verspannten Teile in µm/kN */
    nachgiebigkeitTeile?: number;
  }

  let {
    vorspannkraft = 20,
    betriebskraft = 8,
    nachgiebigkeitSchraube = 3,
    nachgiebigkeitTeile = 1,
  }: Props = $props();

  const uid = $props.id();

  // svelte-ignore state_referenced_locally
  let FV = $state(vorspannkraft);
  // svelte-ignore state_referenced_locally
  let FB = $state(betriebskraft);
  // svelte-ignore state_referenced_locally
  let dS = $state(nachgiebigkeitSchraube);
  // svelte-ignore state_referenced_locally
  let dT = $state(nachgiebigkeitTeile);

  // Rechnung in kN und µm (δ in µm/kN)
  const v = $derived(verspannung(FV, FB, dS, dT));
  const klafft = $derived(v.FKl <= 0);

  // ---------------------------------------------------------------- Zeichnung
  const B = 640;
  const H = 340;
  const X0 = 60;
  const Y0 = 300;
  const XMAX = 600;
  const YTOP = 30;

  /** Verformungen in µm */
  const fS = $derived(FV * dS);
  const fT = $derived(FV * dT);
  /** Betriebszustand: zusätzliche Verlängerung der Schraube */
  const df = $derived(v.FBS * dS);

  const xSkala = $derived((XMAX - X0) / Math.max(fS + fT, fS + df + 1e-9) / 1.05);
  const ySkala = $derived((Y0 - YTOP) / Math.max(v.FSges, FV, 1) / 1.1);
  const X = (f: number) => X0 + f * xSkala;
  const Y = (F: number) => Y0 - F * ySkala;

  const xB = $derived(fS + df);
  /** Kraft der Teile im Betriebszustand (auf der Teilekennlinie) */
  const FTeile = $derived(Math.max(0, v.FKl));

  const kN = (x: number) => `${formatZahl(x, 2)} kN`;

  function tex(t: string): string {
    return katex.renderToString(t, { displayMode: true, throwOnError: false });
  }

  const formeln = $derived(
    tex(
      String.raw`\begin{aligned}
      \Phi &= \frac{\delta_T}{\delta_S + \delta_T} = \frac{${zahlLatex(dT, 2)}}{${zahlLatex(dS, 2)} + ${zahlLatex(dT, 2)}} = ${zahlLatex(v.phi, 3)} \\[4pt]
      F_{BS} &= F_B \cdot \Phi = ${zahlLatex(FB, 2)}\,\text{kN} \cdot ${zahlLatex(v.phi, 3)} = ${zahlLatex(v.FBS, 2)}\,\text{kN} \\
      F_{BT} &= F_B - F_{BS} = ${zahlLatex(FB, 2)}\,\text{kN} - ${zahlLatex(v.FBS, 2)}\,\text{kN} = ${zahlLatex(v.FBT, 2)}\,\text{kN} \\
      F_{Kl} &= F_V - F_{BT} = ${zahlLatex(FV, 2)}\,\text{kN} - ${zahlLatex(v.FBT, 2)}\,\text{kN} = ${zahlLatex(v.FKl, 2)}\,\text{kN} \\
      F_{S\,ges} &= F_V + F_{BS} = ${zahlLatex(FV, 2)}\,\text{kN} + ${zahlLatex(v.FBS, 2)}\,\text{kN} = \mathbf{${zahlLatex(v.FSges, 2)}\,\text{kN}}
      \end{aligned}`,
    ),
  );
</script>

<figure class="simulation" aria-labelledby="{uid}-titel">
  <figcaption id="{uid}-titel">
    <strong>Simulation:</strong> Verspannungsschaubild einer Schraubenverbindung
  </figcaption>

  <svg
    viewBox="0 0 {B} {H}"
    role="img"
    aria-label="Verspannungsschaubild: Vorspannkraft {kN(FV)}, Betriebskraft {kN(FB)}, Gesamtschraubenkraft {kN(v.FSges)}, Restklemmkraft {kN(v.FKl)}."
  >
    <!-- Achsen -->
    <line x1={X0} y1={Y0} x2={XMAX + 20} y2={Y0} class="achse" />
    <line x1={X0} y1={Y0} x2={X0} y2={YTOP - 10} class="achse" />
    <text x={XMAX + 18} y={Y0 + 18} text-anchor="end" class="klein">Verformung f</text>
    <text x={X0 + 6} y={YTOP - 12} class="klein">Kraft F</text>

    <!-- Kennlinie Schraube (verlängert bis Betriebszustand) -->
    <line x1={X(0)} y1={Y(0)} x2={X(xB)} y2={Y(v.FSges)} class="schraube" />
    <!-- Kennlinie Teile -->
    <line x1={X(fS)} y1={Y(FV)} x2={X(fS + fT)} y2={Y(0)} class="teile" />

    <!-- Vorspannkraft -->
    <line x1={X0} y1={Y(FV)} x2={X(fS)} y2={Y(FV)} class="hilfe" />
    <text x={X0 - 6} y={Y(FV) + 5} text-anchor="end" class="klein">F<tspan class="index" dy="4">V</tspan></text>

    <!-- Betriebszustand -->
    <line x1={X(xB)} y1={Y(FTeile)} x2={X(xB)} y2={Y(v.FSges)} class="betrieb" />
    <line x1={X(xB)} y1={Y(0)} x2={X(xB)} y2={Y(FTeile)} class="klemm" />
    <circle cx={X(xB)} cy={Y(v.FSges)} r="4" class="punkt-s" />
    <circle cx={X(xB)} cy={Y(FTeile)} r="4" class="punkt-t" />

    <text x={X(xB) + 8} y={(Y(FTeile) + Y(v.FSges)) / 2 + 5} class="beschriftung last-text">
      F<tspan class="index" dy="4">B</tspan><tspan dy="-4"> = {kN(FB)}</tspan>
    </text>
    <text x={X(xB) - 8} y={(Y(0) + Y(FTeile)) / 2 + 5} text-anchor="end" class="beschriftung reaktion-text">
      F<tspan class="index" dy="4">Kl</tspan><tspan dy="-4"> = {kN(v.FKl)}</tspan>
    </text>
    <text x={X(xB) - 8} y={Y(v.FSges) - 8} text-anchor="end" class="beschriftung">
      F<tspan class="index" dy="4">S ges</tspan><tspan dy="-4"> = {kN(v.FSges)}</tspan>
    </text>

    <text x={X(fS * 0.45)} y={Y(FV * 0.45) - 10} text-anchor="end" class="klein schraube-text">Schraube</text>
    <text x={X(fS + fT * 0.85) - 10} y={Y(FV * 0.12)} text-anchor="end" class="klein teile-text">verspannte Teile</text>
  </svg>

  {#if klafft}
    <p class="warnung-text">
      Die Betriebskraft hebt die Vorspannung auf – die Fuge <strong>klafft</strong>! Die Teile werden
      nicht mehr zusammengepresst, die Schraube trägt die ganze Betriebskraft. Vorspannkraft erhöhen!
    </p>
  {/if}

  <div class="eingaben">
    <Regler id="{uid}-FV" label="Vorspannkraft <var>F</var><sub>V</sub>" einheit="kN" min={0} max={60} schritt={0.5} bind:wert={FV} />
    <Regler id="{uid}-FB" label="Betriebskraft <var>F</var><sub>B</sub>" einheit="kN" min={0} max={60} schritt={0.5} bind:wert={FB} />
    <Regler id="{uid}-dS" label="Nachgiebigkeit Schraube <var>δ</var><sub>S</sub>" einheit="µm/kN" min={0.2} max={10} schritt={0.1} bind:wert={dS} />
    <Regler id="{uid}-dT" label="Nachgiebigkeit Teile <var>δ</var><sub>T</sub>" einheit="µm/kN" min={0.2} max={10} schritt={0.1} bind:wert={dT} />
  </div>

  <div class="ergebnisse" aria-live="polite">
    <p class="kurz">
      <span>Φ = <strong>{formatZahl(v.phi, 3)}</strong></span>
      <span><var>F</var><sub>S ges</sub> = <strong>{kN(v.FSges)}</strong></span>
      <span><var>F</var><sub>Kl</sub> = <strong>{kN(v.FKl)}</strong></span>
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

  .schraube {
    stroke: var(--sim-traeger);
    stroke-width: 4;
  }

  .teile {
    stroke: var(--sim-lager);
    stroke-width: 4;
  }

  .hilfe {
    stroke: var(--text);
    stroke-width: 1;
    stroke-dasharray: 5 4;
    opacity: 0.6;
  }

  .betrieb {
    stroke: var(--sim-last);
    stroke-width: 5;
  }

  .klemm {
    stroke: var(--sim-reaktion);
    stroke-width: 5;
  }

  .punkt-s {
    fill: var(--sim-traeger);
  }

  .punkt-t {
    fill: var(--sim-lager);
  }

  .klein {
    font-size: 13px;
  }

  .index {
    font-size: 11px;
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

  svg .schraube-text {
    fill: var(--sim-traeger);
    font-weight: 700;
  }

  svg .teile-text {
    fill: var(--sim-lager);
    font-weight: 700;
  }

  .warnung-text {
    border-left: 4px solid var(--sim-last);
    padding: 0.25rem 0.75rem;
  }

  .eingaben {
    display: grid;
    gap: 0.5rem;
    margin-top: 1rem;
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
