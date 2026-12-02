<!--
  Gleichgewichtslagen: stabil, labil, indifferent – Lage des Schwerpunkts S
  und Schwerpunktsweg. Körper mit Drehpunkt D und Kugel auf einer Fläche.
  Nach einer Vorlage von B. Brown.
-->
<script lang="ts">
  import Regler from '../Regler.svelte';
  import Pfeil from '../Pfeil.svelte';
  import {
    G,
    KUGEL_RADIUS,
    bahn,
    hebelarm,
    kugelMittelpunkt,
    kugelSchritt,
    pendelSchritt,
    schwerpunktAbstand,
    schwerpunktHub,
    type Lage,
  } from '@core/lib/mechanics/gleichgewichtslagen';
  import { formatZahl } from '@core/lib/format';
  import { punkte } from '@core/lib/svg';

  interface Props {
    lage?: Lage;
  }

  let { lage: startLage = 'stabil' }: Props = $props();
  const uid = $props.id();

  // svelte-ignore state_referenced_locally
  let lage = $state<Lage>(startLage);
  let e = $state(0.5);
  let m = $state(4);
  let auslenkung = $state(30);
  let laeuft = $state(false);
  let pendel = $state({ phi: 0, omega: 0 });
  let kugel = $state({ x: 0, v: 0 });

  function zuruecksetzen() {
    laeuft = false;
    pendel = { phi: (auslenkung * Math.PI) / 180, omega: 0 };
    kugel = { x: (auslenkung / 60) * 0.8, v: 0 };
  }

  // Startwerte übernehmen, wenn Lage oder Regler geändert werden
  $effect(() => {
    void lage;
    void e;
    void auslenkung;
    zuruecksetzen();
  });

  const s = $derived(schwerpunktAbstand(lage, e));
  const FG = $derived(m * G);

  $effect(() => {
    if (!laeuft) return;
    let id = 0;
    let zuletzt = performance.now();
    const schleife = (t: number) => {
      const dt = Math.min(0.033, (t - zuletzt) / 1000);
      zuletzt = t;
      pendel = pendelSchritt(pendel, s, dt);
      kugel = kugelSchritt(kugel, lage, dt);
      id = requestAnimationFrame(schleife);
    };
    id = requestAnimationFrame(schleife);
    return () => cancelAnimationFrame(id);
  });

  const phiAnzeige = $derived(((((pendel.phi + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI);
  const dh = $derived(schwerpunktHub(s, pendel.phi));
  const l = $derived(hebelarm(s, pendel.phi));
  const dhKugel = $derived(kugelMittelpunkt(lage, kugel.x).y - kugelMittelpunkt(lage, 0).y);

  // ---------------------------------------------------------------- Körper mit Drehpunkt
  const SC = 150;
  const PS = 0.8;
  const D = $derived({ x: 180, y: s > 0 ? 85 : s < 0 ? 235 : 160 });
  const Spt = $derived({ x: D.x + s * SC * Math.sin(pendel.phi), y: D.y + s * SC * Math.cos(pendel.phi) });
  const S0y = $derived(D.y + s * SC);
  const stab = $derived.by(() => {
    const ux = Math.sin(pendel.phi);
    const uy = Math.cos(pendel.phi);
    const sg = s >= 0 ? 1 : -1;
    const ueber = 0.2 * SC;
    return {
      x1: D.x - sg * ueber * ux,
      y1: D.y - sg * ueber * uy,
      x2: Spt.x + sg * ueber * ux,
      y2: Spt.y + sg * ueber * uy,
    };
  });

  // ---------------------------------------------------------------- Kugel
  const SC2 = 130;
  const GYK = 295;
  const X = (x: number) => 180 + x * SC2;
  const Y = (y: number) => GYK - y * SC2;
  const flaeche = $derived(
    Array.from({ length: 49 }, (_, i) => {
      const x = -1.2 + i * 0.05;
      return { x: X(x), y: Y(bahn(lage, x)) };
    }),
  );
  const weg = $derived(
    Array.from({ length: 49 }, (_, i) => {
      const p = kugelMittelpunkt(lage, -1.2 + i * 0.05);
      return { x: X(p.x), y: Y(p.y) };
    }),
  );
  const kugelM = $derived(kugelMittelpunkt(lage, kugel.x));
  const kugel0 = $derived(kugelMittelpunkt(lage, 0));

  // ---------------------------------------------------------------- Diagramm Δh(φ)
  const ymax = $derived(Math.max(2 * e, 0.2) * 1.1);
  const PX = (p: number) => 40 + ((p + Math.PI) / (2 * Math.PI)) * 420;
  const PY = (d: number) => 80 - (d / ymax) * 62;
  const kurve = $derived(
    Array.from({ length: 121 }, (_, i) => {
      const p = -Math.PI + (i / 120) * 2 * Math.PI;
      return { x: PX(p), y: PY(schwerpunktHub(s, p)) };
    }),
  );

  const texte: Record<Lage, { klasse: string; text: string }> = {
    stabil: {
      klasse: 'ok',
      text: 'Stabiles Gleichgewicht: S wird bei Auslenkung gehoben (Δh > 0). Ein rückstellendes Moment führt den Körper in die Ausgangslage zurück.',
    },
    labil: {
      klasse: 'bad',
      text: 'Labiles Gleichgewicht: S wird schon bei kleiner Auslenkung gesenkt (Δh < 0). Das ablenkende Moment führt den Körper immer weiter aus der Lage.',
    },
    indifferent: {
      klasse: 'warn',
      text: 'Indifferentes Gleichgewicht: S wird weder gehoben noch gesenkt (Δh = 0). Es entstehen weder rückstellende noch ablenkende Momente.',
    },
  };
  const m3 = (x: number) => `${formatZahl(x, 3)} m`;
</script>

<figure class="simulation" aria-labelledby="{uid}-titel">
  <figcaption id="{uid}-titel"><strong>Simulation:</strong> Gleichgewichtslagen</figcaption>

  <div class="sim-knoepfe" role="group" aria-label="Gleichgewichtslage">
    {#each [['stabil', 'Stabil'], ['labil', 'Labil'], ['indifferent', 'Indifferent']] as [wert, text] (wert)}
      <button type="button" aria-pressed={lage === wert} onclick={() => (lage = wert as Lage)}>{text}</button>
    {/each}
  </div>

  <div class="sim-ansichten zwei">
    <div class="sim-ansicht">
      <p>Körper mit Drehpunkt D</p>
      <svg class="sim-zeichnung" viewBox="0 0 360 320" role="img" aria-label="Körper mit Drehpunkt, Auslenkung {formatZahl((phiAnzeige * 180) / Math.PI, 0)}°, Schwerpunkthub {m3(dh)}.">
        {#if s !== 0}
          <circle cx={D.x} cy={D.y} r={Math.abs(s) * SC} fill="none" stroke-dasharray="3 4" style:stroke="var(--sim-res)" />
        {/if}
        <!-- Lagerbock -->
        {#if s > 0}
          <line class="boden" x1={D.x - 50} y1={D.y - 28} x2={D.x + 50} y2={D.y - 28} />
          <polygon points={punkte([D, { x: D.x - 14, y: D.y - 28 }, { x: D.x + 14, y: D.y - 28 }])} class="linie" />
        {:else}
          <line class="boden" x1={D.x - 50} y1={D.y + 28} x2={D.x + 50} y2={D.y + 28} />
          <polygon points={punkte([D, { x: D.x - 14, y: D.y + 28 }, { x: D.x + 14, y: D.y + 28 }])} class="linie" />
        {/if}

        {#if s === 0}
          <rect
            x={D.x - 0.25 * SC}
            y={D.y - 0.25 * SC}
            width={0.5 * SC}
            height={0.5 * SC}
            class="koerper"
            transform="rotate({(pendel.phi * 180) / Math.PI} {D.x} {D.y})"
          />
        {:else}
          <line x1={stab.x1} y1={stab.y1} x2={stab.x2} y2={stab.y2} stroke-width="22" stroke-linecap="round" style:stroke="var(--sim-koerper)" />
          <line x1={stab.x1} y1={stab.y1} x2={stab.x2} y2={stab.y2} stroke-width="2" style:stroke="var(--text-leise)" />
        {/if}

        {#if Math.abs(Spt.y - S0y) > 4}
          <line class="hilfslinie" x1={D.x} y1={S0y} x2="330" y2={S0y} />
          <line class="hilfslinie" x1={Spt.x} y1={Spt.y} x2="330" y2={Spt.y} />
          <Pfeil x1={322} y1={(S0y + Spt.y) / 2} x2={322} y2={S0y} farbe="var(--text-leise)" dicke={1} kopf={7} />
          <Pfeil x1={322} y1={(S0y + Spt.y) / 2} x2={322} y2={Spt.y} farbe="var(--text-leise)" dicke={1} kopf={7} />
          <text x="300" y={(S0y + Spt.y) / 2 + 4} text-anchor="end" class="leise">Δh</text>
        {/if}

        <Pfeil x1={Spt.x} y1={Spt.y - FG * PS} x2={Spt.x} y2={Spt.y} farbe="var(--sim-fg)" />
        <text x={Spt.x - 10} y={Spt.y - (FG * PS) / 2} text-anchor="end" style:fill="var(--sim-fg)" font-weight="700">F<tspan font-size="10" dy="3">G</tspan></text>
        <circle cx={D.x} cy={S0y} r="4" fill="none" stroke-width="1.5" style:stroke="var(--sim-res)" />
        <text x={D.x - 8} y={S0y + 16} text-anchor="end" font-size="12" style:fill="var(--sim-res)">S₀</text>
        <circle cx={Spt.x} cy={Spt.y} r="4" style:fill="var(--sim-fg)" />
        <text x={Spt.x + 9} y={Spt.y - 6} font-weight="700">{s === 0 ? 'S = D' : 'S'}</text>
        {#if s !== 0}
          <circle cx={D.x} cy={D.y} r="4" style:fill="var(--text)" />
          <text x={D.x + 9} y={D.y - 8} font-weight="700">D</text>
        {/if}
      </svg>
    </div>

    <div class="sim-ansicht">
      <p>Kugel auf einer Fläche</p>
      <svg class="sim-zeichnung" viewBox="0 0 360 320" role="img" aria-label="Kugel auf {lage === 'stabil' ? 'einer Mulde' : lage === 'labil' ? 'einer Kuppe' : 'einer Ebene'}, Schwerpunkthub {m3(dhKugel)}.">
        <polygon points={punkte([{ x: X(-1.2), y: 320 }, ...flaeche, { x: X(1.2), y: 320 }])} class="koerper" />
        <polyline points={punkte(weg)} fill="none" stroke-dasharray="3 4" style:stroke="var(--sim-res)" />
        <text x="12" y="22" font-size="12" style:fill="var(--sim-res)">Schwerpunktsweg</text>
        <circle cx={X(kugelM.x)} cy={Y(kugelM.y)} r={KUGEL_RADIUS * SC2} class="koerper" />
        {#if Math.abs(Y(kugelM.y) - Y(kugel0.y)) > 4}
          <line class="hilfslinie" x1={X(0)} y1={Y(kugel0.y)} x2="340" y2={Y(kugel0.y)} />
          <line class="hilfslinie" x1={X(kugelM.x)} y1={Y(kugelM.y)} x2="340" y2={Y(kugelM.y)} />
          <text x="336" y={(Y(kugel0.y) + Y(kugelM.y)) / 2 + 4} text-anchor="end" class="leise">Δh</text>
        {/if}
        <Pfeil x1={X(kugelM.x)} y1={Y(kugelM.y) - FG * PS} x2={X(kugelM.x)} y2={Y(kugelM.y)} farbe="var(--sim-fg)" />
        <circle cx={X(kugel0.x)} cy={Y(kugel0.y)} r="4" fill="none" stroke-width="1.5" style:stroke="var(--sim-res)" />
        <circle cx={X(kugelM.x)} cy={Y(kugelM.y)} r="4" style:fill="var(--sim-fg)" />
        <text x={X(kugelM.x) + 9} y={Y(kugelM.y) - 6} font-weight="700">S</text>
      </svg>
    </div>
  </div>

  <div class="sim-ansicht">
    <p>Schwerpunkthub Δh über der Auslenkung φ (Körper mit Drehpunkt)</p>
    <svg class="sim-zeichnung" viewBox="0 0 480 150" role="img" aria-label="Diagramm des Schwerpunkthubs über der Auslenkung.">
      <line class="hilfslinie" x1="40" y1={PY(0)} x2="465" y2={PY(0)} />
      <line class="hilfslinie" x1={PX(0)} y1="10" x2={PX(0)} y2="130" />
      {#each [-180, -90, 0, 90, 180] as w (w)}
        <text x={PX((w * Math.PI) / 180)} y="146" text-anchor="middle" font-size="12" class="leise">{w}°</text>
      {/each}
      <text x="8" y="18" font-size="12" class="leise">Δh</text>
      <polyline points={punkte(kurve)} fill="none" stroke-width="2.5" style:stroke="var(--sim-f)" />
      <circle cx={PX(phiAnzeige)} cy={PY(schwerpunktHub(s, phiAnzeige))} r="6" style:fill="var(--sim-fg)" />
    </svg>
  </div>

  <div class="sim-eingaben">
    <Regler id="{uid}-e" label="Abstand <var>e</var> = |SD|" einheit="m" min={0.2} max={0.8} schritt={0.05} bind:wert={e} />
    <Regler id="{uid}-m" label="Masse <var>m</var>" einheit="kg" min={1} max={10} schritt={0.5} bind:wert={m} />
    <Regler id="{uid}-p" label="Anfangsauslenkung" einheit="°" min={-60} max={60} schritt={1} bind:wert={auslenkung} />
  </div>
  <div class="sim-knoepfe">
    <button type="button" aria-pressed={laeuft} onclick={() => (laeuft = !laeuft)}>{laeuft ? 'Anhalten' : 'Loslassen'}</button>
    <button type="button" onclick={zuruecksetzen}>Zurücksetzen</button>
  </div>

  <p class="sim-status {texte[lage].klasse}">{texte[lage].text}</p>

  <ul class="sim-werte">
    <li><span class="name">Auslenkung φ</span><span class="wert">{formatZahl((phiAnzeige * 180) / Math.PI, 1)}°</span></li>
    <li><span class="name">Δh Körper</span><span class="wert">{m3(dh)}</span></li>
    <li><span class="name">Hebelarm l</span><span class="wert">{m3(Math.abs(l))}</span></li>
    <li>
      <span class="name">Moment um D: F<sub>G</sub>·l</span>
      <span class="wert">{formatZahl(FG * Math.abs(l), 2)} Nm</span>
      {#if s !== 0 && Math.abs(l) > 1e-3}<span class="name">{s > 0 ? 'rückstellend' : 'ablenkend'}</span>{/if}
    </li>
    <li><span class="name">Δh Kugel</span><span class="wert">{m3(dhKugel)}</span></li>
  </ul>
  <p class="sim-hinweis">Δh = s · (1 − cos φ), Hebelarm l = s · sin φ; S₀ ist die Ausgangslage des Schwerpunkts.</p>
</figure>
