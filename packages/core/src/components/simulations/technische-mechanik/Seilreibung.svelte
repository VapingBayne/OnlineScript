<!--
  Seilreibung (Euler-Eytelwein): Seil über eine feststehende Rolle.
  Reibungszahl, Umschlingungswinkel und Last per Schieberegler/Zahlenfeld,
  Seilkraft zum Heben bzw. Halten live mit eingesetzten Werten.
-->
<script lang="ts">
  import katex from 'katex';
  import Regler from '../Regler.svelte';
  import { bogen, seilreibung } from '@core/lib/mechanics/reibung';
  import { formatZahl, zahlLatex } from '@core/lib/format';

  interface Props {
    /** Last F_G am hängenden Seilende in N */
    last?: number;
    /** Reibungszahl µ₀ */
    reibungszahl?: number;
    /** Umschlingungswinkel in Grad */
    umschlingung?: number;
  }

  let { last = 1000, reibungszahl = 0.25, umschlingung = 180 }: Props = $props();

  const uid = $props.id();

  // svelte-ignore state_referenced_locally
  let FG = $state(last);
  // svelte-ignore state_referenced_locally
  let mu = $state(reibungszahl);
  // svelte-ignore state_referenced_locally
  let alphaGrad = $state(umschlingung);
  let modus = $state<'heben' | 'senken'>('heben');

  const s = $derived(seilreibung(FG, mu, alphaGrad));
  const F1 = $derived(modus === 'heben' ? s.Fmax : s.Fmin);

  // ---------------------------------------------------------------- Zeichnung
  const B = 640;
  const H = 360;
  const CX = 330;
  const CY = 150;
  const R = 70;
  const WINDUNG = 7; // Radiuszuwachs je Umdrehung, damit mehrere Windungen sichtbar sind
  const LAST_PFEIL = 60;

  /** Punkt auf der Seilspirale beim Winkel θ (Bogenmaß, 0 = rechts, gegen den Uhrzeigersinn) */
  function punkt(theta: number): [number, number] {
    const r = R + 4 + (WINDUNG * theta) / (2 * Math.PI);
    return [CX + r * Math.cos(theta), CY - r * Math.sin(theta)];
  }

  const alpha = $derived(bogen(alphaGrad));

  const seilBogen = $derived.by(() => {
    const n = Math.max(2, Math.ceil(alphaGrad / 4));
    let d = '';
    for (let i = 0; i <= n; i++) {
      const [x, y] = punkt((alpha * i) / n);
      d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)} `;
    }
    return d;
  });

  const ende = $derived(punkt(alpha));
  /** Ablaufrichtung des Seils (Tangente gegen den Uhrzeigersinn) in SVG-Koordinaten */
  const richtung = $derived<[number, number]>([-Math.sin(alpha), -Math.cos(alpha)]);
  const SEIL_FREI = 110;
  const zugpunkt = $derived<[number, number]>([
    ende[0] + richtung[0] * SEIL_FREI,
    ende[1] + richtung[1] * SEIL_FREI,
  ]);
  const verhaeltnis = $derived(F1 / FG);
  const lenF1 = $derived(Math.min(140, Math.max(18, LAST_PFEIL * Math.sqrt(verhaeltnis))));
  const pfeilEnde = $derived<[number, number]>([
    zugpunkt[0] + richtung[0] * lenF1,
    zugpunkt[1] + richtung[1] * lenF1,
  ]);

  const start = punkt(0);
  const KISTE_Y = 250;

  const N = (x: number) => `${formatZahl(x, 1)} N`;

  // ---------------------------------------------------------------- Formeln
  function tex(t: string): string {
    return katex.renderToString(t, { displayMode: true, throwOnError: false });
  }

  const formelWinkel = $derived(
    tex(
      String.raw`\begin{aligned}
      \alpha &= ${zahlLatex(alphaGrad, 0)}° \cdot \frac{\pi}{180°} = ${zahlLatex(s.alpha, 3)}\,\text{rad} \\
      \mu_0 \cdot \alpha &= ${zahlLatex(mu, 2)} \cdot ${zahlLatex(s.alpha, 3)} = ${zahlLatex(mu * s.alpha, 3)}
      \end{aligned}`,
    ),
  );

  const formelKraft = $derived(
    modus === 'heben'
      ? tex(
          String.raw`\begin{aligned}
          F_1 &= F_G \cdot e^{\mu_0 \alpha} \\
          &= ${zahlLatex(FG, 0)}\,\text{N} \cdot e^{${zahlLatex(mu * s.alpha, 3)}} \\
          &= ${zahlLatex(FG, 0)}\,\text{N} \cdot ${zahlLatex(s.faktor, 3)} \\
          &= \mathbf{${zahlLatex(F1, 1)}\,\text{N}}
          \end{aligned}`,
        )
      : tex(
          String.raw`\begin{aligned}
          F_1 &= \frac{F_G}{e^{\mu_0 \alpha}} = F_G \cdot e^{-\mu_0 \alpha} \\
          &= \frac{${zahlLatex(FG, 0)}\,\text{N}}{${zahlLatex(s.faktor, 3)}} \\
          &= \mathbf{${zahlLatex(F1, 1)}\,\text{N}}
          \end{aligned}`,
        ),
  );
</script>

<figure class="simulation" aria-labelledby="{uid}-titel">
  <figcaption id="{uid}-titel">
    <strong>Simulation:</strong> Seilreibung an einer feststehenden Rolle (Euler-Eytelwein)
  </figcaption>

  <svg
    viewBox="0 0 {B} {H}"
    role="img"
    aria-label="Seil über eine feststehende Rolle, Umschlingungswinkel {formatZahl(alphaGrad, 0)} Grad, µ0 = {formatZahl(mu, 2)}. Last {N(FG)}, Seilkraft F1 = {N(F1)}."
  >
    <defs>
      <marker id="{uid}-spitze-last" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M0,0 L10,5 L0,10 z" class="f-last" />
      </marker>
      <marker id="{uid}-spitze-zug" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M0,0 L10,5 L0,10 z" class="f-reaktion" />
      </marker>
    </defs>

    <!-- Rolle mit Halterung -->
    <line x1={CX} y1={CY} x2={CX} y2={18} class="halter" />
    <line x1={CX - 40} y1={18} x2={CX + 40} y2={18} class="halter" />
    {#each [-36, -24, -12, 0, 12, 24, 36] as dx (dx)}
      <line class="schraffur" x1={CX + dx} y1={18} x2={CX + dx + 8} y2={10} />
    {/each}
    <circle cx={CX} cy={CY} r={R} class="rolle" />
    <circle cx={CX} cy={CY} r="5" class="achse" />

    <!-- Seil: hängendes Ende mit Last -->
    <line x1={start[0]} y1={start[1]} x2={start[0]} y2={KISTE_Y} class="seil" />
    <rect x={start[0] - 30} y={KISTE_Y} width="60" height="42" class="kiste" />
    <line
      x1={start[0]}
      y1={KISTE_Y + 42}
      x2={start[0]}
      y2={KISTE_Y + 42 + LAST_PFEIL * 0.55}
      class="pfeil lastpfeil"
      marker-end="url(#{uid}-spitze-last)"
    />
    <text x={start[0] + 38} y={KISTE_Y + 26} class="beschriftung last-text">
      F<tspan class="index" dy="4">G</tspan><tspan dy="-4">&#160;= F</tspan><tspan class="index" dy="4">2</tspan><tspan dy="-4">&#160;= {N(FG)}</tspan>
    </text>

    <!-- Seil: umschlungener Bogen und freies Ende -->
    <path d={seilBogen} class="seil" />
    <line x1={ende[0]} y1={ende[1]} x2={zugpunkt[0]} y2={zugpunkt[1]} class="seil" />
    <line
      x1={zugpunkt[0]}
      y1={zugpunkt[1]}
      x2={pfeilEnde[0]}
      y2={pfeilEnde[1]}
      class="pfeil zugpfeil"
      marker-end="url(#{uid}-spitze-zug)"
    />
    <text
      x={Math.min(B - 10, Math.max(10, pfeilEnde[0] + richtung[0] * 14))}
      y={Math.min(H - 8, Math.max(18, pfeilEnde[1] + richtung[1] * 14 + 5))}
      class="beschriftung zug-text"
      text-anchor={richtung[0] < -0.3 ? 'start' : richtung[0] > 0.3 ? 'end' : 'middle'}
    >
      F<tspan class="index" dy="4">1</tspan><tspan dy="-4">&#160;= {N(F1)}</tspan>
    </text>

    <!-- Umschlingungswinkel -->
    <text x={CX} y={CY + 34} text-anchor="middle" class="winkel">α = {formatZahl(alphaGrad, 0)}°</text>
  </svg>

  <p class="hinweis leise">
    {#if modus === 'heben'}
      Beim Heben bewegt sich das Seil relativ zur Rolle in Richtung F<sub>1</sub> – die Reibung wirkt
      gegen F<sub>1</sub>, daher ist F<sub>1</sub> größer als die Last.
    {:else}
      Beim Senken (Halten) bewegt sich das Seil in Richtung der Last – die Reibung hilft beim Halten,
      daher genügt eine kleinere Kraft F<sub>1</sub>.
    {/if}
    Mehr als eine Windung wird als Spirale gezeichnet.
  </p>

  <div class="eingaben">
    <Regler id="{uid}-F" label="Last <var>F</var><sub>G</sub>" einheit="N" min={0} max={5000} schritt={10} bind:wert={FG} />
    <Regler id="{uid}-mu" label="Haftreibungszahl <var>µ</var><sub>0</sub>" einheit="" min={0} max={0.8} schritt={0.01} bind:wert={mu} />
    <Regler id="{uid}-a" label="Umschlingungswinkel <var>α</var>" einheit="°" min={0} max={1080} schritt={5} bind:wert={alphaGrad} />
    <fieldset class="modus">
      <legend>Bewegungstendenz</legend>
      <label><input type="radio" bind:group={modus} value="heben" /> Last heben</label>
      <label><input type="radio" bind:group={modus} value="senken" /> Last senken bzw. halten</label>
    </fieldset>
  </div>

  <div class="ergebnisse" aria-live="polite">
    <p class="kurz">
      <span><var>F</var><sub>1</sub> = <strong>{N(F1)}</strong></span>
      <span><var>e</var><sup><var>µ</var>₀<var>α</var></sup> = <strong>{formatZahl(s.faktor, 3)}</strong></span>
    </p>
  </div>
  <div class="formeln">
    <div>{@html formelWinkel}</div>
    <div>{@html formelKraft}</div>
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

  .rolle {
    fill: var(--sim-traeger);
    fill-opacity: 0.25;
    stroke: var(--sim-lager);
    stroke-width: 2;
  }

  .achse {
    fill: var(--sim-lager);
  }

  .halter {
    stroke: var(--sim-lager);
    stroke-width: 3;
  }

  .schraffur {
    stroke: var(--sim-lager);
    stroke-width: 1.2;
  }

  .seil {
    fill: none;
    stroke: var(--text);
    stroke-width: 3;
    stroke-linejoin: round;
  }

  .kiste {
    fill: var(--sim-traeger);
    stroke: var(--sim-lager);
    stroke-width: 2;
  }

  .pfeil {
    stroke-width: 4;
    stroke-linecap: round;
  }

  .lastpfeil {
    stroke: var(--sim-last);
  }

  .zugpfeil {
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

  svg .zug-text {
    fill: var(--sim-reaktion);
  }

  .winkel {
    font-size: 14px;
  }

  .index {
    font-size: 11px;
  }

  .hinweis {
    font-size: 0.85rem;
    margin: 0.5rem 0 1rem;
  }

  .eingaben {
    display: grid;
    gap: 0.5rem;
  }

  .modus {
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    padding: 0.4rem 0.75rem;
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1.5rem;
  }

  .modus label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    cursor: pointer;
  }

  .modus input {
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
