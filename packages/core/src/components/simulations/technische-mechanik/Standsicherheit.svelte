<!--
  Standsicherheit: Körper auf rauer, waagrechter Standfläche (kein Rutschen),
  waagrechte Kraft F in der Höhe a. Kippmoment gegen Standmoment.
  Nach einer Vorlage von B. Brown.
-->
<script lang="ts">
  import Regler from '../Regler.svelte';
  import Pfeil from '../Pfeil.svelte';
  import { standsicherheit, trapezSchwerpunkt } from '@core/lib/mechanics/standsicherheit';
  import { formatZahl } from '@core/lib/format';
  import { punkte } from '@core/lib/svg';
  import { texBlock, wertTex } from '@core/lib/tex';

  interface Props {
    gewicht?: number;
    kraft?: number;
    hoehe?: number;
    breite?: number;
    kopf?: number;
  }

  let { gewicht = 1000, kraft = 300, hoehe = 0.8, breite = 0.6, kopf = 60 }: Props = $props();
  const uid = $props.id();

  // svelte-ignore state_referenced_locally
  let FG = $state(gewicht);
  // svelte-ignore state_referenced_locally
  let F = $state(kraft);
  // svelte-ignore state_referenced_locally
  let a = $state(hoehe);
  // svelte-ignore state_referenced_locally
  let B = $state(breite);
  // svelte-ignore state_referenced_locally
  let r = $state(kopf);

  const H = 1;
  const s = $derived(standsicherheit(FG, F, a, B));
  const ys = $derived(trapezSchwerpunkt(H, r / 100));
  const grenze = $derived(!s.kippt && s.S < 1.03);
  const zahl = (x: number, d = 2) => (Number.isFinite(x) ? formatZahl(x, d) : '∞');

  // ---------------------------------------------------------------- Zeichnung
  const GY = 245;
  const SC = 185; // px je m
  const CX = 220;
  const PS = 0.06; // px je N
  const bp = $derived((B / 2) * SC);
  const tp = $derived(((B / 2) * r * SC) / 100);
  const ya = $derived(GY - a * SC);
  const Sy = $derived(GY - ys * SC);
  const xl = $derived(CX - (bp + ((tp - bp) * a) / H));
  const K = $derived({ x: CX + bp, y: GY });
  const fPx = $derived(s.f * SC);
  const Bx = $derived(CX + Math.min(s.f, s.b) * SC);
  const wlEnde = $derived.by(() => {
    const t = Math.min(1.6, (470 - CX) / Math.max(fPx, 1));
    return { x: CX + fPx * t, y: ya + (GY - ya) * t };
  });

  const status = $derived(
    s.kippt
      ? { klasse: 'bad', text: 'S < 1: Der Körper kippt um die Kippkante K.' }
      : grenze
        ? { klasse: 'warn', text: 'S ≈ 1: Kippgrenze – die Resultierende geht durch die Kippkante.' }
        : { klasse: 'ok', text: 'S > 1: sicherer Stand.' },
  );

  const formeln = $derived(
    texBlock(String.raw`\begin{aligned}
      M_k &= F \cdot a = ${wertTex(F, 'N', 0)} \cdot ${wertTex(a, 'm')} &&= ${wertTex(s.Mk, 'Nm', 1)}\\
      M_s &= F_G \cdot b = ${wertTex(FG, 'N', 0)} \cdot ${wertTex(s.b, 'm', 2)} &&= ${wertTex(s.Ms, 'Nm', 1)}\\
      S &= \frac{M_s}{M_k} = \frac{${wertTex(s.Ms, 'Nm', 1)}}{${wertTex(s.Mk, 'Nm', 1)}} &&= ${wertTex(s.S, '', 2)}\\
      f &= \frac{F \cdot a}{F_G} = ${wertTex(s.f, 'm', 3)} \qquad S = \frac{b}{f} = \frac{${wertTex(s.b, 'm', 2)}}{${wertTex(s.f, 'm', 3)}} &&= ${wertTex(s.S, '', 2)}
    \end{aligned}`),
  );
</script>

