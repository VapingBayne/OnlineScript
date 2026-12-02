<!--
  Wälzlager-Lebensdauer: dynamische Tragzahl, Radial-/Axialkraft mit X/Y-Faktoren,
  Drehzahl und Lagerart per Schieberegler/Zahlenfeld. Äquivalente Last, L10 und L10h
  live, dazu die Lebensdauerkurve L10h(P) mit dem Betriebspunkt.
-->
<script lang="ts">
  import katex from 'katex';
  import Regler from '../Regler.svelte';
  import { aequivalenteLast, lebensdauer } from '@kern/lib/maschinenelemente/berechnung';
  import { formatZahl, zahlLatex } from '@kern/lib/format';

  interface Props {
    /** dynamische Tragzahl in kN */
    tragzahl?: number;
    /** Radial- und Axialkraft in kN */
    radialkraft?: number;
    axialkraft?: number;
    /** Drehzahl in 1/min */
    drehzahl?: number;
    /** angestrebte Lebensdauer in h */
    sollLebensdauer?: number;
  }

  let { tragzahl = 19.5, radialkraft = 2, axialkraft = 0, drehzahl = 1500, sollLebensdauer = 10000 }: Props =
    $props();

  const uid = $props.id();

  // svelte-ignore state_referenced_locally
  let C = $state(tragzahl);
  // svelte-ignore state_referenced_locally
  let Fr = $state(radialkraft);
  // svelte-ignore state_referenced_locally
  let Fa = $state(axialkraft);
  let X = $state(1);
  let Y = $state(0);
  // svelte-ignore state_referenced_locally
  let n = $state(drehzahl);
  // svelte-ignore state_referenced_locally
  let Lsoll = $state(sollLebensdauer);
  let art = $state<'kugel' | 'rolle'>('kugel');

  const p = $derived(art === 'kugel' ? 3 : 10 / 3);
  const P = $derived(Math.max(0.01, aequivalenteLast(Fr, Fa, X, Y)));
  const l = $derived(lebensdauer(C, P, p, n));
  const ok = $derived(l.L10h >= Lsoll);

  // ---------------------------------------------------------------- Kurve L10h(P)
  const B = 640;
  const H = 300;
  const X0 = 70;
  const Y0 = 260;
  const XB = 540;
  const YB = 230;
  const PMax = $derived(Math.max(P * 2, C * 0.25));
  const LMax = $derived(Math.max(Lsoll * 3, Math.min(l.L10h * 1.3, Lsoll * 10)));
  const xP = (w: number) => X0 + (w / PMax) * XB;
  const yL = (w: number) => Y0 - Math.min(1.05, w / LMax) * YB;

  const kurve = $derived.by(() => {
    let d = '';
    const schritte = 80;
    for (let i = 1; i <= schritte; i++) {
      const Pi = (PMax * i) / schritte;
      const L = lebensdauer(C, Pi, p, n).L10h;
      if (L > LMax * 1.05) continue; // oberhalb des Diagramms nicht zeichnen
      d += `${d ? 'L' : 'M'}${xP(Pi).toFixed(1)},${yL(L).toFixed(1)} `;
    }
    return d;
  });

  const h = (x: number) => `${formatZahl(x, 0)} h`;

  function tex(t: string): string {
    return katex.renderToString(t, { displayMode: true, throwOnError: false });
  }

  const pTex = $derived(art === 'kugel' ? '3' : String.raw`\tfrac{10}{3}`);
  const formeln = $derived(
    tex(
      String.raw`\begin{aligned}
      P &= X \cdot F_r + Y \cdot F_a = ${zahlLatex(X, 2)} \cdot ${zahlLatex(Fr, 2)}\,\text{kN} + ${zahlLatex(Y, 2)} \cdot ${zahlLatex(Fa, 2)}\,\text{kN} = ${zahlLatex(P, 2)}\,\text{kN} \\[4pt]
      L_{10} &= \left( \frac{C}{P} \right)^{p} = \left( \frac{${zahlLatex(C, 1)}\,\text{kN}}{${zahlLatex(P, 2)}\,\text{kN}} \right)^{${pTex}} = ${zahlLatex(l.L10, 1)} \cdot 10^6\ \text{Umdrehungen} \\[4pt]
      L_{10h} &= \frac{L_{10} \cdot 10^6}{60 \cdot n} = \frac{${zahlLatex(l.L10, 1)} \cdot 10^6}{60 \cdot ${zahlLatex(n, 0)}\,\text{min}^{-1}} = \mathbf{${zahlLatex(l.L10h, 0)}\,\text{h}}
      \end{aligned}`,
    ),
  );
</script>

