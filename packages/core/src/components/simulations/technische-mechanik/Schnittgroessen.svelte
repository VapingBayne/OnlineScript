<!--
  Schnittgrößen am Einfeldträger: schräge Einzelkraft und konstante Streckenlast.
  Verläufe von F_N, F_Q und M_B live; Schnittstelle z per Schieberegler oder
  durch Ziehen, Gleichgewicht am linken Teilstück mit eingesetzten Werten.
-->
<script lang="ts">
  import katex from 'katex';
  import Regler from '../Regler.svelte';
  import { auflager, kraftKomponenten, maxBiegemoment, schnittgroessen } from '@core/lib/mechanics/schnittgroessen';
  import { formatZahl, zahlLatex } from '@core/lib/format';

  interface Props {
    /** Stützweite l in m */
    laenge?: number;
    /** Einzelkraft F in kN */
    kraft?: number;
    /** Winkel α zwischen Kraft und Balkenachse in Grad */
    winkel?: number;
    /** Abstand a der Kraft vom Lager A in m */
    position?: number;
    /** Streckenlast q in kN/m */
    streckenlast?: number;
  }

  let { laenge = 6, kraft = 10, winkel = 30, position = 4, streckenlast = 0 }: Props = $props();

  const uid = $props.id();

  // svelte-ignore state_referenced_locally
  let l = $state(laenge);
  // svelte-ignore state_referenced_locally
  let F = $state(kraft);
  // svelte-ignore state_referenced_locally
  let alphaGrad = $state(winkel);
  // svelte-ignore state_referenced_locally
  let aRoh = $state(position);
  // svelte-ignore state_referenced_locally
  let q = $state(streckenlast);
  // svelte-ignore state_referenced_locally
  let zRoh = $state(position / 2);

  const a = $derived(Math.min(Math.max(aRoh, 0), l));
  const z = $derived(Math.min(Math.max(zRoh, 0), l));
  const belastung = $derived({ l, F, alphaGrad, a, q });
  const lager = $derived(auflager(belastung));
  const komp = $derived(kraftKomponenten(F, alphaGrad));
  const s = $derived(schnittgroessen(belastung, z));
  const mMax = $derived(maxBiegemoment(belastung));
  const rechtsDerKraft = $derived(z > a);

  // ---------------------------------------------------------------- Zeichnung
  const B = 640;
  const X0 = 80;
  const X1 = 580;
  const BALKEN_Y = 92;
  const DIAGRAMM_H = 96; // Höhe eines Diagrammfelds
  const DIAGRAMM_Y0 = 175; // Nulllinie des ersten Diagramms
  const H = DIAGRAMM_Y0 + 2 * (DIAGRAMM_H + 28) + 60;
  const AMPLITUDE = 38;

  const xPos = (zz: number) => X0 + (zz / l) * (X1 - X0);
  const xKraft = $derived(xPos(a));
  const xSchnitt = $derived(xPos(z));

  const alpha = $derived((alphaGrad * Math.PI) / 180);
  const PFEIL = 62;
  const kraftFuss = $derived<[number, number]>([xKraft + PFEIL * Math.cos(alpha), BALKEN_Y - 6 - PFEIL * Math.sin(alpha)]);

  interface Verlauf {
    name: string;
    einheit: string;
    wert: (zz: number) => number;
  }

  const verlaeufe: Verlauf[] = [
    { name: 'F_N', einheit: 'kN', wert: (zz) => schnittgroessen(belastung, zz).F_N },
    { name: 'F_Q', einheit: 'kN', wert: (zz) => schnittgroessen(belastung, zz).F_Q },
    { name: 'M_B', einheit: 'kNm', wert: (zz) => schnittgroessen(belastung, zz).M_B },
  ];

  /** Stützstellen: gleichmäßig plus beide Seiten der Einzelkraft (Sprung) */
  const stellen = $derived.by(() => {
    const n = 120;
    const pts: number[] = [];
    for (let i = 0; i <= n; i++) pts.push((l * i) / n);
    pts.push(a, Math.min(l, a + 1e-9));
    return pts.sort((p, r) => p - r);
  });

  function diagramm(v: Verlauf, nullY: number) {
    const werte = stellen.map((zz) => v.wert(zz));
    const groesster = Math.max(1e-9, ...werte.map(Math.abs));
    const y = (w: number) => nullY - (w / groesster) * AMPLITUDE;
    let linie = '';
    stellen.forEach((zz, i) => {
      linie += `${i === 0 ? 'M' : 'L'}${xPos(zz).toFixed(1)},${y(werte[i]).toFixed(1)} `;
    });
    const flaeche = `M${X0},${nullY} ${linie.replace(/^M/, 'L')} L${X1},${nullY} Z`;
    return { linie, flaeche, y, groesster };
  }

  const diagramme = $derived(
    verlaeufe.map((v, i) => {
      const nullY = DIAGRAMM_Y0 + i * (DIAGRAMM_H + 28);
      return { v, nullY, ...diagramm(v, nullY) };
    }),
  );

  const aktuelleWerte = $derived([s.F_N, s.F_Q, s.M_B]);

  const kN = (x: number) => `${formatZahl(x, 2)} kN`;
  const m = (x: number) => `${formatZahl(x, 2)} m`;

  // ---------------------------------------------------------------- Ziehen der Schnittstelle
  let svg = $state<SVGSVGElement | null>(null);
  let zieht = $state(false);

  function zAusZeiger(e: PointerEvent): number {
    const r = svg!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * B;
    const roh = ((x - X0) / (X1 - X0)) * l;
    return Math.min(l, Math.max(0, Math.round(roh / 0.05) * 0.05));
  }

  function start(e: PointerEvent) {
    zieht = true;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    zRoh = zAusZeiger(e);
  }

  function bewegen(e: PointerEvent) {
    if (zieht) zRoh = zAusZeiger(e);
  }

  function ende() {
    zieht = false;
  }

  // ---------------------------------------------------------------- Formeln
  function tex(t: string): string {
    return katex.renderToString(t, { displayMode: true, throwOnError: false });
  }

  const zl = (x: number) => zahlLatex(x, 2);

  const formelAuflager = $derived(
    tex(
      String.raw`\begin{aligned}
      F_{Az} &= F \cdot \cos\alpha = ${zl(F)} \cdot \cos ${zahlLatex(alphaGrad, 0)}° = ${zl(lager.F_Az)}\,\text{kN} \\[6pt]
      F_{By} &= \frac{F \cdot \sin\alpha \cdot a}{l} + \frac{q \cdot l}{2} \\
        &= \frac{${zl(komp.Fy)} \cdot ${zl(a)}}{${zl(l)}} + \frac{${zl(q)} \cdot ${zl(l)}}{2} = ${zl(lager.F_By)}\,\text{kN} \\[6pt]
      F_{Ay} &= F \cdot \sin\alpha + q \cdot l - F_{By} \\
        &= ${zl(komp.Fy)} + ${zl(q * l)} - ${zl(lager.F_By)} = ${zl(lager.F_Ay)}\,\text{kN}
      \end{aligned}`,
    ),
  );

  const formelSchnitt = $derived.by(() => {
    const kraftZ = rechtsDerKraft ? String.raw` - F \cos\alpha` : '';
    const kraftZWert = rechtsDerKraft ? ` - ${zl(komp.Fz)}` : '';
    const kraftY = rechtsDerKraft ? String.raw` - F \sin\alpha` : '';
    const kraftYWert = rechtsDerKraft ? ` - ${zl(komp.Fy)}` : '';
    const kraftM = rechtsDerKraft ? String.raw` - F \sin\alpha \cdot (z - a)` : '';
    const kraftMWert = rechtsDerKraft ? ` - ${zl(komp.Fy)} \\cdot ${zl(z - a)}` : '';
    const qY = q > 0 ? String.raw` - q \cdot z` : '';
    const qYWert = q > 0 ? ` - ${zl(q)} \\cdot ${zl(z)}` : '';
    const qM = q > 0 ? String.raw` - \frac{q \cdot z^2}{2}` : '';
    const qMWert = q > 0 ? ` - \\frac{${zl(q)} \\cdot ${zl(z)}^2}{2}` : '';
    return tex(
      String.raw`\begin{aligned}
      F_N &= -F_{Az}${kraftZ} = -${zl(lager.F_Az)}${kraftZWert} = \mathbf{${zl(s.F_N)}\,\text{kN}} \\
      F_Q &= F_{Ay}${qY}${kraftY} = ${zl(lager.F_Ay)}${qYWert}${kraftYWert} = \mathbf{${zl(s.F_Q)}\,\text{kN}} \\
      M_B &= F_{Ay} \cdot z${qM}${kraftM} \\
          &= ${zl(lager.F_Ay)} \cdot ${zl(z)}${qMWert}${kraftMWert} = \mathbf{${zl(s.M_B)}\,\text{kNm}}
      \end{aligned}`,
    );
  });
