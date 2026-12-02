<!--
  Reibungsbehafteter Keil: Last anheben oder halten/lösen, Selbsthemmung.
  Keil und Last als zentrale Kräftesysteme, gleiches µ₀ an allen Keilflächen,
  Wand reibungsfrei. Nach einer Vorlage von B. Brown.
-->
<script lang="ts">
  import Regler from '../Regler.svelte';
  import Pfeil from '../Pfeil.svelte';
  import { keil, keilZustand, bogen, type KeilKraefte } from '@core/lib/mechanics/reibung';
  import { formatZahl } from '@core/lib/format';
  import { punkte } from '@core/lib/svg';
  import { texBlock, wertTex } from '@core/lib/tex';

  interface Props {
    gewicht?: number;
    alpha?: number;
    mu0?: number;
    kraft?: number;
  }

  let { gewicht = 1000, alpha = 20, mu0 = 0.3, kraft = 1100 }: Props = $props();
  const uid = $props.id();

  // svelte-ignore state_referenced_locally
  let FG = $state(gewicht);
  // svelte-ignore state_referenced_locally
  let a = $state(alpha);
  // svelte-ignore state_referenced_locally
  let mu = $state(mu0);
  // svelte-ignore state_referenced_locally
  let F = $state(kraft);
  let modus = $state<'heben' | 'loesen'>('heben');

  const k = $derived(keil(FG, a, mu));
  const zustand = $derived(keilZustand(k, F));
  const kr = $derived(modus === 'heben' ? k.heben : k.loesen);
  const N = (x: number) => (Number.isFinite(x) ? `${formatZahl(x, 0)} N` : '∞');

  // ---------------------------------------------------------------- Anordnung (animiert)
  const GY = 255;
  const WAND = 430;
  const LK = 280;
  let pos = $state(0.3);

  const tn = $derived(Math.tan(bogen(a)));
  const hL = $derived(8 + LK * tn);
  const x0 = $derived(WAND + 30 - LK + pos * 50);
  const surf = (x: number) => GY - hL + (x - x0) * tn;
  const XL = WAND - 150;
  const yl = $derived(surf(XL));
  const yr = $derived(surf(WAND));
  const oben = $derived(yl - 100);
  const S = $derived({ x: XL + 75, y: (oben + (yl + yr) / 2) / 2 + 8 });
  const ps = $derived(70 / Math.max(FG, F, 1));
  const fy = $derived(GY - hL / 2);
  const fl = $derived(Math.min(F * ps * 1.6, x0 - 15));

  $effect(() => {
    if (zustand === 'ruhe') return;
    if (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let id = 0;
    let zuletzt = performance.now();
    const richtung = zustand === 'heben' ? 1 : -1;
    const schleife = (t: number) => {
      const dt = Math.min(40, t - zuletzt) / 16;
      zuletzt = t;
      let p = pos + richtung * 0.006 * dt;
      if (p > 1) p = 0;
      if (p < 0) p = 1;
      pos = p;
      id = requestAnimationFrame(schleife);
    };
    id = requestAnimationFrame(schleife);
    return () => cancelAnimationFrame(id);
  });

  // ---------------------------------------------------------------- Freigemachte Körper
  type Kraft = { haupt: string; index: string; v: [number, number]; farbe: string };

  function kraefte(kk: KeilKraefte, s: 1 | -1): { masse: Kraft[]; keilK: Kraft[] } {
    const ar = bogen(a);
    const sa = Math.sin(ar);
    const ca = Math.cos(ar);
    return {
      masse: [
        { haupt: 'F', index: 'G', v: [0, FG], farbe: 'var(--sim-fg)' },
        { haupt: 'F', index: 'N2', v: [kk.N2 * sa, -kk.N2 * ca], farbe: 'var(--sim-fn)' },
        { haupt: 'F', index: 'R2', v: [s * kk.R2 * ca, s * kk.R2 * sa], farbe: 'var(--sim-fr)' },
        { haupt: 'F', index: 'N3', v: [-kk.N3, 0], farbe: 'var(--sim-fn)' },
      ],
      keilK: [
        { haupt: 'F', index: '', v: [kk.F, 0], farbe: 'var(--sim-f)' },
        { haupt: 'F', index: 'N2', v: [-kk.N2 * sa, kk.N2 * ca], farbe: 'var(--sim-fn)' },
        { haupt: 'F', index: 'R2', v: [-s * kk.R2 * ca, -s * kk.R2 * sa], farbe: 'var(--sim-fr)' },
        { haupt: 'F', index: 'N1', v: [0, -kk.N1], farbe: 'var(--sim-fn)' },
        { haupt: 'F', index: 'R1', v: [-s * kk.R1, 0], farbe: 'var(--sim-fr)' },
      ],
    };
  }

  const fk = $derived(kraefte(kr, modus === 'heben' ? 1 : -1));
  const fkbMass = $derived(
    Math.min(95 / Math.max(...[...fk.masse, ...fk.keilK].map((f) => Math.hypot(...f.v)), 1), 1),
  );

  /** Krafteck: Kräfte aneinanderreihen und in ein Feld einpassen. */
  function krafteck(liste: Kraft[], feldX: number, feldB: number, feldH: number) {
    const pkt: [number, number][] = [[0, 0]];
    for (const f of liste) {
      const [px, py] = pkt.at(-1)!;
      pkt.push([px + f.v[0], py + f.v[1]]);
    }
    const xs = pkt.map((p) => p[0]);
    const ys = pkt.map((p) => p[1]);
    const breite = Math.max(...xs) - Math.min(...xs);
    const hoehe = Math.max(...ys) - Math.min(...ys);
    const m = Math.min((feldB - 80) / Math.max(breite, 1), (feldH - 70) / Math.max(hoehe, 1), 0.5);
    const ox = feldX + feldB / 2 - ((Math.max(...xs) + Math.min(...xs)) / 2) * m;
    const oy = feldH / 2 + 12 - ((Math.max(...ys) + Math.min(...ys)) / 2) * m;
    return liste.map((f, i) => ({
      ...f,
      x1: ox + pkt[i]![0] * m,
      y1: oy + pkt[i]![1] * m,
      x2: ox + pkt[i + 1]![0] * m,
      y2: oy + pkt[i + 1]![1] * m,
    }));
  }

  const eckMasse = $derived(krafteck(fk.masse, 0, 240, 260));
  const eckKeil = $derived(krafteck(fk.keilK, 240, 240, 260));

  const status = $derived(
    zustand === 'heben'
      ? { klasse: 'ok', text: 'F > F_heben: Die Last wird angehoben.' }
      : zustand === 'sinken'
        ? { klasse: 'bad', text: 'F < F_lösen: Der Keil rutscht heraus, die Last sinkt.' }
        : { klasse: 'warn', text: 'Ruhe: Die Last wird gehalten.' },
  );

  const formeln = $derived(
    texBlock(String.raw`\begin{aligned}
      \tan\rho &= \mu_0 = ${wertTex(mu)} &&\Rightarrow\; \rho = ${wertTex(k.rho, '°', 2)}\\
      F_\text{heben} &= F_G \left[\tan(\alpha + \rho) + \tan\rho\right] = ${wertTex(FG, 'N', 0)} \cdot \left[\tan ${wertTex(a + k.rho, '°', 1)} + ${wertTex(mu)}\right] &&= ${wertTex(k.Fheben, 'N', 0)}\\
      F_\text{lösen} &= F_G \left[\tan(\alpha - \rho) - \tan\rho\right] = ${wertTex(FG, 'N', 0)} \cdot \left[\tan ${wertTex(a - k.rho, '°', 1)} - ${wertTex(mu)}\right] &&= ${wertTex(k.Floesen, 'N', 0)}\\
      \text{Selbsthemmung: } \alpha &\le 2\rho \;\Leftrightarrow\; ${wertTex(a, '°', 1)} ${k.selbsthemmend ? '\\le' : '>'} ${wertTex(2 * k.rho, '°', 1)}
    \end{aligned}`),
  );
</script>

{#snippet beschriftung(f: Kraft, x: number, y: number, anker: 'start' | 'middle' | 'end')}
  <text {x} {y} text-anchor={anker} style:fill={f.farbe} font-weight="700" font-size="13">
    {f.haupt}{#if f.index}<tspan font-size="10" dy="3">{f.index}</tspan>{/if}
  </text>
{/snippet}

<figure class="simulation" aria-labelledby="{uid}-titel">
  <figcaption id="{uid}-titel"><strong>Simulation:</strong> Der reibungsbehaftete Keil</figcaption>

  <div class="sim-ansicht">
    <p>Keil unter der Last (Wand reibungsfrei)</p>
    <svg
      class="sim-zeichnung"
      viewBox="0 0 480 290"
      role="img"
      aria-label="Last F_G = {N(FG)} auf einem Keil mit α = {formatZahl(a, 1)}°, Schiebekraft F = {N(F)}. {status.text}"
    >
      <defs>
        <clipPath id="{uid}-vorwand"><rect x="0" y="0" width={WAND - 1} height="290" /></clipPath>
        <pattern id="{uid}-schraffur" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="10" class="schraffur" />
        </pattern>
      </defs>
      <rect x="10" y={GY} width="460" height="12" style:fill="url(#{uid}-schraffur)" />
      <rect x={WAND} y="20" width="14" height={GY - 20} style:fill="url(#{uid}-schraffur)" />
      <line class="boden" x1="10" y1={GY} x2="470" y2={GY} />
      <line class="boden" x1={WAND} y1={GY} x2={WAND} y2="20" />

      <g clip-path="url(#{uid}-vorwand)">
        <polygon points={punkte([{ x: x0, y: GY }, { x: x0 + LK, y: GY }, { x: x0 + LK, y: GY - 8 }, { x: x0, y: GY - hL }])} class="koerper" />
      </g>
      <polygon points={punkte([{ x: XL, y: oben }, { x: WAND, y: oben }, { x: WAND, y: yr }, { x: XL, y: yl }])} class="koerper" opacity="0.9" />
      <text x={XL + 75} y={oben + 22} text-anchor="middle" font-weight="700">m</text>

      <Pfeil x1={S.x} y1={S.y - FG * ps} x2={S.x} y2={S.y} farbe="var(--sim-fg)" />
      <text x={S.x + 10} y={S.y - (FG * ps) / 2} style:fill="var(--sim-fg)" font-weight="700">F<tspan font-size="10" dy="3">G</tspan></text>
      <circle cx={S.x} cy={S.y} r="4" style:fill="var(--sim-fg)" />
      {#if fl > 1}
        <Pfeil x1={x0 - fl} y1={fy} x2={x0} y2={fy} farbe="var(--sim-f)" dicke={3.5} />
        <text x={x0 - fl - 6} y={fy - 6} text-anchor="end" style:fill="var(--sim-f)" font-weight="700">F</text>
      {/if}
      <text x={x0 + LK - 70} y={GY - 12} class="leise">α</text>
      {#if zustand !== 'ruhe'}
        <Pfeil x1={XL - 22} y1={oben} x2={XL - 22} y2={oben - (zustand === 'heben' ? 30 : -30)} farbe="var(--text-leise)" dicke={2} />
        <text x={XL - 34} y={oben - 6} text-anchor="end" class="leise">v</text>
      {/if}
    </svg>
  </div>

  <div class="sim-knoepfe" role="group" aria-label="Grenzfall für die Diagramme">
    <button type="button" aria-pressed={modus === 'heben'} onclick={() => (modus = 'heben')}>Grenzfall Anheben</button>
    <button type="button" aria-pressed={modus === 'loesen'} onclick={() => (modus = 'loesen')}>Grenzfall Halten/Lösen</button>
  </div>

  <div class="sim-ansichten zwei">
    <div class="sim-ansicht">
      <p>Freigemachte Körper (zentrale Kräftesysteme)</p>
      <svg class="sim-zeichnung" viewBox="0 0 480 260" role="img" aria-label="Freigemachte Masse und freigemachter Keil mit allen Kräften.">
        {#each [{ name: 'Masse m', liste: fk.masse, ox: 125 }, { name: 'Keil', liste: fk.keilK, ox: 355 }] as koerper (koerper.name)}
          <text x={koerper.ox} y="22" text-anchor="middle" font-weight="700">{koerper.name}</text>
          {#each koerper.liste as f (f.index + f.farbe)}
            {@const x1 = koerper.ox - f.v[0] * fkbMass}
            {@const y1 = 140 - f.v[1] * fkbMass}
            <Pfeil {x1} {y1} x2={koerper.ox} y2={140} farbe={f.farbe} dicke={2.5} />
            {#if Math.hypot(...f.v) * fkbMass > 4}
              {@render beschriftung(f, x1 + (f.v[0] > 0 ? -4 : f.v[0] < 0 ? 4 : 8), y1 + (f.v[1] > 0 ? -6 : 16), f.v[0] > 0 ? 'end' : 'start')}
            {/if}
          {/each}
          <circle cx={koerper.ox} cy="140" r="4" style:fill="var(--text)" />
        {/each}
      </svg>
    </div>
    <div class="sim-ansicht">
      <p>Kraftecke (im Grenzfall geschlossen)</p>
      <svg class="sim-zeichnung" viewBox="0 0 480 260" role="img" aria-label="Geschlossene Kraftecke für Masse und Keil.">
        <text x="120" y="22" text-anchor="middle" font-weight="700">Masse m</text>
        <text x="360" y="22" text-anchor="middle" font-weight="700">Keil</text>
        {#each [...eckMasse, ...eckKeil] as f, i (i)}
          {@const lg = Math.hypot(f.x2 - f.x1, f.y2 - f.y1) || 1}
          <Pfeil x1={f.x1} y1={f.y1} x2={f.x2} y2={f.y2} farbe={f.farbe} dicke={2.5} />
          {#if lg > 6}
            {@render beschriftung(f, (f.x1 + f.x2) / 2 - ((f.y2 - f.y1) / lg) * 14, (f.y1 + f.y2) / 2 + ((f.x2 - f.x1) / lg) * 14 + 4, 'middle')}
          {/if}
        {/each}
      </svg>
    </div>
  </div>

  <div class="sim-eingaben">
    <Regler id="{uid}-g" label="Gewichtskraft <var>F</var><sub>G</sub>" einheit="N" min={100} max={2000} schritt={50} bind:wert={FG} />
    <Regler id="{uid}-a" label="Keilwinkel <var>α</var>" einheit="°" min={5} max={30} schritt={0.5} bind:wert={a} />
    <Regler id="{uid}-m" label="Reibungszahl <var>µ</var><sub>0</sub>" einheit="" min={0.05} max={0.6} schritt={0.01} bind:wert={mu} />
    <Regler id="{uid}-f" label="Schiebekraft <var>F</var>" einheit="N" min={0} max={5000} schritt={10} bind:wert={F} />
  </div>

  <p class="sim-status {status.klasse}" aria-live="polite">
    {status.text}
    <small>{k.selbsthemmend ? 'Der Keil ist selbsthemmend (α ≤ 2ρ).' : 'Der Keil ist nicht selbsthemmend (α > 2ρ).'}</small>
  </p>

  <ul class="sim-werte">
    <li><span class="name">Reibungswinkel ρ</span><span class="wert">{formatZahl(k.rho, 2)}°</span></li>
    <li><span class="name">F zum Anheben</span><span class="wert">{N(k.Fheben)}</span></li>
    <li><span class="name">F zum Halten/Lösen</span><span class="wert">{N(k.Floesen)}</span></li>
    <li><span class="name">Wirkungsgrad η</span><span class="wert">{formatZahl(k.eta, 3)}</span></li>
    <li><span class="name">F<sub>N2</sub> (Grenzfall)</span><span class="wert">{N(kr.N2)}</span></li>
    <li><span class="name">F<sub>N3</sub> (Wand)</span><span class="wert">{N(kr.N3)}</span></li>
    <li><span class="name">F<sub>R1</sub> = µ·F<sub>N1</sub></span><span class="wert">{N(kr.R1)}</span></li>
    <li><span class="name">F<sub>R2</sub> = µ·F<sub>N2</sub></span><span class="wert">{N(kr.R2)}</span></li>
  </ul>

  <div class="sim-formeln">{@html formeln}</div>
  <p class="sim-hinweis">Ein negatives F<sub>lösen</sub> bedeutet: Der Keil muss mit diesem Betrag herausgezogen werden.</p>
</figure>
