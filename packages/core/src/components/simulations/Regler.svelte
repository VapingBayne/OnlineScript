<!--
  Eingabe aus Schieberegler und Zahlenfeld mit Einheit (für alle Simulationen).
-->
<script lang="ts">
  import { formatZahl } from '@core/lib/format';

  interface Props {
    id: string;
    /** Beschriftung, darf HTML enthalten (z. B. <var>F</var>) */
    label: string;
    einheit: string;
    min: number;
    max: number;
    schritt: number;
    wert: number;
  }

  let { id, label, einheit, min, max, schritt, wert = $bindable() }: Props = $props();

  const stellen = $derived(Math.max(0, -Math.floor(Math.log10(schritt))));

  function begrenze(x: number): number {
    const gerundet = Math.round(x / schritt) * schritt;
    return Math.min(max, Math.max(min, Number(gerundet.toFixed(stellen))));
  }

  function zahlEingabe(e: Event & { currentTarget: HTMLInputElement }) {
    const x = e.currentTarget.valueAsNumber;
    if (Number.isFinite(x)) wert = Math.min(max, Math.max(min, x));
  }

  function zahlFertig(e: Event & { currentTarget: HTMLInputElement }) {
    wert = begrenze(wert);
    e.currentTarget.value = String(wert);
  }
</script>

<div class="regler">
  <label for="{id}-zahl">{@html label}</label>
  <input
    class="schieber"
    type="range"
    {min}
    {max}
    step={schritt}
    value={wert}
    oninput={(e) => (wert = e.currentTarget.valueAsNumber)}
    aria-label="{label.replace(/<[^>]+>/g, '')} (Schieberegler)"
    aria-valuetext="{formatZahl(wert, stellen)} {einheit}"
  />
  <span class="zahl">
    <input
      id="{id}-zahl"
      type="number"
      {min}
      {max}
      step={schritt}
      value={wert}
      oninput={zahlEingabe}
      onchange={zahlFertig}
    />
    <span class="einheit">{einheit}</span>
  </span>
</div>

<style>
  .regler {
    display: grid;
    grid-template-columns: 7.5rem 1fr auto;
    align-items: center;
    gap: 0.25rem 0.75rem;
  }

  @media (max-width: 30rem) {
    .regler {
      grid-template-columns: 1fr auto;
    }

    .schieber {
      grid-column: 1 / -1;
      grid-row: 2;
    }
  }

  label {
    font-weight: 600;
  }

  .schieber {
    width: 100%;
    min-height: 2.75rem;
    accent-color: var(--fach-farbe);
    touch-action: pan-y;
  }

  .zahl {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }

  input[type='number'] {
    font: inherit;
    width: 5.5rem;
    min-height: 2.5rem;
    padding: 0.25rem 0.4rem;
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    background: var(--hintergrund);
    color: var(--text);
    text-align: right;
  }

  .einheit {
    min-width: 1.8rem;
  }
</style>
