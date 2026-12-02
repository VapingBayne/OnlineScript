<!--
  Reibungsfächer (eben) und Reibungskegel (räumlich): Lage der Reaktionskraft F_E.
  Nach einer Vorlage von B. Brown.
-->
<script lang="ts">
  import Regler from '../Regler.svelte';
  import Pfeil from '../Pfeil.svelte';
  import { reibungsfaecher, bogen } from '@core/lib/mechanics/reibung';
  import { formatZahl } from '@core/lib/format';
  import { bogenPfad, punkte } from '@core/lib/svg';
  import { texBlock, wertTex } from '@core/lib/tex';

  interface Props {
    gewicht?: number;
    fx?: number;
    fy?: number;
    mu0?: number;
  }

  let { gewicht = 100, fx = 30, fy = 0, mu0 = 0.5 }: Props = $props();
  const uid = $props.id();

  // svelte-ignore state_referenced_locally
  let FG = $state(gewicht);
  // svelte-ignore state_referenced_locally
  let Fx = $state(fx);
  // svelte-ignore state_referenced_locally
  let Fy = $state(fy);
  // svelte-ignore state_referenced_locally
  let mu = $state(mu0);

  const r = $derived(reibungsfaecher(FG, Fx, Fy, mu));
  const N = (x: number) => `${formatZahl(x, 1)} N`;
  const gradTxt = (x: number) => `${formatZahl(x, 1)}°`;

  // ---------------------------------------------------------------- 2D-Schnitt in Zugrichtung
  const FS = 0.5;
  const S = { x: 200, y: 125 };
  const P = { x: 200, y: 150 };
  const FAN = 170;
  const vz = $derived(Fx < 0 ? -1 : 1); // Richtung der Zugkraft im Schnitt
  const fanBreite = $derived(FAN * Math.tan(bogen(r.rho0)));

  // ---------------------------------------------------------------- 3D-Kegel
  let rotX = $state(0.45);
  let rotY = $state(0.6);
  const K3 = 0.7;
  const KEGEL = 140;
  const ZX = 200;
  const ZY = 80;

  function projiziere(x: number, y: number, z: number) {
    const x1 = x * Math.cos(rotY) + z * Math.sin(rotY);
    const z1 = -x * Math.sin(rotY) + z * Math.cos(rotY);
    const y2 = y * Math.cos(rotX) - z1 * Math.sin(rotX);
    return { x: ZX + x1, y: ZY + y2 };
  }

  const platte = $derived(
    [
      [-110, -110],
      [110, -110],
      [110, 110],
      [-110, 110],
    ].map(([x, z]) => projiziere(x!, 0, z!)),
  );
  const kegelRand = $derived(
    Array.from({ length: 48 }, (_, i) => {
      const w = (i / 48) * 2 * Math.PI;
      const rr = KEGEL * Math.tan(bogen(r.rho0));
      return projiziere(rr * Math.cos(w), KEGEL, rr * Math.sin(w));
    }),
  );
  const ursprung = $derived(projiziere(0, 0, 0));
  const feFuss = $derived(projiziere(-r.FRx * K3, r.FN * K3, -r.FRy * K3));
  const noetigFuss = $derived(projiziere(Fx * K3, r.FN * K3, Fy * K3));
  const achse = $derived(projiziere(0, KEGEL + 25, 0));
  const zugEnde = $derived(projiziere(Fx * K3, 0, Fy * K3));

  let ziehen: { x: number; y: number } | null = null;
  function start(ev: PointerEvent) {
    ziehen = { x: ev.clientX, y: ev.clientY };
    (ev.currentTarget as Element).setPointerCapture(ev.pointerId);
  }
  function bewegen(ev: PointerEvent) {
    if (!ziehen) return;
    rotY += (ev.clientX - ziehen.x) * 0.01;
    rotX = Math.max(-0.2, Math.min(1.4, rotX + (ev.clientY - ziehen.y) * 0.01));
    ziehen = { x: ev.clientX, y: ev.clientY };
  }
  function taste(ev: KeyboardEvent) {
    const schritt = 0.1;
    if (ev.key === 'ArrowLeft') rotY -= schritt;
    else if (ev.key === 'ArrowRight') rotY += schritt;
    else if (ev.key === 'ArrowUp') rotX = Math.max(-0.2, rotX - schritt);
    else if (ev.key === 'ArrowDown') rotX = Math.min(1.4, rotX + schritt);
    else return;
    ev.preventDefault();
  }

  const status = $derived(
    r.zustand === 'gleiten'
      ? {
          klasse: 'bad',
          text: 'Gleiten: Die nötige Reaktionskraft läge außerhalb des Reibungsfächers. F_E bleibt am Rand, der Rest beschleunigt den Körper.',
        }
      : r.zustand === 'grenze'
        ? { klasse: 'warn', text: 'Grenzfall: F_E liegt genau auf dem Rand des Reibungsfächers bzw. -kegels.' }
        : { klasse: 'ok', text: 'Haften: F_E liegt innerhalb des Reibungsfächers bzw. -kegels.' },
  );

  const formeln = $derived(
    texBlock(String.raw`\begin{aligned}
      \tan\rho_0 &= \mu_0 = ${wertTex(mu)} &&\Rightarrow\; \rho_0 = ${wertTex(r.rho0, '°', 1)}\\
      F_{R0,\max} &= \mu_0 \cdot F_N = ${wertTex(mu)} \cdot ${wertTex(r.FN, 'N', 0)} &&= ${wertTex(r.FRmax, 'N', 1)}\\
      F &= \sqrt{F_x^2 + F_y^2} = \sqrt{${wertTex(Fx, '', 0)}^2 + ${wertTex(Fy, '', 0)}^2}\,\text{N} &&= ${wertTex(r.Fxy, 'N', 1)}\\
      \tan\rho &= \frac{F_R}{F_N} = \frac{${wertTex(r.FR, 'N', 1)}}{${wertTex(r.FN, 'N', 0)}} &&\Rightarrow\; \rho = ${wertTex(r.rho, '°', 1)}
    \end{aligned}`),
  );
