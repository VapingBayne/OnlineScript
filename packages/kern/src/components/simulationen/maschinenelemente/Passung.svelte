<!--
  ISO-Passungen: Toleranzfelder von Bohrung und Welle zur Nulllinie,
  Höchst-/Mindestspiel bzw. -übermaß und Passungsart live.
  Abmaße per Schieberegler/Zahlenfeld oder Auswahl gängiger Passungen (Ø 25 mm).
-->
<script lang="ts">
  import katex from 'katex';
  import Regler from '../Regler.svelte';
  import { passung } from '@kern/lib/maschinenelemente/berechnung';
  import { formatZahl, zahlLatex } from '@kern/lib/format';

  interface Props {
    /** Nennmaß in mm */
    nennmass?: number;
    /** Abmaße in µm: Bohrung ES/EI, Welle es/ei */
    ES?: number;
    EI?: number;
    es?: number;
    ei?: number;
  }

  let { nennmass = 25, ES: ES0 = 21, EI: EI0 = 0, es: es0 = -7, ei: ei0 = -20 }: Props = $props();

  const uid = $props.id();

  // svelte-ignore state_referenced_locally
  let N = $state(nennmass);
  // svelte-ignore state_referenced_locally
  let ES = $state(ES0);
  // svelte-ignore state_referenced_locally
  let EI = $state(EI0);
  // svelte-ignore state_referenced_locally
  let es = $state(es0);
  // svelte-ignore state_referenced_locally
  let ei = $state(ei0);

  /** Abmaße für Nennmaßbereich über 18 bis 30 mm (ISO 286) */
  const VORLAGEN: { name: string; ES: number; EI: number; es: number; ei: number }[] = [
    { name: 'H8/d9 – sehr viel Spiel', ES: 33, EI: 0, es: -65, ei: -117 },
    { name: 'H8/f7 – merklich Spiel', ES: 33, EI: 0, es: -20, ei: -41 },
    { name: 'H7/g6 – kaum merkliches Spiel', ES: 21, EI: 0, es: -7, ei: -20 },
    { name: 'H7/h6 – gerade noch von Hand verschiebbar', ES: 21, EI: 0, es: 0, ei: -13 },
    { name: 'H7/k6 – Übergangspassung', ES: 21, EI: 0, es: 15, ei: 2 },
    { name: 'H7/n6 – Übergangspassung', ES: 21, EI: 0, es: 28, ei: 15 },
    { name: 'H7/p6 – Übermaß, mit Druck fügen', ES: 21, EI: 0, es: 35, ei: 22 },
    { name: 'H7/s6 – Übermaß, mit Druck und Erwärmen', ES: 21, EI: 0, es: 48, ei: 35 },
  ];
  let vorlage = $state('');

  function waehle() {
    const v = VORLAGEN.find((x) => x.name === vorlage);
    if (!v) return;
    N = 25;
    ES = v.ES;
    EI = v.EI;
    es = v.es;
    ei = v.ei;
  }

  // Grenzabmaße dürfen sich nicht überkreuzen
  const gueltig = $derived(ES >= EI && es >= ei);
  const p = $derived(gueltig ? passung(N, ES, EI, es, ei) : undefined);

  // ---------------------------------------------------------------- Zeichnung
  const B = 640;
  const H = 320;
  const Y0 = 160; // Nulllinie
  const werte = $derived([ES, EI, es, ei, 10, -10]);
  const skala = $derived(120 / Math.max(...werte.map(Math.abs)));
  const y = (um: number) => Y0 - um * skala;

  const BOHRUNG_X = 200;
  const WELLE_X = 360;
  const BREITE = 90;

  const mm = (x: number) => formatZahl(x, 3, 3);
  const um = (x: number) => `${x > 0 ? '+' : ''}${formatZahl(x, 0)} µm`;

  function tex(t: string): string {
    return katex.renderToString(t, { displayMode: true, throwOnError: false });
  }

  const vz = (x: number) => (x < 0 ? `(${zahlLatex(x, 0)})` : zahlLatex(x, 0));

  const formeln = $derived(
    p
      ? tex(
          String.raw`\begin{aligned}
          S_g &= ES - ei = ${zahlLatex(ES, 0)} - ${vz(ei)} = ${zahlLatex(p.Sg, 0)}\,\mu\text{m} \\
          S_k &= EI - es = ${zahlLatex(EI, 0)} - ${vz(es)} = ${zahlLatex(p.Sk, 0)}\,\mu\text{m} \\
          T_p &= T_B + T_W = ${zahlLatex(p.TB, 0)} + ${zahlLatex(p.TW, 0)} = ${zahlLatex(p.Tp, 0)}\,\mu\text{m}
          \end{aligned}`,
        )
      : '',
  );
</script>