<figure class="simulation" aria-labelledby="{uid}-titel">
  <figcaption id="{uid}-titel">
    <strong>Simulation:</strong> Nominelle Lebensdauer eines Wälzlagers
  </figcaption>

  <svg
    viewBox="0 0 {B} {H}"
    role="img"
    aria-label="Lebensdauerkurve: Bei P = {formatZahl(P, 2)} kN ergibt sich L10h = {h(l.L10h)}, gefordert sind {h(Lsoll)}."
  >
    <line x1={X0} y1={Y0} x2={X0 + XB + 10} y2={Y0} class="achse" />
    <line x1={X0} y1={Y0} x2={X0} y2={Y0 - YB - 15} class="achse" />
    <text x={X0 + XB + 8} y={Y0 + 20} text-anchor="end" class="klein">äquivalente Lagerlast P</text>
    <text x={X0 + 6} y={Y0 - YB - 18} class="klein">Lebensdauer L₁₀ₕ</text>

    <!-- geforderte Lebensdauer -->
    <line x1={X0} y1={yL(Lsoll)} x2={X0 + XB} y2={yL(Lsoll)} class="soll" />
    <text x={X0 + XB} y={yL(Lsoll) - 6} text-anchor="end" class="klein soll-text">gefordert: {h(Lsoll)}</text>

    <path d={kurve} class="kurve" />

    <line x1={xP(P)} y1={Y0} x2={xP(P)} y2={yL(l.L10h)} class="hilfe" />
    <circle cx={xP(P)} cy={yL(l.L10h)} r="6" class={ok ? 'punkt-ok' : 'punkt-nok'} />
    <text x={xP(P) + 10} y={Math.max(20, yL(l.L10h) - 8)} class="beschriftung">L₁₀ₕ = {h(l.L10h)}</text>
  </svg>

  <p class={ok ? 'ok-text' : 'warnung-text'}>
    {ok
      ? 'Das Lager erreicht die geforderte Lebensdauer.'
      : 'Das Lager ist zu klein – größeres Lager (größeres C) wählen oder Belastung verringern.'}
  </p>

  <div class="eingaben">
    <fieldset class="auswahl">
      <legend>Lagerart</legend>
      <label><input type="radio" bind:group={art} value="kugel" /> Kugellager (p = 3)</label>
      <label><input type="radio" bind:group={art} value="rolle" /> Rollenlager (p = 10/3)</label>
    </fieldset>
    <Regler id="{uid}-C" label="dynamische Tragzahl <var>C</var>" einheit="kN" min={1} max={300} schritt={0.5} bind:wert={C} />
    <Regler id="{uid}-Fr" label="Radialkraft <var>F</var><sub>r</sub>" einheit="kN" min={0} max={100} schritt={0.1} bind:wert={Fr} />
    <Regler id="{uid}-Fa" label="Axialkraft <var>F</var><sub>a</sub>" einheit="kN" min={0} max={50} schritt={0.1} bind:wert={Fa} />
    <Regler id="{uid}-X" label="Radialfaktor <var>X</var>" einheit="" min={0} max={1} schritt={0.01} bind:wert={X} />
    <Regler id="{uid}-Y" label="Axialfaktor <var>Y</var>" einheit="" min={0} max={3} schritt={0.01} bind:wert={Y} />
    <Regler id="{uid}-n" label="Drehzahl <var>n</var>" einheit="1/min" min={10} max={10000} schritt={10} bind:wert={n} />
    <Regler id="{uid}-L" label="geforderte Lebensdauer" einheit="h" min={500} max={100000} schritt={500} bind:wert={Lsoll} />
  </div>
  <p class="leise hinweis">
    X und Y hängen vom Lagertyp und vom Verhältnis F<sub>a</sub>/F<sub>r</sub> ab (Wälzlagerkatalog bzw.
    TB 14-3). Ohne Axialkraft gilt X = 1, Y = 0.
  </p>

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

  .kurve {
    fill: none;
    stroke: var(--sim-traeger);
    stroke-width: 3;
  }

  .soll {
    stroke: var(--sim-reaktion);
    stroke-width: 2;
    stroke-dasharray: 8 5;
  }

  svg .soll-text {
    fill: var(--sim-reaktion);
    font-weight: 700;
  }

  .hilfe {
    stroke: var(--text);
    stroke-dasharray: 4 4;
    opacity: 0.6;
  }

  .punkt-ok {
    fill: var(--sim-reaktion);
  }

  .punkt-nok {
    fill: var(--sim-last);
  }

  .klein {
    font-size: 13px;
  }

  .beschriftung {
    font-weight: 700;
  }

  .ok-text,
  .warnung-text {
    padding: 0.25rem 0.75rem;
    border-left: 4px solid var(--sim-reaktion);
  }

  .warnung-text {
    border-left-color: var(--sim-last);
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

  .hinweis {
    font-size: 0.85rem;
  }

  .formeln {
    background: var(--hintergrund);
    border-radius: var(--radius);
    padding: 0 0.75rem;
    overflow-x: auto;
  }
</style>