</script>

<figure class="simulation" aria-labelledby="{uid}-titel">
  <figcaption id="{uid}-titel"><strong>Simulation:</strong> Reibungsfächer und Reibungskegel</figcaption>

  <div class="sim-ansichten zwei">
    <div class="sim-ansicht">
      <p>Ebenes System: Reibungsfächer (Schnitt in Zugrichtung)</p>
      <svg
        class="sim-zeichnung"
        viewBox="0 0 400 340"
        role="img"
        aria-label="Körper mit Zugkraft {N(r.Fxy)}; Reaktionskraft unter ρ = {gradTxt(r.rho)}, Reibungsfächer mit ρ₀ = {gradTxt(r.rho0)}."
      >
        <polygon
          points={punkte([P, { x: P.x - fanBreite, y: P.y + FAN }, { x: P.x + fanBreite, y: P.y + FAN }])}
          style:fill="color-mix(in srgb, var(--sim-fr) 15%, transparent)"
          style:stroke="var(--sim-fr)"
          stroke-width="1.5"
        />
        <path d={bogenPfad(P.x, P.y, 60, -90 - r.rho0, -90)} fill="none" stroke-width="1" style:stroke="var(--sim-fr)" />
        <path d={bogenPfad(P.x, P.y, 60, -90, -90 + r.rho0)} fill="none" stroke-width="1" style:stroke="var(--sim-fr)" />
        <text x={P.x - 30} y={P.y + 78} class="leise" font-size="12">ρ₀</text>
        <text x={P.x + 18} y={P.y + 78} class="leise" font-size="12">ρ₀</text>

        <line class="boden" x1="30" y1={P.y} x2="370" y2={P.y} />
        <rect x="150" y="100" width="100" height="50" class="koerper" />
        <line class="hilfslinie" x1={S.x} y1={S.y - FG * FS - 6} x2={S.x} y2={P.y + r.FN * FS + 6} />

        <Pfeil x1={S.x} y1={S.y - FG * FS} x2={S.x} y2={S.y} farbe="var(--sim-fg)" />
        <text x={S.x - 8} y={S.y - (FG * FS) / 2} text-anchor="end" style:fill="var(--sim-fg)" font-weight="700">F<tspan font-size="10" dy="3">G</tspan></text>
        {#if r.Fxy > 0.5}
          <Pfeil x1={S.x} y1={S.y} x2={S.x + vz * r.Fxy * FS} y2={S.y} farbe="var(--sim-f)" />
          <text x={S.x + vz * (r.Fxy * FS + 8)} y={S.y - 6} text-anchor={vz > 0 ? 'start' : 'end'} style:fill="var(--sim-f)" font-weight="700">F</text>
          <Pfeil x1={P.x} y1={P.y} x2={P.x - vz * r.FR * FS} y2={P.y} farbe="var(--sim-fr)" dicke={2.5} />
          <text x={P.x - vz * (r.FR * FS + 6)} y={P.y - 6} text-anchor={vz > 0 ? 'end' : 'start'} style:fill="var(--sim-fr)" font-weight="700">F<tspan font-size="10" dy="3">R</tspan></text>
        {/if}
        {#if r.zustand === 'gleiten'}
          <Pfeil x1={P.x + vz * r.Fxy * FS} y1={P.y + r.FN * FS} x2={P.x} y2={P.y} farbe="var(--sim-res)" dicke={2} gestrichelt />
          <text x={P.x + vz * (r.Fxy * FS + 6)} y={P.y + r.FN * FS + 14} text-anchor={vz > 0 ? 'start' : 'end'} style:fill="var(--sim-res)" font-size="12">nötig</text>
        {/if}
        <Pfeil x1={P.x} y1={P.y + r.FN * FS} x2={P.x} y2={P.y} farbe="var(--sim-fn)" dicke={2.5} />
        <text x={P.x - 8} y={P.y + r.FN * FS} text-anchor="end" style:fill="var(--sim-fn)" font-weight="700">F<tspan font-size="10" dy="3">N</tspan></text>
        <Pfeil x1={P.x + vz * r.FR * FS} y1={P.y + r.FN * FS} x2={P.x} y2={P.y} farbe="var(--sim-res)" />
        <text x={P.x + vz * (r.FR * FS + 8)} y={P.y + r.FN * FS * 0.6} text-anchor={vz > 0 ? 'start' : 'end'} style:fill="var(--sim-res)" font-weight="700">F<tspan font-size="10" dy="3">E</tspan></text>

        <circle cx={S.x} cy={S.y} r="3.5" style:fill="var(--sim-fg)" />
        <text x={S.x + 8} y={S.y - 6} font-weight="700">S</text>
        <text x={P.x + 8} y={P.y + 16} font-weight="700">P</text>
      </svg>
    </div>

    <div class="sim-ansicht">
      <p>Räumliches System: Reibungskegel (ziehen oder Pfeiltasten zum Drehen)</p>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <svg
        class="sim-zeichnung drehbar"
        viewBox="0 0 400 340"
        role="img"
        tabindex="0"
        aria-label="Reibungskegel mit Öffnungswinkel 2ρ₀ = {gradTxt(2 * r.rho0)}; die Reaktionskraft F_E liegt {r.zustand === 'gleiten' ? 'auf dem Kegelmantel' : 'innerhalb des Kegels'}. Mit den Pfeiltasten drehbar."
        onpointerdown={start}
        onpointermove={bewegen}
        onpointerup={() => (ziehen = null)}
        onpointercancel={() => (ziehen = null)}
        onkeydown={taste}
      >
        <polygon points={punkte(platte)} fill="none" class="linie" stroke-width="1.5" />
        <polygon
          points={punkte(kegelRand)}
          style:fill="color-mix(in srgb, var(--sim-fr) 15%, transparent)"
          style:stroke="var(--sim-fr)"
          stroke-width="1.5"
        />
        {#each [0, 12, 24, 36] as i (i)}
          <line x1={ursprung.x} y1={ursprung.y} x2={kegelRand[i]!.x} y2={kegelRand[i]!.y} stroke-width="1.2" style:stroke="var(--sim-fr)" />
        {/each}
        <line class="hilfslinie" x1={ursprung.x} y1={ursprung.y} x2={achse.x} y2={achse.y} />
        {#if r.Fxy > 0.5}
          <Pfeil x1={ursprung.x} y1={ursprung.y} x2={zugEnde.x} y2={zugEnde.y} farbe="var(--sim-f)" dicke={2.5} />
          <text x={zugEnde.x + 6} y={zugEnde.y - 6} style:fill="var(--sim-f)" font-weight="700">F</text>
        {/if}
        {#if r.zustand === 'gleiten'}
          <Pfeil x1={noetigFuss.x} y1={noetigFuss.y} x2={ursprung.x} y2={ursprung.y} farbe="var(--sim-res)" dicke={2} gestrichelt />
        {/if}
        <Pfeil x1={feFuss.x} y1={feFuss.y} x2={ursprung.x} y2={ursprung.y} farbe="var(--sim-res)" />
        <text x={feFuss.x + 8} y={feFuss.y} style:fill="var(--sim-res)" font-weight="700">F<tspan font-size="10" dy="3">E</tspan></text>
        <circle cx={ursprung.x} cy={ursprung.y} r="3.5" style:fill="var(--text)" />
      </svg>
    </div>
  </div>

  <div class="sim-eingaben">
    <Regler id="{uid}-g" label="Gewichtskraft <var>F</var><sub>G</sub>" einheit="N" min={10} max={200} schritt={5} bind:wert={FG} />
    <Regler id="{uid}-x" label="Zugkraft <var>F</var><sub>x</sub>" einheit="N" min={-100} max={100} schritt={2} bind:wert={Fx} />
    <Regler id="{uid}-y" label="Zugkraft <var>F</var><sub>y</sub> (räumlich)" einheit="N" min={-100} max={100} schritt={2} bind:wert={Fy} />
    <Regler id="{uid}-m" label="Haftreibungszahl <var>µ</var><sub>0</sub>" einheit="" min={0.1} max={1} schritt={0.01} bind:wert={mu} />
  </div>

  <p class="sim-status {status.klasse}" aria-live="polite">{status.text}</p>

  <ul class="sim-werte">
    <li><span class="name">Reibungswinkel ρ₀</span><span class="wert">{gradTxt(r.rho0)}</span></li>
    <li><span class="name">Winkel von F<sub>E</sub>: ρ</span><span class="wert">{gradTxt(r.rho)}</span></li>
    <li><span class="name">Normalkraft F<sub>N</sub></span><span class="wert">{N(r.FN)}</span></li>
    <li><span class="name">Reibungskraft F<sub>R</sub></span><span class="wert">{N(r.FR)}</span></li>
    <li><span class="name">größtmöglich F<sub>R0,max</sub></span><span class="wert">{N(r.FRmax)}</span></li>
    <li><span class="name">Reaktionskraft F<sub>E</sub></span><span class="wert">{N(r.FE)}</span></li>
  </ul>

  <div class="sim-formeln">{@html formeln}</div>
  <p class="sim-hinweis">
    F<sub>E</sub> ist die Resultierende aus F<sub>N</sub> und F<sub>R</sub> und wirkt von unten auf den Körper. Sie kann nie
    außerhalb des Reibungsfächers liegen – beim Gleiten liegt sie auf dem Rand.
  </p>
</figure>

<style>
  .drehbar {
    cursor: grab;
    touch-action: none;
  }

  .drehbar:active {
    cursor: grabbing;
  }
</style>
