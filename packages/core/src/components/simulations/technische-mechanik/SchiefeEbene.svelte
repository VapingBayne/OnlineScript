<!--
  Selbsthemmung an der schiefen Ebene: Körper sich selbst überlassen (Fall 0).
  Freikörperbild mit Angriffspunkten S und P sowie (geschlossenes) Krafteck.
  Nach einer Vorlage von B. Brown.
-->
<script lang="ts">
  import Regler from '../Regler.svelte';
  import Pfeil from '../Pfeil.svelte';
  import { schiefeEbene, bogen } from '@core/lib/mechanics/reibung';
  import { formatZahl } from '@core/lib/format';
  import { bogenPfad, punkte, type Punkt } from '@core/lib/svg';
  import { texBlock, wertTex } from '@core/lib/tex';

  interface Props {
    alpha?: number;
    gewicht?: number;
    mu0?: number;
  }

  let { alpha = 25, gewicht = 100, mu0 = 0.5 }: Props = $props();
  const uid = $props.id();

  // svelte-ignore state_referenced_locally
  let a = $state(alpha);
  // svelte-ignore state_referenced_locally
  let FG = $state(gewicht);
  // svelte-ignore state_referenced_locally
  let mu = $state(mu0);
  let komponenten = $state(true);

  const e = $derived(schiefeEbene(FG, a, mu));

  // ---------------------------------------------------------------- Lageplan
  const PIVOT = { x: 40, y: 292 };
  const K = 0.5; // px je N
  const BW = 72;
  const BH = 42;

  const ar = $derived(bogen(a));
  const ex = $derived({ x: Math.cos(ar), y: -Math.sin(ar) }); // hangaufwärts
  const ey = $derived({ x: Math.sin(ar), y: Math.cos(ar) }); // in die Ebene hinein
  const L = $derived(a > 0.5 ? Math.min(400, 250 / Math.sin(ar)) : 400);
  const C = $derived({ x: PIVOT.x + 0.55 * L * ex.x, y: PIVOT.y + 0.55 * L * ex.y });
  const w = (x: number, y: number): Punkt => ({ x: C.x + x * ex.x + y * ey.x, y: C.y + x * ex.y + y * ey.y });
  const add = (p: Punkt, v: Punkt, f: number): Punkt => ({ x: p.x + v.x * f, y: p.y + v.y * f });

  const rampe = $derived({ x: PIVOT.x + L * ex.x, y: PIVOT.y + L * ex.y });
  const block = $derived([w(-BW / 2, 0), w(BW / 2, 0), w(BW / 2, -BH), w(-BW / 2, -BH)]);
  const S = $derived(w(0, -BH / 2));
  const P = $derived(w(-(BH / 2) * Math.tan(ar), 0));
  const unten = { x: 0, y: 1 };
  const minusEx = $derived({ x: -ex.x, y: -ex.y });
  const minusEy = $derived({ x: -ey.x, y: -ey.y });

  const fgEnde = $derived(add(S, unten, FG * K));
  const fgxEnde = $derived(add(S, minusEx, e.FGx * K));
  const fgyEnde = $derived(add(S, ey, e.FGy * K));
  const fnEnde = $derived(add(P, minusEy, e.FN * K));
  const frEnde = $derived(add(P, ex, e.FR0 * K));

  // ---------------------------------------------------------------- Krafteck
  const K2 = 1.15;
  const T = { x: 180, y: 35 };
  const B = $derived({ x: T.x, y: T.y + FG * K2 });
  const R = $derived(add(T, ey, e.FGy * K2));
  const Lp = $derived(add(B, minusEy, e.FN * K2));
  const E = $derived(add(Lp, ex, e.FR0 * K2));
  const rhoEff = $derived((Math.atan2(e.FR0, e.FN) * 180) / Math.PI);
  const grenzRichtung = $derived({
    x: -ey.x * Math.cos(bogen(e.rho0)) + ex.x * Math.sin(bogen(e.rho0)),
    y: -ey.y * Math.cos(bogen(e.rho0)) + ex.y * Math.sin(bogen(e.rho0)),
  });

  const N = (x: number) => `${formatZahl(x, 1)} N`;
  const gradTxt = (x: number) => `${formatZahl(x, 1)}°`;

  const status = $derived(
    e.zustand === 'gleiten'
      ? { klasse: 'bad', text: `Rutschen: α > ρ₀ (${gradTxt(a)} > ${gradTxt(e.rho0)}) – das Krafteck ist offen.` }
      : e.zustand === 'grenze'
        ? { klasse: 'warn', text: `Grenzzustand der Ruhe: α = ρ₀ = ${gradTxt(e.rho0)}` }
        : { klasse: 'ok', text: `Selbsthemmung: α ≤ ρ₀ (${gradTxt(a)} ≤ ${gradTxt(e.rho0)}) – der Körper haftet.` },
  );

  const formeln = $derived(
    texBlock(String.raw`\begin{aligned}
      \tan\rho_0 &= \mu_0 = ${wertTex(mu)} &&\Rightarrow\; \rho_0 = ${wertTex(e.rho0, '°', 1)}\\
      F_N &= F_G \cos\alpha = ${wertTex(FG, 'N', 0)} \cdot \cos ${wertTex(a, '°', 1)} &&= ${wertTex(e.FN, 'N', 1)}\\
      F_{Gx} &= F_G \sin\alpha = ${wertTex(FG, 'N', 0)} \cdot \sin ${wertTex(a, '°', 1)} &&= ${wertTex(e.FGx, 'N', 1)}\\
      F_{R0,\max} &= \mu_0 \cdot F_N = ${wertTex(mu)} \cdot ${wertTex(e.FN, 'N', 1)} &&= ${wertTex(e.FR0max, 'N', 1)}
    \end{aligned}`),
  );