</script>

<figure class="simulation" aria-labelledby="{uid}-titel">
  <figcaption id="{uid}-titel">
    <strong>Simulation:</strong> Schnittgrößen am Einfeldträger
  </figcaption>

  <svg
    bind:this={svg}
    viewBox="0 0 {B} {H}"
    role="img"
    aria-label="Einfeldträger, Länge {m(l)}, Kraft {kN(F)} unter {formatZahl(alphaGrad, 0)} Grad bei a = {m(a)}, Streckenlast {formatZahl(q, 2)} kN/m. An der Stelle z = {m(z)}: Normalkraft {kN(s.F_N)}, Querkraft {kN(s.F_Q)}, Biegemoment {formatZahl(s.M_B, 2)} kNm."
  >
    <defs>
      <marker id="{uid}-spitze" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M0,0 L10,5 L0,10 z" class="f-last" />
      </marker>
      <marker id="{uid}-spitze-q" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0,0 L10,5 L0,10 z" class="f-last" />
      </marker>
    </defs>

    <!-- Streckenlast -->
    {#if q > 0}
      <rect x={X0} y={BALKEN_Y - 40} width={X1 - X0} height="34" class="q-flaeche" />
      {#each Array.from({ length: 11 }, (_, i) => X0 + (i * (X1 - X0)) / 10) as xq (xq)}
        <line x1={xq} y1={BALKEN_Y - 40} x2={xq} y2={BALKEN_Y - 8} class="q-pfeil" marker-end="url(#{uid}-spitze-q)" />
      {/each}
      <text x={X1 + 8} y={BALKEN_Y - 24} class="q-text">q</text>
    {/if}

    <!-- Lager -->
    <g class="lager">
      <path d="M{X0},{BALKEN_Y + 6} l-12,20 h24 z" />
      <line x1={X0 - 18} y1={BALKEN_Y + 26} x2={X0 + 18} y2={BALKEN_Y + 26} />
      <path d="M{X1},{BALKEN_Y + 6} l-12,17 h24 z" />
      <line x1={X1 - 18} y1={BALKEN_Y + 27} x2={X1 + 18} y2={BALKEN_Y + 27} />
    </g>
    <text x={X0 - 22} y={BALKEN_Y + 22} class="lagername" text-anchor="end">A</text>
    <text x={X1 + 22} y={BALKEN_Y + 22} class="lagername">B</text>

    <!-- Balken -->
    <rect x={X0 - 6} y={BALKEN_Y - 6} width={X1 - X0 + 12} height="12" rx="2" class="traeger" />

    <!-- Einzelkraft -->
    {#if F > 0}
      <line
        x1={kraftFuss[0]}
        y1={kraftFuss[1]}
        x2={xKraft}
        y2={BALKEN_Y - 7}
        class="pfeil lastpfeil"
        marker-end="url(#{uid}-spitze)"
      />
      <text x={kraftFuss[0] + 6} y={kraftFuss[1] - 4} class="beschriftung last-text">F</text>
    {/if}

    <!-- Diagramme -->
    {#each diagramme as d, i (d.v.name)}
      <g class="diagramm">
        <path d={d.flaeche} class="flaeche" />
        <line x1={X0} y1={d.nullY} x2={X1 + 20} y2={d.nullY} class="achse" />
        <text x={X1 + 24} y={d.nullY + 5} class="achsname">z</text>
        <path d={d.linie} class="verlauf" />
        <text x="10" y={d.nullY - AMPLITUDE + 4} class="diagrammname">
          {d.v.name[0]}<tspan class="index" dy="4">{d.v.name.slice(2)}</tspan>
        </text>
        <text x="10" y={d.nullY - AMPLITUDE + 20} class="einheit">in {d.v.einheit}</text>
        <circle cx={xSchnitt} cy={d.y(aktuelleWerte[i])} r="5" class="punkt" />
        <text
          x={xSchnitt + (z > l * 0.7 ? -10 : 10)}
          y={d.y(aktuelleWerte[i]) + (aktuelleWerte[i] >= 0 ? -8 : 18)}
          class="wert"
          text-anchor={z > l * 0.7 ? 'end' : 'start'}
        >
          {formatZahl(aktuelleWerte[i], 2)}
        </text>
      </g>
    {/each}

    <!-- Schnittstelle (ziehbar) -->
    <g
      class="schnitt"
      class:zieht
      onpointerdown={start}
      onpointermove={bewegen}
      onpointerup={ende}
      onpointercancel={ende}
      aria-hidden="true"
    >
      <rect x={xSchnitt - 18} y={BALKEN_Y - 30} width="36" height={H - BALKEN_Y + 10} class="griff" />
      <line x1={xSchnitt} y1={BALKEN_Y - 24} x2={xSchnitt} y2={H - 30} class="schnittlinie" />
      <circle cx={xSchnitt} cy={BALKEN_Y - 24} r="7" class="knauf" />
    </g>
    <text x={xSchnitt} y={H - 12} text-anchor="middle" class="zwert">z = {m(z)}</text>
  </svg>

  <p class="hinweis leise">
    Positive Werte sind nach oben aufgetragen. Die Schnittstelle (gestrichelte Linie) lässt sich auch direkt
    in der Zeichnung verschieben. Größtes Biegemoment: {formatZahl(mMax.M_B, 2)} kNm bei z = {m(mMax.z)}.
  </p>

  <div class="eingaben">
    <Regler id="{uid}-l" label="Stützweite <var>l</var>" einheit="m" min={1} max={12} schritt={0.1} bind:wert={l} />
    <Regler id="{uid}-F" label="Kraft <var>F</var>" einheit="kN" min={0} max={50} schritt={0.5} bind:wert={F} />
    <Regler id="{uid}-alpha" label="Winkel <var>α</var>" einheit="°" min={10} max={90} schritt={1} bind:wert={alphaGrad} />
    <Regler id="{uid}-a" label="Abstand <var>a</var>" einheit="m" min={0} max={l} schritt={0.05} bind:wert={aRoh} />
    <Regler id="{uid}-q" label="Streckenlast <var>q</var>" einheit="kN/m" min={0} max={10} schritt={0.1} bind:wert={q} />
    <Regler id="{uid}-z" label="Schnittstelle <var>z</var>" einheit="m" min={0} max={l} schritt={0.05} bind:wert={zRoh} />
  </div>

  <div class="ergebnisse" aria-live="polite">
    <p class="kurz">
      <span><var>F</var><sub>N</sub> = <strong>{kN(s.F_N)}</strong></span>
      <span><var>F</var><sub>Q</sub> = <strong>{kN(s.F_Q)}</strong></span>
      <span><var>M</var><sub>B</sub> = <strong>{formatZahl(s.M_B, 2)} kNm</strong></span>
    </p>
  </div>
  <div class="formeln">
    <p class="formeltitel">Auflagerkräfte</p>
    <div>{@html formelAuflager}</div>
    <p class="formeltitel">
      Gleichgewicht am linken Teilstück (Abschnitt {rechtsDerKraft ? 'II: a < z ≤ l' : 'I: 0 ≤ z ≤ a'})
    </p>
    <div>{@html formelSchnitt}</div>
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

  .lager path,
  .lager line {
    fill: none;
    stroke: var(--sim-lager);
    stroke-width: 2;
  }

  .lagername {
    font-weight: 700;
  }

  .q-flaeche {
    fill: var(--sim-last);
    fill-opacity: 0.08;
  }

  .q-pfeil {
    stroke: var(--sim-last);
    stroke-width: 1.5;
  }

  svg .q-text {
    fill: var(--sim-last);
    font-weight: 700;
  }

  .pfeil {
    stroke-width: 4;
    stroke-linecap: round;
  }

  .lastpfeil {
    stroke: var(--sim-last);
  }

  .f-last {
    fill: var(--sim-last);
  }

  .beschriftung {
    font-weight: 700;
  }

  svg .last-text {
    fill: var(--sim-last);
  }

  .flaeche {
    fill: var(--sim-reaktion);
    fill-opacity: 0.15;
  }

  .verlauf {
    fill: none;
    stroke: var(--sim-reaktion);
    stroke-width: 2.5;
    stroke-linejoin: round;
  }

  .achse {
    stroke: var(--text-leise);
    stroke-width: 1.2;
  }

  .achsname,
  .einheit {
    font-size: 13px;
  }

  svg .einheit {
    fill: var(--text-leise);
  }

  .diagrammname {
    font-weight: 700;
  }

  .index {
    font-size: 11px;
  }

  .punkt {
    fill: var(--hintergrund);
    stroke: var(--text);
    stroke-width: 2.5;
  }

  .wert {
    font-size: 14px;
    font-weight: 700;
  }

  .schnitt {
    cursor: ew-resize;
    touch-action: none;
  }

  .griff {
    fill: transparent;
  }

  .schnittlinie {
    stroke: var(--text);
    stroke-width: 1.5;
    stroke-dasharray: 6 4;
  }

  .knauf {
    fill: var(--hintergrund);
    stroke: var(--text);
    stroke-width: 3;
  }

  .zwert {
    font-size: 14px;
    font-weight: 700;
  }

  .hinweis {
    font-size: 0.85rem;
    margin: 0.5rem 0 1rem;
  }

  .eingaben {
    display: grid;
    gap: 0.5rem;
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
    padding: 0.25rem 0.75rem;
    overflow-x: auto;
  }

  .formeltitel {
    margin: 0.5rem 0 0;
    font-weight: 700;
    font-size: 0.95rem;
  }
</style>
