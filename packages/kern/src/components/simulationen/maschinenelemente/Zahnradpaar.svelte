<!--
  Stirnradpaar: Modul, Zähnezahlen und Antriebsdrehzahl per Schieberegler/Zahlenfeld.
  Die beiden Räder kämmen sichtbar miteinander (Animation, abschaltbar). Teilkreise,
  Kopf-/Fußkreis, Achsabstand, Übersetzung und Abtriebsdrehzahl live mit eingesetzten Werten.
-->
<script lang="ts">
  import katex from 'katex';
  import Regler from '../Regler.svelte';
  import { radpaar, stirnrad } from '@kern/lib/maschinenelemente/berechnung';
  import { formatZahl, zahlLatex } from '@kern/lib/format';

  interface Props {
    /** Modul in mm */
    modul?: number;
    /** Zähnezahlen von Ritzel (treibend) und Rad */
    zaehne1?: number;
    zaehne2?: number;
    /** Antriebsdrehzahl in 1/min */
    drehzahl?: number;
  }

  let { modul = 4, zaehne1 = 12, zaehne2 = 24, drehzahl = 1200 }: Props = $props();

  const uid = $props.id();

  // svelte-ignore state_referenced_locally
  let m = $state(modul);
  // svelte-ignore state_referenced_locally
  let z1 = $state(zaehne1);
  // svelte-ignore state_referenced_locally
  let z2 = $state(zaehne2);
  // svelte-ignore state_referenced_locally
  let n1 = $state(drehzahl);

  // Zähnezahlen nur ganzzahlig verwenden
  const Z1 = $derived(Math.max(6, Math.round(z1)));
  const Z2 = $derived(Math.max(6, Math.round(z2)));

  const r1 = $derived(stirnrad(m, Z1));
  const r2 = $derived(stirnrad(m, Z2));
  const p = $derived(radpaar(m, Z1, Z2, n1));

  // ---------------------------------------------------------------- Animation
  let laeuft = $state(true);
  let winkel = $state(0); // Drehwinkel des Ritzels in rad

  $effect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      laeuft = false;
    }
  });

  $effect(() => {
    if (!laeuft) return;
    let letzte = performance.now();
    let id = 0;
    const schritt = (jetzt: number) => {
      const dt = Math.min(0.05, (jetzt - letzte) / 1000);
      letzte = jetzt;
      // sichtbare Drehgeschwindigkeit: langsam, aber proportional zu n₁
      winkel += dt * 2 * Math.PI * (0.04 + (0.2 * n1) / 3000);
      id = requestAnimationFrame(schritt);
    };
    id = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(id);
  });

  // ---------------------------------------------------------------- Zeichnung
  const B = 640;
  const H = 340;
  const RAND = 20;

  const skala = $derived(
    Math.min((B - 2 * RAND) / (r1.da / 2 + p.a + r2.da / 2), (H - 2 * RAND - 20) / Math.max(r1.da, r2.da)),
  );
  const cy = H / 2 - 5;
  const cx1 = $derived(B / 2 - (skala * (p.a + r2.da / 2 - r1.da / 2)) / 2);
  const cx2 = $derived(cx1 + p.a * skala);

  /** Vereinfachte Zahnform (Trapez) als SVG-Pfad um den Ursprung */
  function zahnkranz(r: { da: number; df: number }, z: number): string {
    const ra = (r.da / 2) * skala;
    const rf = (r.df / 2) * skala;
    const tau = (2 * Math.PI) / z;
    const pt = (rad: number, w: number) => `${(rad * Math.cos(w)).toFixed(2)},${(rad * Math.sin(w)).toFixed(2)}`;
    let d = '';
    for (let k = 0; k < z; k++) {
      const t = k * tau;
      d += `${k === 0 ? 'M' : 'L'}${pt(rf, t - tau / 2)} L${pt(rf, t - 0.29 * tau)} L${pt(ra, t - 0.13 * tau)} L${pt(ra, t + 0.13 * tau)} L${pt(rf, t + 0.29 * tau)} `;
    }
    return d + 'Z';
  }

  const pfad1 = $derived(zahnkranz(r1, Z1));
  const pfad2 = $derived(zahnkranz(r2, Z2));

  const grad = (rad: number) => (rad * 180) / Math.PI;
  // Rad 2 so verdreht, dass am Wälzpunkt eine Zahnlücke dem Ritzelzahn gegenübersteht
  const phi1 = $derived(winkel);
  const phi2 = $derived(Math.PI - Math.PI / Z2 - (winkel * Z1) / Z2);

  const mm = (x: number) => `${formatZahl(x, 2)} mm`;

  function tex(t: string): string {
    return katex.renderToString(t, { displayMode: true, throwOnError: false });
  }

  const formeln = $derived(
    tex(
      String.raw`\begin{aligned}
      d_1 &= z_1 \cdot m = ${Z1} \cdot ${zahlLatex(m, 2)}\,\text{mm} = ${zahlLatex(r1.d, 2)}\,\text{mm} \\
      d_2 &= z_2 \cdot m = ${Z2} \cdot ${zahlLatex(m, 2)}\,\text{mm} = ${zahlLatex(r2.d, 2)}\,\text{mm} \\[4pt]
      a &= \frac{d_1 + d_2}{2} = \frac{${zahlLatex(r1.d, 2)}\,\text{mm} + ${zahlLatex(r2.d, 2)}\,\text{mm}}{2} = ${zahlLatex(p.a, 2)}\,\text{mm} \\[4pt]
      i &= \frac{z_2}{z_1} = \frac{${Z2}}{${Z1}} = ${zahlLatex(p.i, 3)} \\[4pt]
      n_2 &= \frac{n_1}{i} = \frac{${zahlLatex(n1, 0)}\,\text{min}^{-1}}{${zahlLatex(p.i, 3)}} = \mathbf{${zahlLatex(p.n2, 1)}\,\textbf{min}^{-1}}
      \end{aligned}`,
    ),
  );
