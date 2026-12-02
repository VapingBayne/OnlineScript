<!--
  Verschiebekraft in der Höhe h: Haften, Gleiten oder Kippen?
  Quader auf rauer Unterlage, Lage der Normalkraft um a verschoben.
  Nach einer Vorlage von B. Brown.
-->
<script lang="ts">
  import Regler from '../Regler.svelte';
  import Pfeil from '../Pfeil.svelte';
  import { kippenGleiten } from '@core/lib/mechanics/standsicherheit';
  import { formatZahl } from '@core/lib/format';
  import { texBlock, wertTex } from '@core/lib/tex';

  interface Props {
    gewicht?: number;
    kraft?: number;
    hoehe?: number;
    breite?: number;
    mu0?: number;
  }

  let { gewicht = 100, kraft = 30, hoehe = 0.5, breite = 0.4, mu0 = 0.5 }: Props = $props();
  const uid = $props.id();

  // svelte-ignore state_referenced_locally
  let FG = $state(gewicht);
  // svelte-ignore state_referenced_locally
  let F = $state(kraft);
  // svelte-ignore state_referenced_locally
  let h = $state(hoehe);
  // svelte-ignore state_referenced_locally
  let B = $state(breite);
  // svelte-ignore state_referenced_locally
  let mu = $state(mu0);

  const H = 0.8;
  const k = $derived(kippenGleiten(FG, F, h, B, H, mu));
  const grenze = $derived(!k.kippt && k.S < 1.05);
  const zahl = (x: number, d = 2) => (Number.isFinite(x) ? formatZahl(x, d) : '∞');

  // ---------------------------------------------------------------- Zeichnung
  const GY = 235;
  const SC = 200;
  const CX = 240;
  const PS = 0.5;
  const bp = $derived((B / 2) * SC);
  const hp = H * SC;
  const Sy = GY - hp / 2;
  const yh = $derived(GY - h * SC);
  const K = $derived({ x: CX + bp, y: GY });
  const Px = $derived(CX + Math.max(-k.b, Math.min(k.b, k.a)) * SC);

  // Krafteck
  const ks = $derived(Math.min(280 / Math.max(F, 1), 150 / FG, 1.4));
  const rw = $derived(F * ks);
  const rh = $derived(FG * ks);
  const ex0 = $derived(240 - rw / 2);
  const ey0 = $derived(105 - rh / 2);

  const status = $derived(
    k.kippt
      ? { klasse: 'bad', text: 'Kippen: S < 1 – das Standmoment ist kleiner als das Kippmoment.' }
      : grenze
        ? { klasse: 'warn', text: 'Kippgrenze: S ≈ 1' }
        : k.gleitet
          ? { klasse: 'warn', text: 'Gleiten: F > F_R0,max – der Körper rutscht, kippt aber nicht (S > 1).' }
          : { klasse: 'ok', text: 'Ruhe: Der Körper haftet und steht sicher (S > 1).' },
  );

  const formeln = $derived(
    texBlock(
      k.gleitet
        ? String.raw`\begin{aligned}
          F_{R0,\max} &= \mu_0 \cdot F_G = ${wertTex(mu)} \cdot ${wertTex(FG, 'N', 0)} &&= ${wertTex(k.FRmax, 'N', 1)} \lt F\\
          a &= \frac{F \left(h - \tfrac{H}{2}\right) + F_R \cdot \tfrac{H}{2}}{F_G} &&= ${wertTex(k.a, 'm', 3)}\\
          S &= \frac{b}{a} = \frac{${wertTex(k.b, 'm', 2)}}{${wertTex(Math.abs(k.a), 'm', 3)}} &&= ${wertTex(k.S, '', 2)}
        \end{aligned}`
        : String.raw`\begin{aligned}
          F_{R0,\max} &= \mu_0 \cdot F_G = ${wertTex(mu)} \cdot ${wertTex(FG, 'N', 0)} &&= ${wertTex(k.FRmax, 'N', 1)} \ge F\\
          a &= \frac{F \cdot h}{F_G} = \frac{${wertTex(F, 'N', 0)} \cdot ${wertTex(h, 'm')}}{${wertTex(FG, 'N', 0)}} &&= ${wertTex(k.a, 'm', 3)}\\
          S &= \frac{M_s}{M_k} = \frac{F_G \cdot b}{F \cdot h} = \frac{b}{a} = \frac{${wertTex(k.b, 'm', 2)}}{${wertTex(Math.abs(k.a), 'm', 3)}} &&= ${wertTex(k.S, '', 2)}
        \end{aligned}`,
    ),
  );
</script>

