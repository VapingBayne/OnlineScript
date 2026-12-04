<script lang="ts">
  /**
   * Eigenschaften des ausgewählten Elements – Formular aus den Feldern der Symbol-Registry,
   * dazu Lage (Drehung bzw. Länge und Winkel).
   */
  import { symbolDef } from '@core/sketch/registry';
  import { abstand, mitte, rundP, winkelMathe, sub, type P } from '@core/sketch/geometry';
  import { normWinkel } from '@core/sketch/edit';
  import type { Feld, SkizzenElement, Wert } from '@core/sketch/types';

  interface Props {
    el: SkizzenElement;
    /**
     * ändert das Element im Zustand des Editors (mit Rückgängig); der Schlüssel bündelt
     * Tippen im selben Feld zu einem Schritt
     */
    aendern: (schluessel: string, fn: (el: SkizzenElement) => void) => void;
  }
  let { el, aendern }: Props = $props();

  const def = $derived(symbolDef(el.typ));
  const wert = (f: Feld): Wert => el.props[f.name] ?? f.standard;

  function setzen(f: Feld, v: Wert) {
    aendern(f.name, (e) => (e.props[f.name] = v));
  }
  function zahlSetzen(f: Feld & { art: 'zahl' }, roh: string) {
    const v = Number(roh.replace(',', '.'));
    if (Number.isFinite(v)) setzen(f, Math.min(f.max, Math.max(f.min, v)));
  }

  const laenge = $derived(el.punkte.length === 2 ? Math.round(abstand(el.punkte[0]!, el.punkte[1]!)) : 0);
  const winkel = $derived(el.punkte.length === 2 ? Math.round(normWinkel(winkelMathe(sub(el.punkte[1]!, el.punkte[0]!)))) : 0);

  /** Länge/Winkel ändern: der Anfangspunkt bleibt liegen */
  function geometrieSetzen(neueLaenge: number, neuerWinkel: number) {
    if (!Number.isFinite(neueLaenge) || !Number.isFinite(neuerWinkel) || neueLaenge <= 0) return;
    const w = (neuerWinkel * Math.PI) / 180;
    aendern('geometrie', (e) => {
      const a = e.punkte[0]!;
      e.punkte[1] = rundP([a[0] + neueLaenge * Math.cos(w), a[1] - neueLaenge * Math.sin(w)]);
    });
  }

  function drehungSetzen(roh: string) {
    const v = Number(roh.replace(',', '.'));
    if (!Number.isFinite(v)) return;
    aendern('drehung', (e) => (e.drehung = normWinkel(v)));
  }

  const minPunkte = $derived(def?.minPunkte ?? 3);
  /** offener Linienzug: neuer Punkt hinter dem letzten; geschlossenes Vieleck: auf der letzten Kante */
  const offen = $derived(!!def?.trefferPunkte && def.punkte === 'n');

  function punktHinzufuegen() {
    aendern('punkte', (e) => {
      const letzter = e.punkte.at(-1)!;
      e.punkte.push(offen ? ([letzter[0] + 40, letzter[1]] as P) : (rundP(mitte(letzter, e.punkte[0]!)) as P));
    });
  }
  function punktEntfernen() {
    if (el.punkte.length <= minPunkte) return;
    aendern('punkte', (e) => {
      e.punkte.pop();
    });
  }
</script>

{#if def}
  <div class="eigenschaften">
    <h2>{def.label}</h2>
    {#each def.felder as f (f.name)}
      {#if f.art === 'zahl'}
        <label>
          {f.label}
          <span class="zahl">
            <input
              type="range"
              min={f.min}
              max={f.max}
              step={f.schritt ?? 1}
              value={wert(f)}
              oninput={(e) => zahlSetzen(f, e.currentTarget.value)}
              aria-label={`${f.label} (Schieberegler)`}
            />
            <input type="number" min={f.min} max={f.max} step={f.schritt ?? 1} value={wert(f)} onchange={(e) => zahlSetzen(f, e.currentTarget.value)} />
            {#if f.einheit}<span class="einheit">{f.einheit}</span>{/if}
          </span>
        </label>
      {:else if f.art === 'auswahl'}
        <label>
          {f.label}
          <select value={wert(f)} onchange={(e) => setzen(f, e.currentTarget.value)}>
            {#each f.optionen as [w, l] (w)}
              <option value={w}>{l}</option>
            {/each}
          </select>
        </label>
      {:else if f.art === 'text'}
        <label>
          {f.label}
          <input type="text" value={wert(f)} maxlength="200" oninput={(e) => setzen(f, e.currentTarget.value)} />
          {#if f.hilfe}<span class="hinweis">{f.hilfe}</span>{/if}
        </label>
      {:else}
        <label class="checkbox">
          <input type="checkbox" checked={wert(f) === true} onchange={(e) => setzen(f, e.currentTarget.checked)} />
          {f.label}
        </label>
      {/if}
    {/each}

    {#if def.punkte === 1}
      <label>
        Drehung
        <span class="zahl">
          <input type="number" step="15" value={el.drehung} onchange={(e) => drehungSetzen(e.currentTarget.value)} />
          <span class="einheit">°</span>
        </span>
      </label>
    {:else if def.punkte === 2}
      <div class="zwei">
        <label>
          Länge
          <span class="zahl">
            <input type="number" min="1" step="10" value={laenge} onchange={(e) => geometrieSetzen(Number(e.currentTarget.value), winkel)} />
            <span class="einheit">px</span>
          </span>
        </label>
        <label>
          Winkel
          <span class="zahl">
            <input type="number" step="15" value={winkel} onchange={(e) => geometrieSetzen(laenge, Number(e.currentTarget.value))} />
            <span class="einheit">°</span>
          </span>
        </label>
      </div>
      <p class="hinweis">Winkel gegen den Uhrzeigersinn, 0° = waagrecht nach rechts.</p>
    {:else if def.punkte === 'n'}
      <div class="knopfleiste">
        <button type="button" onclick={punktHinzufuegen}>+ Punkt</button>
        <button type="button" onclick={punktEntfernen} disabled={el.punkte.length <= minPunkte}>− Punkt</button>
      </div>
    {/if}
  </div>
{/if}

<style>
  .eigenschaften {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.6rem;
  }
  .eigenschaften :global(input),
  .eigenschaften :global(select) {
    min-width: 0;
  }
  h2 {
    margin: 0;
    font-size: 1.05rem;
  }
  label {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.2rem;
    font-weight: 600;
    font-size: 0.9rem;
  }
  .zahl {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
  .zahl input[type='range'] {
    flex: 1;
    min-width: 0;
  }
  .zahl input[type='number'] {
    width: 4.8rem;
    flex: none;
  }
  .einheit {
    font-weight: 400;
    color: var(--text-leise);
  }
  .zwei {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
  }
  .checkbox {
    display: flex;
    gap: 0.4rem;
    font-weight: 400;
  }
</style>