</script>

<figure class="simulation" aria-labelledby="{uid}-titel">
  <figcaption id="{uid}-titel"><strong>Simulation:</strong> Selbsthemmung an der schiefen Ebene</figcaption>

  <div class="sim-ansichten zwei">
    <div class="sim-ansicht">
      <p>Lageplan und Freikörperbild</p>
      <svg
        class="sim-zeichnung"
        viewBox="0 0 460 320"
        role="img"
        aria-label="Körper auf schiefer Ebene mit α = {gradTxt(a)}. Gewichtskraft {N(FG)}, Normalkraft {N(e.FN)}, Haftreibungskraft {N(e.FR0)}."
      >
        <line class="boden" x1="15" y1={PIVOT.y} x2="450" y2={PIVOT.y} />
        <polygon points={punkte([PIVOT, rampe, { x: rampe.x, y: PIVOT.y }])} style:fill="var(--flaeche-2)" />
        <line class="linie" x1={PIVOT.x} y1={PIVOT.y} x2={rampe.x} y2={rampe.y} stroke-width="3" />
        <path d={bogenPfad(PIVOT.x, PIVOT.y, 55, 0, a)} class="linie" stroke-width="1.5" />
        <text x={PIVOT.x + 66} y={PIVOT.y - 8} class="leise">α</text>

        <polygon points={punkte(block)} class="koerper" />
        <line class="hilfslinie" x1={S.x} y1={S.y} x2={P.x + (P.x - S.x) * 0.6} y2={P.y + (P.y - S.y) * 0.6} />

        {#if komponenten}
          <polyline class="hilfslinie" points={punkte([fgxEnde, add(fgxEnde, ey, e.FGy * K), fgyEnde])} />
          <Pfeil x1={S.x} y1={S.y} x2={fgxEnde.x} y2={fgxEnde.y} farbe="var(--sim-gx)" dicke={2.5} />
          <Pfeil x1={S.x} y1={S.y} x2={fgyEnde.x} y2={fgyEnde.y} farbe="var(--sim-gy)" dicke={2.5} />
          <text x={fgxEnde.x - 8} y={fgxEnde.y - 8} text-anchor="end" style:fill="var(--sim-gx)" font-weight="700">F<tspan font-size="10" dy="3">Gx</tspan></text>
          <text x={fgyEnde.x + 8} y={fgyEnde.y + 4} style:fill="var(--sim-gy)" font-weight="700">F<tspan font-size="10" dy="3">Gy</tspan></text>
        {/if}
        <Pfeil x1={S.x} y1={S.y} x2={fgEnde.x} y2={fgEnde.y} farbe="var(--sim-fg)" />
        <text x={fgEnde.x + 8} y={fgEnde.y - 4} style:fill="var(--sim-fg)" font-weight="700">F<tspan font-size="10" dy="3">G</tspan></text>

        <Pfeil x1={P.x} y1={P.y} x2={fnEnde.x} y2={fnEnde.y} farbe="var(--sim-fn)" />
        <text x={fnEnde.x - 6} y={fnEnde.y - 6} text-anchor="end" style:fill="var(--sim-fn)" font-weight="700">F<tspan font-size="10" dy="3">N</tspan></text>
        <Pfeil x1={P.x} y1={P.y} x2={frEnde.x} y2={frEnde.y} farbe="var(--sim-fr)" />
        <text x={frEnde.x + 6} y={frEnde.y - 6} style:fill="var(--sim-fr)" font-weight="700">F<tspan font-size="10" dy="3">R0</tspan></text>

        <circle cx={S.x} cy={S.y} r="4" style:fill="var(--sim-fg)" />
        <text x={S.x - 10} y={S.y - 8} text-anchor="end" font-weight="700">S</text>
        <circle cx={P.x} cy={P.y} r="3.5" style:fill="var(--sim-fn)" />
        <text x={P.x + 6} y={P.y + 16} font-weight="700">P</text>
      </svg>
    </div>

    <div class="sim-ansicht">
      <p>{e.zustand === 'gleiten' ? 'Offenes Krafteck – Resultierende hangabwärts' : 'Geschlossenes Krafteck: F_G + F_N + F_R0 = 0'}</p>
      <svg
        class="sim-zeichnung"
        viewBox="0 0 360 300"
        role="img"
        aria-label={e.zustand === 'gleiten' ? 'Offenes Krafteck, die Resultierende zeigt hangabwärts.' : 'Geschlossenes Krafteck aus Gewichtskraft, Normalkraft und Haftreibungskraft.'}
      >
        <line class="hilfslinie" x1={B.x} y1={B.y} x2={B.x + grenzRichtung.x * ((e.FN * K2) / Math.cos(bogen(e.rho0)))} y2={B.y + grenzRichtung.y * ((e.FN * K2) / Math.cos(bogen(e.rho0)))} style:stroke="var(--sim-fr)" />
        {#if komponenten}
          <Pfeil x1={T.x} y1={T.y} x2={R.x} y2={R.y} farbe="var(--sim-gy)" dicke={2} />
          <Pfeil x1={R.x} y1={R.y} x2={B.x} y2={B.y} farbe="var(--sim-gx)" dicke={2} />
        {/if}
        <Pfeil x1={T.x} y1={T.y} x2={B.x} y2={B.y} farbe="var(--sim-fg)" />
        <text x={T.x - 10} y={(T.y + B.y) / 2} text-anchor="end" style:fill="var(--sim-fg)" font-weight="700">F<tspan font-size="10" dy="3">G</tspan></text>
        <Pfeil x1={B.x} y1={B.y} x2={Lp.x} y2={Lp.y} farbe="var(--sim-fn)" />
        <text x={(B.x + Lp.x) / 2 - 10} y={(B.y + Lp.y) / 2 + 4} text-anchor="end" style:fill="var(--sim-fn)" font-weight="700">F<tspan font-size="10" dy="3">N</tspan></text>
        <Pfeil x1={Lp.x} y1={Lp.y} x2={E.x} y2={E.y} farbe="var(--sim-fr)" />
        <text x={(Lp.x + E.x) / 2 - 8} y={(Lp.y + E.y) / 2 - 8} text-anchor="end" style:fill="var(--sim-fr)" font-weight="700">F<tspan font-size="10" dy="3">R0</tspan></text>
        {#if e.zustand === 'gleiten'}
          <Pfeil x1={T.x} y1={T.y} x2={E.x} y2={E.y} farbe="var(--sim-res)" dicke={2.5} />
          <text x={(T.x + E.x) / 2 - 8} y={(T.y + E.y) / 2} text-anchor="end" style:fill="var(--sim-res)" font-weight="700">F<tspan font-size="10" dy="3">res</tspan></text>
        {/if}
        <path d={bogenPfad(T.x, T.y, 38, -90, -90 + a)} class="linie" stroke-width="1.5" />
        <text x={T.x + 14} y={T.y + 56} class="leise">α</text>
        {#if rhoEff > 0.3}
          <path d={bogenPfad(B.x, B.y, 32, 90 + a - rhoEff, 90 + a)} stroke-width="1.5" fill="none" style:stroke="var(--sim-fr)" />
          <text x={B.x + 4} y={B.y - 38} style:fill="var(--sim-fr)">{e.zustand === 'haften' ? 'ρ' : 'ρ₀'}</text>
        {/if}
      </svg>
    </div>
  </div>

  <div class="sim-eingaben">
    <Regler id="{uid}-a" label="Neigung <var>α</var>" einheit="°" min={0} max={60} schritt={0.5} bind:wert={a} />
    <Regler id="{uid}-g" label="Gewichtskraft <var>F</var><sub>G</sub>" einheit="N" min={10} max={200} schritt={5} bind:wert={FG} />
    <Regler id="{uid}-m" label="Haftreibungszahl <var>µ</var><sub>0</sub>" einheit="" min={0.1} max={1} schritt={0.01} bind:wert={mu} />
    <label class="umschalter"><input type="checkbox" bind:checked={komponenten} /> Komponenten F<sub>Gx</sub>, F<sub>Gy</sub> anzeigen</label>
  </div>

  <p class="sim-status {status.klasse}" aria-live="polite">{status.text}</p>

  <ul class="sim-werte">
    <li><span class="name">Reibungswinkel ρ₀</span><span class="wert">{gradTxt(e.rho0)}</span></li>
    <li><span class="name">Normalkraft F<sub>N</sub></span><span class="wert">{N(e.FN)}</span></li>
    <li><span class="name">Hangabtrieb F<sub>Gx</sub></span><span class="wert">{N(e.FGx)}</span></li>
    <li><span class="name">Haftreibung F<sub>R0</sub></span><span class="wert">{N(e.FR0)}</span></li>
    <li><span class="name">größtmöglich F<sub>R0,max</sub></span><span class="wert">{N(e.FR0max)}</span></li>
  </ul>

  <div class="sim-formeln">{@html formeln}</div>
  <p class="sim-hinweis">
    F<sub>G</sub>, F<sub>Gx</sub>, F<sub>Gy</sub> greifen im Schwerpunkt S an, F<sub>N</sub> und F<sub>R0</sub> im Punkt P, in
    dem die Wirklinie von F<sub>G</sub> die Auflagefläche schneidet. Die strichlierte grüne Linie im Krafteck ist der Rand des
    Reibungsfächers (Winkel ρ₀).
  </p>
</figure>

<style>
  .umschalter {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-height: 2.5rem;
    cursor: pointer;
  }

  .umschalter input {
    width: 1.2rem;
    height: 1.2rem;
    accent-color: var(--fach-farbe);
  }
</style>