<figure class="simulation" aria-labelledby="{uid}-titel">
  <figcaption id="{uid}-titel"><strong>Simulation:</strong> Verschiebekraft in der Höhe h – Gleiten oder Kippen?</figcaption>

  <div class="sim-ansicht">
    <p>Freikörperbild mit Wirklinien (Körperhöhe 0,8 m)</p>
    <svg
      class="sim-zeichnung"
      viewBox="0 0 480 350"
      role="img"
      aria-label="Quader mit F_G = {zahl(FG, 0)} N, Verschiebekraft F = {zahl(F, 0)} N in h = {zahl(h)} m. {status.text}"
    >
      <line class="boden" x1="10" y1={GY} x2="470" y2={GY} />
      {#each Array.from({ length: 38 }, (_, i) => 14 + i * 12) as x (x)}
        <line class="schraffur" x1={x + 10} y1={GY} x2={x} y2={GY + 10} />
      {/each}

      <g class="kippbar" style:transform-origin="{K.x}px {K.y}px" style:transform="rotate({k.kippt ? 14 : 0}deg)">
        <rect x={CX - bp} y={GY - hp} width={2 * bp} height={hp} class="koerper" />
        <Pfeil x1={CX} y1={Sy - FG * PS} x2={CX} y2={Sy} farbe="var(--sim-fg)" />
        <text x={CX - 10} y={Sy - (FG * PS) / 2} text-anchor="end" style:fill="var(--sim-fg)" font-weight="700">F<tspan font-size="10" dy="3">G</tspan></text>
        <circle cx={CX} cy={Sy} r="4" style:fill="var(--sim-fg)" />
        <text x={CX + 9} y={Sy - 6} font-weight="700">S</text>
        {#if F > 0}
          <Pfeil x1={CX - bp - F * PS} y1={yh} x2={CX - bp} y2={yh} farbe="var(--sim-f)" />
          <text x={CX - bp - F * PS - 6} y={yh - 6} text-anchor="end" style:fill="var(--sim-f)" font-weight="700">F</text>
        {/if}
      </g>

      {#if !k.kippt}
        <line class="hilfslinie" x1={CX} y1={Sy - FG * PS - 8} x2={CX} y2={GY + 8} />
        <line class="hilfslinie" x1={CX - bp - 8} y1={yh} x2={CX + bp + 8} y2={yh} />
        <Pfeil x1={Px} y1={GY + FG * PS} x2={Px} y2={GY} farbe="var(--sim-fn)" />
        <text x={Px + 8} y={GY + FG * PS * 0.7} style:fill="var(--sim-fn)" font-weight="700">F<tspan font-size="10" dy="3">N</tspan></text>
        {#if k.FR > 0.05}
          <Pfeil x1={Px + k.FR * PS} y1={GY} x2={Px} y2={GY} farbe="var(--sim-fr)" />
          <text x={Px + k.FR * PS + 6} y={GY - 6} style:fill="var(--sim-fr)" font-weight="700">F<tspan font-size="10" dy="3">R</tspan></text>
        {/if}
        <text x={Px - 8} y={GY - 6} text-anchor="end" font-weight="700">P</text>

        <g class="leise" font-size="13">
          {#if h > 0.03}
            <Pfeil x1={CX - bp + 16} y1={(GY + yh) / 2} x2={CX - bp + 16} y2={yh} farbe="var(--text-leise)" dicke={1} kopf={7} />
            <Pfeil x1={CX - bp + 16} y1={(GY + yh) / 2} x2={CX - bp + 16} y2={GY} farbe="var(--text-leise)" dicke={1} kopf={7} />
            <text x={CX - bp + 22} y={(GY + yh) / 2 + 4} class="leise">h</text>
          {/if}
          <Pfeil x1={CX + bp / 2} y1={GY + 26} x2={CX} y2={GY + 26} farbe="var(--text-leise)" dicke={1} kopf={7} />
          <Pfeil x1={CX + bp / 2} y1={GY + 26} x2={CX + bp} y2={GY + 26} farbe="var(--text-leise)" dicke={1} kopf={7} />
          <text x={CX + bp / 2} y={GY + 42} text-anchor="middle" class="leise">b</text>
          {#if Math.abs(Px - CX) > 8}
            <Pfeil x1={(CX + Px) / 2} y1={GY + 58} x2={CX} y2={GY + 58} farbe="var(--text-leise)" dicke={1} kopf={7} />
            <Pfeil x1={(CX + Px) / 2} y1={GY + 58} x2={Px} y2={GY + 58} farbe="var(--text-leise)" dicke={1} kopf={7} />
            <text x={(CX + Px) / 2} y={GY + 74} text-anchor="middle" class="leise">a</text>
          {/if}
        </g>
        {#if k.gleitet}
          <Pfeil x1={CX - 30} y1={GY - hp - 18} x2={CX + 30} y2={GY - hp - 18} farbe="var(--text-leise)" dicke={2} />
          <text x={CX + 38} y={GY - hp - 14} class="leise">v</text>
        {/if}
      {:else}
        <text x="14" y="26" font-weight="700" style:fill="var(--fehler)">Der Körper kippt um die Kippkante K.</text>
        <text x={K.x + 8} y={GY + 18} font-weight="700">K</text>
      {/if}
    </svg>
  </div>

  <div class="sim-ansicht">
    <p>{k.gleitet ? 'Offenes Krafteck (Gleiten): Resultierende ≠ 0' : 'Krafteck (Ruhe: geschlossen)'}</p>
    <svg class="sim-zeichnung" viewBox="0 0 480 220" role="img" aria-label="Krafteck aus Normalkraft, Verschiebekraft, Gewichtskraft und Reibungskraft.">
      <Pfeil x1={ex0} y1={ey0 + rh} x2={ex0} y2={ey0} farbe="var(--sim-fn)" dicke={2.5} />
      <text x={ex0 - 8} y={ey0 + rh / 2} text-anchor="end" style:fill="var(--sim-fn)" font-weight="700">F<tspan font-size="10" dy="3">N</tspan></text>
      {#if F > 0.5}
        <Pfeil x1={ex0} y1={ey0} x2={ex0 + rw} y2={ey0} farbe="var(--sim-f)" dicke={2.5} />
        <text x={ex0 + rw / 2} y={ey0 - 8} text-anchor="middle" style:fill="var(--sim-f)" font-weight="700">F</text>
      {/if}
      <Pfeil x1={ex0 + rw} y1={ey0} x2={ex0 + rw} y2={ey0 + rh} farbe="var(--sim-fg)" dicke={2.5} />
      <text x={ex0 + rw + 8} y={ey0 + rh / 2} style:fill="var(--sim-fg)" font-weight="700">F<tspan font-size="10" dy="3">G</tspan></text>
      {#if k.FR > 0.5}
        <Pfeil x1={ex0 + rw} y1={ey0 + rh} x2={ex0 + rw - k.FR * ks} y2={ey0 + rh} farbe="var(--sim-fr)" dicke={2.5} />
        <text x={ex0 + rw - (k.FR * ks) / 2} y={ey0 + rh + 20} text-anchor="middle" style:fill="var(--sim-fr)" font-weight="700">F<tspan font-size="10" dy="3">R</tspan></text>
      {/if}
      {#if k.gleitet}
        <Pfeil x1={ex0} y1={ey0 + rh + 10} x2={ex0 + rw - k.FR * ks} y2={ey0 + rh + 10} farbe="var(--sim-res)" dicke={2} />
        <text x={ex0 + (rw - k.FR * ks) / 2} y={ey0 + rh + 30} text-anchor="middle" style:fill="var(--sim-res)" font-weight="700">F<tspan font-size="10" dy="3">res</tspan></text>
      {/if}
    </svg>
  </div>

  <div class="sim-eingaben">
    <Regler id="{uid}-g" label="Gewichtskraft <var>F</var><sub>G</sub>" einheit="N" min={20} max={200} schritt={5} bind:wert={FG} />
    <Regler id="{uid}-f" label="Verschiebekraft <var>F</var>" einheit="N" min={0} max={150} schritt={1} bind:wert={F} />
    <Regler id="{uid}-h" label="Angriffshöhe <var>h</var>" einheit="m" min={0} max={0.8} schritt={0.01} bind:wert={h} />
    <Regler id="{uid}-b" label="Körperbreite <var>B</var>" einheit="m" min={0.2} max={1} schritt={0.02} bind:wert={B} />
    <Regler id="{uid}-m" label="Haftreibungszahl <var>µ</var><sub>0</sub>" einheit="" min={0.1} max={1} schritt={0.01} bind:wert={mu} />
  </div>

  <p class="sim-status {status.klasse}" aria-live="polite">
    {status.text}
    <small>
      Kippen vor Gleiten, wenn h &gt; b/µ₀ = {zahl(k.hGrenze)} m – hier tritt bei wachsender Kraft zuerst
      {h > k.hGrenze ? 'Kippen' : 'Gleiten'} ein.
    </small>
  </p>

  <ul class="sim-werte">
    <li><span class="name">Kippmoment M<sub>k</sub> = F·h</span><span class="wert">{zahl(k.Mk, 1)} Nm</span></li>
    <li><span class="name">Standmoment M<sub>s</sub> = F<sub>G</sub>·b</span><span class="wert">{zahl(k.Ms, 1)} Nm</span></li>
    <li><span class="name">Standsicherheit S</span><span class="wert">{zahl(k.S)}</span></li>
    <li><span class="name">Lage von F<sub>N</sub>: a</span><span class="wert">{zahl(k.a, 3)} m</span></li>
    <li><span class="name">Reibungskraft F<sub>R</sub></span><span class="wert">{zahl(k.FR, 1)} N</span></li>
    <li><span class="name">F<sub>R0,max</sub></span><span class="wert">{zahl(k.FRmax, 1)} N</span></li>
    <li><span class="name">F<sub>kipp</sub> (S = 1)</span><span class="wert">{zahl(k.FKipp, 1)} N</span></li>
    <li><span class="name">h<sub>krit</sub> (S = 1)</span><span class="wert">{zahl(k.hKrit)} m</span></li>
  </ul>

  <div class="sim-formeln">{@html formeln}</div>
</figure>

<style>
  .kippbar {
    transition: transform 0.4s ease;
  }

  @media (prefers-reduced-motion: reduce) {
    .kippbar {
      transition: none;
    }
  }
</style>
