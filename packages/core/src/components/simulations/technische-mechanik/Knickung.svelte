<!--
  Knickung nach Euler: Lagerungsfall, Stablänge, Querschnitt (Vollkreis oder Rechteck)
  und Werkstoff per Schieberegler/Zahlenfeld. Knickkraft, Schlankheitsgrad und
  Knickspannung live mit eingesetzten Werten, Gültigkeitsprüfung (λ ≥ λ₀).
-->
<script lang="ts">
  import katex from 'katex';
  import Regler from '../Regler.svelte';
  import {
    euler,
    grenzschlankheit,
    knickform,
    kreisflaeche,
    traegheitKreis,
    traegheitRechteck,
    type Knickfall,
  } from '@core/lib/mechanics/festigkeit';
  import { formatZahl, zahlLatex } from '@core/lib/format';

  interface Props {
    /** Euler-Fall 1 … 4 */
    fall?: Knickfall;
    /** Stablänge L in mm */
    laenge?: number;
    /** Durchmesser d in mm (Vollkreis) */
    durchmesser?: number;
    /** E-Modul in N/mm² */
    emodul?: number;
    /** Streckgrenze R_e in N/mm² */
    streckgrenze?: number;
  }

  let {
    fall: startFall = 2,
    laenge = 1000,
    durchmesser = 20,
    emodul = 210000,
    streckgrenze = 235,
  }: Props = $props();

  const uid = $props.id();

  // svelte-ignore state_referenced_locally
  let fall = $state<Knickfall>(startFall);
  // svelte-ignore state_referenced_locally
  let L = $state(laenge);
  // svelte-ignore state_referenced_locally
  let d = $state(durchmesser);
  let b = $state(20);
  let h = $state(30);
  let form = $state<'kreis' | 'rechteck'>('kreis');
  // svelte-ignore state_referenced_locally
  let E = $state(emodul);
  // svelte-ignore state_referenced_locally
  let Re = $state(streckgrenze);

  /** Beim Rechteck knickt der Stab um die schwache Achse: I = größere · kleinere³ / 12 */
  const A = $derived(form === 'kreis' ? kreisflaeche(d) : b * h);
  const I = $derived(
    form === 'kreis' ? traegheitKreis(d) : traegheitRechteck(Math.max(b, h), Math.min(b, h)),
  );
  const k = $derived(euler(E, I, A, L, fall));
  const lambda0 = $derived(grenzschlankheit(E, Re));
  const gueltig = $derived(k.lambda >= lambda0);

  const FAELLE: { nr: Knickfall; text: string }[] = [
    { nr: 1, text: 'Fall 1: unten eingespannt, oben frei' },
    { nr: 2, text: 'Fall 2: beidseitig gelenkig' },
    { nr: 3, text: 'Fall 3: unten eingespannt, oben gelenkig' },
    { nr: 4, text: 'Fall 4: beidseitig eingespannt' },
  ];

  // ---------------------------------------------------------------- Zeichnung
  const B = 640;
  const H = 360;
  const X0 = 200; // Stabachse
  const Y_UNTEN = 320;
  const Y_OBEN = 50;
  const AUSLENKUNG = 46;

  const knicklinie = $derived.by(() => {
    let p = '';
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const x = X0 + AUSLENKUNG * knickform(fall, t);
      const y = Y_UNTEN - t * (Y_UNTEN - Y_OBEN);
      p += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)} `;
    }
    return p;
  });

  /** Kopf verschiebt sich nur bei Fall 1 seitlich */
  const kopfX = $derived(X0 + AUSLENKUNG * knickform(fall, 1));
  const untenEingespannt = $derived(fall !== 2);
  const obenEingespannt = $derived(fall === 4);
  const obenGefuehrt = $derived(fall !== 1);

  // Knicklänge als Maßlinie rechts (bei Fall 1 doppelt so lang wie der Stab → gekürzt dargestellt)
  const sAnteil = $derived(k.beta);

  const N = (x: number) =>
    x >= 10000 ? `${formatZahl(x / 1000, 2)} kN` : `${formatZahl(x, 0)} N`;

  // ---------------------------------------------------------------- Formeln
  function tex(t: string): string {
    return katex.renderToString(t, { displayMode: true, throwOnError: false });
  }

  const formelQuerschnitt = $derived(
    form === 'kreis'
      ? tex(
          String.raw`\begin{aligned}
          A &= \frac{\pi \cdot d^2}{4} = \frac{\pi \cdot (${zahlLatex(d, 1)}\,\text{mm})^2}{4} = ${zahlLatex(A, 1)}\,\text{mm}^2 \\
          I &= \frac{\pi \cdot d^4}{64} = \frac{\pi \cdot (${zahlLatex(d, 1)}\,\text{mm})^4}{64} = ${zahlLatex(I, 0)}\,\text{mm}^4
          \end{aligned}`,
        )
      : tex(
          String.raw`\begin{aligned}
          A &= b \cdot h = ${zahlLatex(b, 1)}\,\text{mm} \cdot ${zahlLatex(h, 1)}\,\text{mm} = ${zahlLatex(A, 1)}\,\text{mm}^2 \\
          I_{min} &= \frac{${zahlLatex(Math.max(b, h), 1)}\,\text{mm} \cdot (${zahlLatex(Math.min(b, h), 1)}\,\text{mm})^3}{12} = ${zahlLatex(I, 0)}\,\text{mm}^4
          \end{aligned}`,
        ),
  );

  const formelKnickkraft = $derived(
    tex(
      String.raw`\begin{aligned}
      s &= \beta \cdot L = ${zahlLatex(k.beta, 3)} \cdot ${zahlLatex(L, 0)}\,\text{mm} = ${zahlLatex(k.s, 1)}\,\text{mm} \\[4pt]
      F_k &= \frac{\pi^2 \cdot E \cdot I}{s^2} \\
      &= \frac{\pi^2 \cdot ${zahlLatex(E, 0)}\,\text{N/mm}^2 \cdot ${zahlLatex(I, 0)}\,\text{mm}^4}{(${zahlLatex(k.s, 1)}\,\text{mm})^2} \\
      &= \mathbf{${zahlLatex(k.Fk, 0)}\,\text{N}}
      \end{aligned}`,
    ),
  );

  const formelSchlankheit = $derived(
    tex(
      String.raw`\begin{aligned}
      i &= \sqrt{\frac{I}{A}} = \sqrt{\frac{${zahlLatex(I, 0)}\,\text{mm}^4}{${zahlLatex(A, 1)}\,\text{mm}^2}} = ${zahlLatex(k.i, 2)}\,\text{mm} \\[4pt]
      \lambda &= \frac{s}{i} = \frac{${zahlLatex(k.s, 1)}\,\text{mm}}{${zahlLatex(k.i, 2)}\,\text{mm}} = ${zahlLatex(k.lambda, 1)} \\[4pt]
      \sigma_k &= \frac{\pi^2 \cdot E}{\lambda^2} = \frac{\pi^2 \cdot ${zahlLatex(E, 0)}\,\text{N/mm}^2}{${zahlLatex(k.lambda, 1)}^2} = ${zahlLatex(k.sigmaK, 1)}\,\frac{\text{N}}{\text{mm}^2}
      \end{aligned}`,
    ),
  );

  const formelGrenze = $derived(
    tex(
      String.raw`\lambda_0 = \pi \cdot \sqrt{\frac{E}{0{,}8 \cdot R_e}} = \pi \cdot \sqrt{\frac{${zahlLatex(E, 0)}}{0{,}8 \cdot ${zahlLatex(Re, 0)}}} = ${zahlLatex(lambda0, 1)}`,
    ),
  );
</script>

<figure class="simulation" aria-labelledby="{uid}-titel">
  <figcaption id="{uid}-titel">
    <strong>Simulation:</strong> Knickung nach Euler
  </figcaption>

  <svg
    viewBox="0 0 {B} {H}"
    role="img"
    aria-label="Euler-Fall {fall}, Stablänge {formatZahl(L, 0)} mm. Knickkraft {N(k.Fk)}, Schlankheitsgrad {formatZahl(k.lambda, 1)}."
  >
    <defs>
      <marker id="{uid}-spitze" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M0,0 L10,5 L0,10 z" class="f-last" />
      </marker>
      <marker id="{uid}-mass" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0,5 L10,5 M5,0 L5,10" class="masslinie" />
      </marker>
    </defs>

    <!-- unverformter Stab (strichliert) -->
    <line x1={X0} y1={Y_UNTEN} x2={X0} y2={Y_OBEN} class="achse" />

    <!-- Fußpunkt -->
    {#if untenEingespannt}
      <rect x={X0 - 40} y={Y_UNTEN} width="80" height="10" class="einspannung" />
      {#each [-36, -24, -12, 0, 12, 24] as dx (dx)}
        <line class="schraffur" x1={X0 + dx} y1={Y_UNTEN + 10} x2={X0 + dx + 10} y2={Y_UNTEN + 22} />
      {/each}
    {:else}
      <path d="M{X0},{Y_UNTEN} L{X0 - 16},{Y_UNTEN + 22} L{X0 + 16},{Y_UNTEN + 22} z" class="lager" />
      <circle cx={X0} cy={Y_UNTEN} r="4" class="gelenk" />
      <line x1={X0 - 30} y1={Y_UNTEN + 22} x2={X0 + 30} y2={Y_UNTEN + 22} class="boden" />
    {/if}

    <!-- Kopf -->
    {#if obenEingespannt}
      <rect x={X0 - 40} y={Y_OBEN - 10} width="80" height="10" class="einspannung" />
      <line x1={X0 - 46} y1={Y_OBEN - 2} x2={X0 - 46} y2={Y_OBEN - 30} class="fuehrung" />
      <line x1={X0 + 46} y1={Y_OBEN - 2} x2={X0 + 46} y2={Y_OBEN - 30} class="fuehrung" />
    {:else if obenGefuehrt}
      <circle cx={X0} cy={Y_OBEN} r="4" class="gelenk" />
      <line x1={X0 - 14} y1={Y_OBEN + 6} x2={X0 - 14} y2={Y_OBEN - 30} class="fuehrung" />
      <line x1={X0 + 14} y1={Y_OBEN + 6} x2={X0 + 14} y2={Y_OBEN - 30} class="fuehrung" />
    {/if}

    <!-- Knickbiegelinie -->
    <path d={knicklinie} class="stab" />

    <!-- Kraft -->
    <line
      x1={kopfX}
      y1={Y_OBEN - 44}
      x2={kopfX}
      y2={Y_OBEN - (obenEingespannt ? 12 : 4)}
      class="pfeil"
      marker-end="url(#{uid}-spitze)"
    />
    <text x={kopfX + (obenEingespannt ? 54 : 22)} y={Y_OBEN - 24} class="beschriftung last-text">F<tspan class="index" dy="4">k</tspan></text>

    <!-- Stablänge L -->
    <line x1={X0 - 70} y1={Y_UNTEN} x2={X0 - 70} y2={Y_OBEN} class="masslinie" marker-start="url(#{uid}-mass)" marker-end="url(#{uid}-mass)" />
    <text x={X0 - 78} y={(Y_UNTEN + Y_OBEN) / 2} text-anchor="end" class="mass-text">L</text>

    <!-- Knicklänge s -->
    {#if sAnteil <= 1}
      {@const ys = fall === 3 ? Y_OBEN : (Y_UNTEN + Y_OBEN) / 2 + ((Y_UNTEN - Y_OBEN) * sAnteil) / 2}
      {@const ye = fall === 3 ? Y_OBEN + (Y_UNTEN - Y_OBEN) * sAnteil : (Y_UNTEN + Y_OBEN) / 2 - ((Y_UNTEN - Y_OBEN) * sAnteil) / 2}
      <line x1={X0 + 90} y1={ys} x2={X0 + 90} y2={ye} class="masslinie s" marker-start="url(#{uid}-mass)" marker-end="url(#{uid}-mass)" />
      <text x={X0 + 100} y={(ys + ye) / 2 + 5} class="mass-text s-text">s = {formatZahl(k.beta, 2)} · L</text>
    {:else}
      <text x={X0 + 90} y={(Y_UNTEN + Y_OBEN) / 2} class="mass-text s-text">s = 2 · L</text>
      <text x={X0 + 90} y={(Y_UNTEN + Y_OBEN) / 2 + 20} class="mass-text leise-text">(Stab wie halber Fall-2-Stab)</text>
    {/if}

    <!-- Ergebnis im Bild -->
    <text x={B - 20} y="60" text-anchor="end" class="ergebnis">F<tspan class="index" dy="4">k</tspan><tspan dy="-4"> = {N(k.Fk)}</tspan></text>
    <text x={B - 20} y="88" text-anchor="end" class="ergebnis-klein">λ = {formatZahl(k.lambda, 1)}</text>
    <text x={B - 20} y="112" text-anchor="end" class={gueltig ? 'ok' : 'warnung'}>
      {gueltig ? 'Euler gültig (λ ≥ λ₀)' : 'Euler NICHT gültig (λ < λ₀)'}
    </text>
  </svg>

  <div class="eingaben">
    <fieldset class="auswahl">
      <legend>Lagerung (Euler-Fall)</legend>
      {#each FAELLE as f (f.nr)}
        <label><input type="radio" bind:group={fall} value={f.nr} /> {f.text}</label>
      {/each}
    </fieldset>
    <Regler id="{uid}-L" label="Stablänge <var>L</var>" einheit="mm" min={100} max={4000} schritt={10} bind:wert={L} />
    <fieldset class="auswahl">
      <legend>Querschnitt</legend>
      <label><input type="radio" bind:group={form} value="kreis" /> Vollkreis</label>
      <label><input type="radio" bind:group={form} value="rechteck" /> Rechteck</label>
    </fieldset>
    {#if form === 'kreis'}
      <Regler id="{uid}-d" label="Durchmesser <var>d</var>" einheit="mm" min={4} max={120} schritt={1} bind:wert={d} />
    {:else}
      <Regler id="{uid}-b" label="Breite <var>b</var>" einheit="mm" min={4} max={120} schritt={1} bind:wert={b} />
      <Regler id="{uid}-h" label="Höhe <var>h</var>" einheit="mm" min={4} max={120} schritt={1} bind:wert={h} />
    {/if}
    <Regler id="{uid}-E" label="E-Modul <var>E</var>" einheit="N/mm²" min={50000} max={220000} schritt={1000} bind:wert={E} />
    <Regler id="{uid}-Re" label="Streckgrenze <var>R</var><sub>e</sub>" einheit="N/mm²" min={150} max={1000} schritt={5} bind:wert={Re} />
  </div>

  <div class="ergebnisse" aria-live="polite">
    <p class="kurz">
      <span><var>F</var><sub>k</sub> = <strong>{N(k.Fk)}</strong></span>
      <span><var>λ</var> = <strong>{formatZahl(k.lambda, 1)}</strong></span>
      <span><var>σ</var><sub>k</sub> = <strong>{formatZahl(k.sigmaK, 1)} N/mm²</strong></span>
    </p>
    {#if !gueltig}
      <p class="warnung-text">
        Der Stab ist zu gedrungen (λ = {formatZahl(k.lambda, 1)} &lt; λ₀ = {formatZahl(lambda0, 1)}): Er
        versagt durch Fließen, bevor er nach Euler knickt. Die berechnete Knickkraft ist hier zu groß!
      </p>
    {/if}
  </div>
  <div class="formeln">
    <div>{@html formelQuerschnitt}</div>
    <div>{@html formelKnickkraft}</div>
    <div>{@html formelSchlankheit}</div>
    <div>{@html formelGrenze}</div>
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

  .achse {
    stroke: var(--text);
    stroke-width: 1;
    stroke-dasharray: 6 4;
    opacity: 0.5;
  }

  .stab {
    fill: none;
    stroke: var(--sim-traeger);
    stroke-width: 7;
    stroke-linecap: round;
  }

  .einspannung,
  .lager {
    fill: var(--sim-lager);
    fill-opacity: 0.35;
    stroke: var(--sim-lager);
    stroke-width: 2;
  }

  .gelenk {
    fill: var(--hintergrund);
    stroke: var(--sim-lager);
    stroke-width: 2;
  }

  .boden,
  .schraffur,
  .fuehrung {
    stroke: var(--sim-lager);
    stroke-width: 1.5;
  }

  .fuehrung {
    stroke-width: 2.5;
  }

  .pfeil {
    stroke: var(--sim-last);
    stroke-width: 4;
    stroke-linecap: round;
  }

  .f-last {
    fill: var(--sim-last);
  }

  .masslinie {
    stroke: var(--text);
    stroke-width: 1.2;
    fill: none;
  }

  .masslinie.s {
    stroke: var(--sim-reaktion);
    stroke-width: 2;
  }

  svg .s-text {
    fill: var(--sim-reaktion);
    font-weight: 700;
  }

  .mass-text {
    font-size: 14px;
  }

  svg .leise-text {
    font-size: 12px;
    opacity: 0.75;
  }

  .beschriftung,
  .ergebnis {
    font-weight: 700;
  }

  .ergebnis {
    font-size: 20px;
  }

  svg .last-text {
    fill: var(--sim-last);
  }

  svg .ok {
    fill: var(--sim-reaktion);
    font-weight: 700;
  }

  svg .warnung {
    fill: var(--sim-last);
    font-weight: 700;
  }

  .index {
    font-size: 11px;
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

  .warnung-text {
    border-left: 4px solid var(--sim-last);
    padding: 0.25rem 0.75rem;
    font-size: 0.95rem;
  }

  .formeln {
    background: var(--hintergrund);
    border-radius: var(--radius);
    padding: 0 0.75rem;
    overflow-x: auto;
  }
</style>