<figure class="simulation" aria-labelledby="{uid}-titel">
  <figcaption id="{uid}-titel"><strong>Simulation:</strong> Standsicherheit</figcaption>

  <div class="sim-ansicht">
    <p>Körper mit Wirklinien (Höhe 1 m, raue Standfläche: kein Rutschen)</p>
    <svg
      class="sim-zeichnung"
      viewBox="0 0 480 330"
      role="img"
      aria-label="Körper mit F_G = {zahl(FG, 0)} N und waagrechter Kraft F = {zahl(F, 0)} N in a = {zahl(a)} m. Standsicherheit S = {zahl(s.S)}."
    >
      <line class="boden" x1="10" y1={GY} x2="470" y2={GY} />
      {#each Array.from({ length: 38 }, (_, i) => 14 + i * 12) as x (x)}
        <line class="schraffur" x1={x + 10} y1={GY} x2={x} y2={GY + 10} />
      {/each}

      <g class="kippbar" style:transform-origin="{K.x}px {K.y}px" style:transform="rotate({s.kippt ? 14 : 0}deg)">
        <polygon
          points={punkte([
            { x: CX - bp, y: GY },
            { x: CX + bp, y: GY },
            { x: CX + tp, y: GY - H * SC },
            { x: CX - tp, y: GY - H * SC },
          ])}
          class="koerper"
        />
        <Pfeil x1={CX} y1={Sy - FG * PS} x2={CX} y2={Sy} farbe="var(--sim-fg)" />
        <text x={CX - 10} y={Sy - (FG * PS) / 2} text-anchor="end" style:fill="var(--sim-fg)" font-weight="700">F<tspan font-size="10" dy="3">G</tspan></text>
        <circle cx={CX} cy={Sy} r="4" style:fill="var(--sim-fg)" />
        <text x={CX + 9} y={Sy - 6} font-weight="700">S</text>
        {#if F > 0}
          <Pfeil x1={xl - F * PS} y1={ya} x2={xl} y2={ya} farbe="var(--sim-f)" />
          <text x={xl - F * PS - 6} y={ya - 6} text-anchor="end" style:fill="var(--sim-f)" font-weight="700">F</text>
        {/if}
      </g>

      {#if !s.kippt}
        <line class="hilfslinie" x1={CX} y1={Sy - FG * PS - 8} x2={CX} y2={GY + 8} />
        <line class="hilfslinie" x1={xl - 12} y1={ya} x2={CX + bp + 12} y2={ya} />
        {#if F > 0}
          <line x1={CX} y1={ya} x2={wlEnde.x} y2={wlEnde.y} stroke-width="1.8" style:stroke="var(--sim-res)" />
          <text x={CX + 10} y={ya + (GY - ya) * 0.3} font-size="12" style:fill="var(--sim-res)">WL der Resultierenden</text>
          {#if s.f <= s.b}
            <Pfeil x1={Bx} y1={GY + FG * PS * 0.8} x2={Bx} y2={GY} farbe="var(--sim-fn)" dicke={2.5} />
            <Pfeil x1={Bx + F * PS} y1={GY} x2={Bx} y2={GY} farbe="var(--sim-fr)" dicke={2.5} />
          {/if}
        {/if}

        <!-- Bemaßung -->
        <g class="leise" font-size="13">
          <line class="hilfslinie" x1="40" y1={ya} x2={xl - 14} y2={ya} />
          <Pfeil x1={40} y1={(GY + ya) / 2} x2={40} y2={ya} farbe="var(--text-leise)" dicke={1} kopf={7} />
          <Pfeil x1={40} y1={(GY + ya) / 2} x2={40} y2={GY} farbe="var(--text-leise)" dicke={1} kopf={7} />
          <text x="48" y={(GY + ya) / 2 + 4} class="leise">a</text>
          <Pfeil x1={CX + bp / 2} y1={GY + 46} x2={CX} y2={GY + 46} farbe="var(--text-leise)" dicke={1} kopf={7} />
          <Pfeil x1={CX + bp / 2} y1={GY + 46} x2={CX + bp} y2={GY + 46} farbe="var(--text-leise)" dicke={1} kopf={7} />
          <text x={CX + bp / 2} y={GY + 62} text-anchor="middle" class="leise">b</text>
          {#if fPx > 10 && CX + fPx < 470}
            <Pfeil x1={CX + fPx / 2} y1={GY + 24} x2={CX} y2={GY + 24} farbe="var(--text-leise)" dicke={1} kopf={7} />
            <Pfeil x1={CX + fPx / 2} y1={GY + 24} x2={CX + fPx} y2={GY + 24} farbe="var(--text-leise)" dicke={1} kopf={7} />
            <text x={CX + fPx / 2} y={GY + 40} text-anchor="middle" class="leise">f</text>
          {/if}
        </g>
        <circle cx={CX} cy={GY} r="3.5" style:fill="var(--text)" />
        <text x={CX - 8} y={GY - 8} text-anchor="end" font-weight="700">A</text>
        {#if F > 0 && CX + fPx < 470}
          <circle cx={CX + fPx} cy={GY} r="3.5" style:fill="var(--text)" />
          <text x={CX + fPx + 6} y={GY - 8} font-weight="700">{s.f <= s.b ? 'B' : 'C'}</text>
        {/if}
      {:else}
        <text x="14" y="26" font-weight="700" style:fill="var(--fehler)">Der Körper kippt um die Kippkante K (S &lt; 1).</text>
      {/if}
      <text x={K.x + 8} y={GY + 18} font-weight="700">K</text>
    </svg>
  </div>

  <div class="sim-ansicht">
    <p>Kippmoment gegen Standmoment</p>
    <svg class="sim-zeichnung" viewBox="0 0 480 120" role="img" aria-label="Kippmoment {zahl(s.Mk, 0)} Nm, Standmoment {zahl(s.Ms, 0)} Nm.">
      {#each [{ t: 'M_k = F · a', v: s.Mk, farbe: 'var(--sim-f)', y: 28 }, { t: 'M_s = F_G · b', v: s.Ms, farbe: 'var(--sim-fg)', y: 78 }] as balken (balken.t)}
        <text x="14" y={balken.y - 6} font-size="13" style:fill={balken.farbe} font-weight="700">{balken.t} = {zahl(balken.v, 0)} Nm</text>
        <rect x="14" y={balken.y} height="22" width={Math.max(2, (balken.v / (Math.max(s.Mk, s.Ms, 1) * 1.1)) * 300)} style:fill={balken.farbe} />
      {/each}
      <text x="466" y="70" text-anchor="end" font-size="24" font-weight="700" style:fill={s.kippt ? 'var(--fehler)' : grenze ? 'var(--warnung)' : 'var(--erfolg)'}>S = {zahl(s.S)}</text>
    </svg>
  </div>

  <div class="sim-eingaben">
    <Regler id="{uid}-g" label="Gewichtskraft <var>F</var><sub>G</sub>" einheit="N" min={100} max={2000} schritt={50} bind:wert={FG} />
    <Regler id="{uid}-f" label="Kraft <var>F</var>" einheit="N" min={0} max={1500} schritt={10} bind:wert={F} />
    <Regler id="{uid}-a" label="Angriffshöhe <var>a</var>" einheit="m" min={0.05} max={1} schritt={0.01} bind:wert={a} />
    <Regler id="{uid}-b" label="Standfläche <var>B</var>" einheit="m" min={0.3} max={1.2} schritt={0.02} bind:wert={B} />
    <Regler id="{uid}-r" label="Kopfbreite" einheit="% von B" min={20} max={100} schritt={5} bind:wert={r} />
  </div>

  <p class="sim-status {status.klasse}" aria-live="polite">{status.text}</p>

  <ul class="sim-werte">
    <li><span class="name">Kippmoment M<sub>k</sub></span><span class="wert">{zahl(s.Mk, 1)} Nm</span></li>
    <li><span class="name">Standmoment M<sub>s</sub></span><span class="wert">{zahl(s.Ms, 1)} Nm</span></li>
    <li><span class="name">Standsicherheit S</span><span class="wert">{zahl(s.S)}</span></li>
    <li><span class="name">Abstand f (A bis B)</span><span class="wert">{zahl(s.f, 3)} m</span></li>
    <li><span class="name">a<sub>krit</sub> (S = 1)</span><span class="wert">{zahl(s.aKrit)} m</span></li>
    <li><span class="name">F<sub>kipp</sub> (S = 1)</span><span class="wert">{zahl(s.FKipp, 0)} N</span></li>
    <li><span class="name">Schwerpunkthöhe</span><span class="wert">{zahl(ys)} m</span></li>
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