</script>

<figure class="simulation" aria-labelledby="{uid}-titel">
  <figcaption id="{uid}-titel">
    <strong>Simulation:</strong> Stirnradpaar – Übersetzung, Teilkreise und Achsabstand
  </figcaption>

  <svg
    viewBox="0 0 {B} {H}"
    role="img"
    aria-label="Ritzel mit {Z1} Zähnen kämmt mit einem Rad mit {Z2} Zähnen, Modul {formatZahl(m, 2)} mm. Übersetzung i = {formatZahl(p.i, 3)}, Achsabstand {mm(p.a)}, Abtriebsdrehzahl {formatZahl(p.n2, 1)} pro Minute."
  >
    <!-- Mittellinie und Achsabstand -->
    <line x1={cx1} y1={cy} x2={cx2} y2={cy} class="mittellinie" />

    <g transform="translate({cx1},{cy})">
      <path d={pfad1} transform="rotate({grad(phi1)})" class="rad rad1" />
      <circle r={(r1.d / 2) * skala} class="teilkreis" />
      <circle r={Math.max(3, (r1.df / 2) * skala * 0.25)} class="nabe" />
      <line x1="0" y1="0" x2={(r1.df / 2) * skala * 0.8} y2="0" transform="rotate({grad(phi1)})" class="markierung" />
    </g>
    <g transform="translate({cx2},{cy})">
      <path d={pfad2} transform="rotate({grad(phi2)})" class="rad rad2" />
      <circle r={(r2.d / 2) * skala} class="teilkreis" />
      <circle r={Math.max(3, (r2.df / 2) * skala * 0.2)} class="nabe" />
      <line x1="0" y1="0" x2={(r2.df / 2) * skala * 0.8} y2="0" transform="rotate({grad(phi2 + Math.PI / Z2)})" class="markierung" />
    </g>

    <!-- Wälzpunkt C -->
    <circle cx={cx1 + (r1.d / 2) * skala} cy={cy} r="4" class="waelzpunkt" />
    <text x={cx1 + (r1.d / 2) * skala + 6} y={cy - 8} class="klein fett">C</text>

    <!-- Achsabstand -->
    <line x1={cx1} y1={H - 18} x2={cx2} y2={H - 18} class="mass" />
    <line x1={cx1} y1={cy} x2={cx1} y2={H - 12} class="hilfe" />
    <line x1={cx2} y1={cy} x2={cx2} y2={H - 12} class="hilfe" />
    <text x={(cx1 + cx2) / 2} y={H - 24} text-anchor="middle" class="klein">a = {mm(p.a)}</text>

    <text x={cx1} y={RAND} text-anchor="middle" class="klein fett ritzel-text">Ritzel z₁ = {Z1}</text>
    <text x={cx2} y={RAND} text-anchor="middle" class="klein fett rad-text">Rad z₂ = {Z2}</text>
  </svg>

  <div class="steuerung">
    <button type="button" onclick={() => (laeuft = !laeuft)} aria-pressed={laeuft}>
      {laeuft ? '⏸ Anhalten' : '▶ Drehen'}
    </button>
    <span class="leise">Das Rad dreht sich {formatZahl(p.i, 2)}-mal langsamer und in die Gegenrichtung.</span>
  </div>

  <div class="eingaben">
    <Regler id="{uid}-m" label="Modul <var>m</var>" einheit="mm" min={1} max={10} schritt={0.5} bind:wert={m} />
    <Regler id="{uid}-z1" label="Zähnezahl Ritzel <var>z</var><sub>1</sub>" einheit="" min={8} max={40} schritt={1} bind:wert={z1} />
    <Regler id="{uid}-z2" label="Zähnezahl Rad <var>z</var><sub>2</sub>" einheit="" min={8} max={100} schritt={1} bind:wert={z2} />
    <Regler id="{uid}-n1" label="Antriebsdrehzahl <var>n</var><sub>1</sub>" einheit="1/min" min={10} max={3000} schritt={10} bind:wert={n1} />
  </div>

  <div class="ergebnisse" aria-live="polite">
    <table>
      <thead><tr><th></th><th>Teilkreis d</th><th>Kopfkreis d<sub>a</sub></th><th>Fußkreis d<sub>f</sub></th></tr></thead>
      <tbody>
        <tr><th>Ritzel</th><td>{mm(r1.d)}</td><td>{mm(r1.da)}</td><td>{mm(r1.df)}</td></tr>
        <tr><th>Rad</th><td>{mm(r2.d)}</td><td>{mm(r2.da)}</td><td>{mm(r2.df)}</td></tr>
      </tbody>
    </table>
    <p class="leise">
      Teilung p = m · π = {mm(r1.p)}, Zahnhöhe h = 2,25 · m = {mm(r1.h)}, Umfangsgeschwindigkeit am
      Teilkreis v = {formatZahl(p.v, 2)} m/s.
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

  .rad {
    stroke: var(--text);
    stroke-width: 1.2;
    stroke-linejoin: round;
  }

  .rad1 {
    fill: var(--sim-last);
    fill-opacity: 0.35;
  }

  .rad2 {
    fill: var(--sim-traeger);
    fill-opacity: 0.3;
  }

  .teilkreis {
    fill: none;
    stroke: var(--text);
    stroke-width: 1;
    stroke-dasharray: 8 3 2 3;
    opacity: 0.8;
  }

  .nabe {
    fill: var(--hintergrund);
    stroke: var(--text);
    stroke-width: 1.5;
  }

  .markierung {
    stroke: var(--text);
    stroke-width: 2.5;
    stroke-linecap: round;
  }

  .mittellinie {
    stroke: var(--text);
    stroke-dasharray: 10 4 2 4;
    opacity: 0.6;
  }

  .waelzpunkt {
    fill: var(--sim-reaktion);
  }

  .mass {
    stroke: var(--text);
    stroke-width: 1.2;
  }

  .hilfe {
    stroke: var(--text);
    stroke-dasharray: 3 3;
    opacity: 0.5;
  }

  .klein {
    font-size: 13px;
  }

  .fett {
    font-weight: 700;
  }

  svg .ritzel-text {
    fill: var(--sim-last);
  }

  svg .rad-text {
    fill: var(--sim-traeger);
  }

  .steuerung {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
    margin-top: 0.75rem;
  }

  .steuerung button {
    font: inherit;
    min-height: 2.75rem;
    padding: 0.4rem 1rem;
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    background: var(--hintergrund);
    color: var(--text);
    cursor: pointer;
  }

  .eingaben {
    display: grid;
    gap: 0.5rem;
    margin-top: 1rem;
  }

  .ergebnisse {
    overflow-x: auto;
  }

  table {
    border-collapse: collapse;
    font-size: 0.95rem;
    margin-top: 1rem;
  }

  th,
  td {
    padding: 0.25rem 0.75rem 0.25rem 0;
    text-align: left;
  }

  .formeln {
    background: var(--hintergrund);
    border-radius: var(--radius);
    padding: 0 0.75rem;
    overflow-x: auto;
  }
</style>