<figure class="simulation" aria-labelledby="{uid}-titel">
  <figcaption id="{uid}-titel">
    <strong>Simulation:</strong> ISO-Passung – Toleranzfelder von Bohrung und Welle
  </figcaption>

  <svg
    viewBox="0 0 {B} {H}"
    role="img"
    aria-label="Toleranzfeld der Bohrung von {um(EI)} bis {um(ES)}, der Welle von {um(ei)} bis {um(es)}. {p ? p.art : 'ungültige Eingabe'}."
  >
    <!-- Nulllinie -->
    <line x1="60" y1={Y0} x2={B - 40} y2={Y0} class="nulllinie" />
    <text x={B - 40} y={Y0 - 6} text-anchor="end" class="klein">Nulllinie (Nennmaß {formatZahl(N, 0)} mm)</text>

    {#if gueltig}
      <!-- Bohrung -->
      <rect x={BOHRUNG_X} y={y(ES)} width={BREITE} height={Math.max(2, (ES - EI) * skala)} class="feld bohrung" />
      <text x={BOHRUNG_X + BREITE / 2} y={Math.min(y(ES), y(EI)) - 10} text-anchor="middle" class="titel">Bohrung</text>
      <text x={BOHRUNG_X - 8} y={y(ES) + 5} text-anchor="end" class="klein">ES = {um(ES)}</text>
      <text x={BOHRUNG_X - 8} y={y(EI) + 5} text-anchor="end" class="klein">EI = {um(EI)}</text>

      <!-- Welle -->
      <rect x={WELLE_X} y={y(es)} width={BREITE} height={Math.max(2, (es - ei) * skala)} class="feld welle" />
      <text x={WELLE_X + BREITE / 2} y={Math.min(y(es), y(ei)) - 10} text-anchor="middle" class="titel">Welle</text>
      <text x={WELLE_X + BREITE + 8} y={y(es) + 5} class="klein">es = {um(es)}</text>
      <text x={WELLE_X + BREITE + 8} y={y(ei) + 5} class="klein">ei = {um(ei)}</text>
    {:else}
      <text x={B / 2} y={Y0 + 40} text-anchor="middle" class="warnung">Das obere Abmaß muss größer als das untere sein.</text>
    {/if}
  </svg>

  <div class="eingaben">
    <label class="vorlage">
      <span>Gängige Passung (Ø 25 mm, Einheitsbohrung)</span>
      <select bind:value={vorlage} onchange={waehle}>
        <option value="">– selbst eingeben –</option>
        {#each VORLAGEN as v (v.name)}
          <option value={v.name}>{v.name}</option>
        {/each}
      </select>
    </label>
    <Regler id="{uid}-N" label="Nennmaß <var>N</var>" einheit="mm" min={1} max={500} schritt={1} bind:wert={N} />
    <Regler id="{uid}-ES" label="Bohrung oberes Abmaß <var>ES</var>" einheit="µm" min={-150} max={150} schritt={1} bind:wert={ES} />
    <Regler id="{uid}-EI" label="Bohrung unteres Abmaß <var>EI</var>" einheit="µm" min={-150} max={150} schritt={1} bind:wert={EI} />
    <Regler id="{uid}-es" label="Welle oberes Abmaß <var>es</var>" einheit="µm" min={-150} max={150} schritt={1} bind:wert={es} />
    <Regler id="{uid}-ei" label="Welle unteres Abmaß <var>ei</var>" einheit="µm" min={-150} max={150} schritt={1} bind:wert={ei} />
  </div>

  {#if p}
    <div class="ergebnisse" aria-live="polite">
      <p class="kurz"><strong>{p.art}</strong></p>
      <table>
        <thead><tr><th></th><th>Höchstmaß</th><th>Mindestmaß</th><th>Toleranz</th></tr></thead>
        <tbody>
          <tr><th>Bohrung</th><td>G<sub>oB</sub> = {mm(p.GoB)} mm</td><td>G<sub>uB</sub> = {mm(p.GuB)} mm</td><td>T<sub>B</sub> = {formatZahl(p.TB, 0)} µm</td></tr>
          <tr><th>Welle</th><td>G<sub>oW</sub> = {mm(p.GoW)} mm</td><td>G<sub>uW</sub> = {mm(p.GuW)} mm</td><td>T<sub>W</sub> = {formatZahl(p.TW, 0)} µm</td></tr>
        </tbody>
      </table>
      <p class="leise">
        {#if p.art === 'Spielpassung'}
          Höchstspiel {formatZahl(p.Sg, 0)} µm, Mindestspiel {formatZahl(p.Sk, 0)} µm.
        {:else if p.art === 'Übermaßpassung'}
          Höchstübermaß {formatZahl(-p.Sk, 0)} µm, Mindestübermaß {formatZahl(-p.Sg, 0)} µm
          (negative Spielwerte bedeuten Übermaß).
        {:else}
          Höchstspiel {formatZahl(p.Sg, 0)} µm, Höchstübermaß {formatZahl(-p.Sk, 0)} µm.
        {/if}
      </p>
    </div>
    <div class="formeln">{@html formeln}</div>
  {/if}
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

  .nulllinie {
    stroke: var(--text);
    stroke-width: 2;
  }

  .feld {
    stroke-width: 2;
  }

  .bohrung {
    fill: var(--sim-reaktion);
    fill-opacity: 0.35;
    stroke: var(--sim-reaktion);
  }

  .welle {
    fill: var(--sim-last);
    fill-opacity: 0.35;
    stroke: var(--sim-last);
  }

  .titel {
    font-weight: 700;
  }

  .klein {
    font-size: 13px;
  }

  svg .warnung {
    fill: var(--sim-last);
    font-weight: 700;
  }

  .eingaben {
    display: grid;
    gap: 0.5rem;
    margin-top: 1rem;
  }

  .vorlage {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
  }

  .vorlage select {
    font: inherit;
    color: var(--text);
    background: var(--hintergrund);
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    padding: 0.5rem;
    min-height: 2.75rem;
    max-width: 100%;
  }

  .ergebnisse {
    overflow-x: auto;
  }

  .kurz {
    font-size: 1.2rem;
    margin: 1rem 0 0.5rem;
  }

  table {
    border-collapse: collapse;
    font-size: 0.95rem;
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
