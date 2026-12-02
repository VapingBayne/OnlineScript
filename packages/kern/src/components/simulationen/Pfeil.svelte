<!--
  Kraftpfeil für SVG-Simulationen. Farbe als CSS-Wert, z. B. "var(--sim-fg)".
-->
<script lang="ts">
  import { pfeilGeometrie } from '@kern/lib/svg';

  interface Props {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    farbe: string;
    dicke?: number;
    kopf?: number;
    gestrichelt?: boolean;
  }

  let { x1, y1, x2, y2, farbe, dicke = 3, kopf = 11, gestrichelt = false }: Props = $props();

  const g = $derived(pfeilGeometrie(x1, y1, x2, y2, kopf));
</script>

{#if g}
  <line
    {x1}
    {y1}
    x2={g.ende.x}
    y2={g.ende.y}
    stroke-width={dicke}
    stroke-linecap="round"
    stroke-dasharray={gestrichelt ? '6 4' : undefined}
    style:stroke={farbe}
  />
  <polygon points={g.spitze} style:fill={farbe} />
{/if}
