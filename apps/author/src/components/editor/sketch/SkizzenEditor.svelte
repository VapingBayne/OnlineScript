<script lang="ts">
  /**
   * Zeichen-Editor für Schemaskizzen (kein CAD). Die Skizze ist semantisch (Elemente aus der
   * Symbol-Registry); gezeichnet wird mit derselben Funktion wie beim Speichern als SVG.
   *
   * Bedienung: Symbol links wählen und auf die Fläche tippen; Elemente ziehen, Griffpunkte
   * ziehen, Rahmen aufziehen. Einrasten an Punkten, Kanten und Raster; Umschalttaste = frei.
   */
  import { onMount } from 'svelte';
  import { BEREICHE, symbolDef } from '@core/sketch/registry';
  import { elementAnker, elementGrenzen, elementSvg, kontext } from '@core/sketch/render';
  import { DEFS, SCHRIFT, SCHRIFTGROESSE, pts } from '@core/sketch/svg-parts';
  import {
    drehenElemente,
    duplizieren,
    imRahmen,
    neuesElement,
    spiegelnElemente,
    verschiebePunkte,
    zieleSammeln,
  } from '@core/sketch/edit';
  import { abstand, add, einrasten, rasten, sub, winkelRasten, type Box, type P, type Ziele } from '@core/sketch/geometry';
  import type { Bereich, Skizze, SkizzenElement } from '@core/sketch/types';
  import SkizzenPalette from './SkizzenPalette.svelte';
  import SkizzenEigenschaften from './SkizzenEigenschaften.svelte';

  interface Props {
    id: string;
    titel: string;
    alt: string;
    daten: Skizze;
    mediumId: string | null;
  }
  let { id, titel: titelStart, alt: altStart, daten, mediumId: mediumStart }: Props = $props();

  // Startwerte einmalig übernehmen (danach gehört der Zustand dem Editor)
  let skizze = $state<Skizze>(structuredClone($state.snapshot(daten) as Skizze));
  let titel = $state(titelStart);
  let alt = $state(altStart);
  let mediumId = $state<string | null>(mediumStart);

  let auswahl = $state<string[]>([]);
  /** angezeigte Symbole: Fachgebiet der Skizze oder alle */
  let ansicht = $state<Bereich | 'alle'>(skizze.bereich);
  function ansichtWaehlen(wert: Bereich | 'alle') {
    ansicht = wert;
    if (wert !== 'alle' && wert !== skizze.bereich) {
      skizze.bereich = wert;
      geaendert = true;
    }
  }
  let platzieren = $state<string | null>(null);
  let rasterAn = $state(true);
  let zoom = $state(1);
  let geaendert = $state(false);
  let speichert = $state(false);
  let meldung = $state<{ art: 'erfolg' | 'fehler' | 'warnung'; text: string } | null>(null);
  let rahmen = $state<Box | null>(null);
  let svg = $state<SVGSVGElement>();
  let huelle = $state<HTMLDivElement>();

  const gewaehlt = $derived(skizze.elemente.filter((e) => auswahl.includes(e.id)));
  const einzeln = $derived(gewaehlt.length === 1 ? gewaehlt[0]! : null);

  /* ---------------------------------------------------------------- Rückgängig */

  let verlauf = $state<string[]>([]);
  let zukunft = $state<string[]>([]);
  let letzterSchluessel = '';
  let letzteZeit = 0;

  const momentaufnahme = () => JSON.stringify($state.snapshot(skizze));

  /** vor jeder Änderung aufrufen; gleicher Schlüssel innerhalb kurzer Zeit = ein Schritt (Tippen) */
  function merken(schluessel = '') {
    const jetzt = Date.now();
    if (schluessel && schluessel === letzterSchluessel && jetzt - letzteZeit < 1500) {
      letzteZeit = jetzt;
      return;
    }
    letzterSchluessel = schluessel;
    letzteZeit = jetzt;
    verlauf = [...verlauf.slice(-199), momentaufnahme()];
    zukunft = [];
    geaendert = true;
  }

  function wiederherstellen(von: string[], nach: string[]): [string[], string[]] {
    if (von.length === 0) return [von, nach];
    const neu = [...nach, momentaufnahme()];
    skizze = JSON.parse(von.at(-1)!) as Skizze;
    auswahl = auswahl.filter((a) => skizze.elemente.some((e) => e.id === a));
    letzterSchluessel = '';
    geaendert = true;
    return [von.slice(0, -1), neu];
  }
  const rueckgaengig = () => ([verlauf, zukunft] = wiederherstellen(verlauf, zukunft));
  const wiederholen = () => ([zukunft, verlauf] = wiederherstellen(zukunft, verlauf));

  /* ---------------------------------------------------------------- Befehle */

  function ersetzen(neu: SkizzenElement[]) {
    const nachId = new Map(neu.map((e) => [e.id, e]));
    skizze.elemente = skizze.elemente.map((e) => nachId.get(e.id) ?? e);
  }

  function loeschen() {
    if (auswahl.length === 0) return;
    merken();
    skizze.elemente = skizze.elemente.filter((e) => !auswahl.includes(e.id));
    auswahl = [];
  }
  function drehen(grad: number) {
    if (gewaehlt.length === 0) return;
    merken();
    ersetzen(drehenElemente($state.snapshot(gewaehlt) as SkizzenElement[], grad));
  }
  function spiegeln() {
    if (gewaehlt.length === 0) return;
    merken();
    ersetzen(spiegelnElemente($state.snapshot(gewaehlt) as SkizzenElement[]));
  }
  function einfuegen(elemente: SkizzenElement[]) {
    merken();
    skizze.elemente = [...skizze.elemente, ...elemente];
    auswahl = elemente.map((e) => e.id);
  }
  const versatz = (): P => [skizze.raster * 2, skizze.raster * 2];
  function verdoppeln() {
    if (gewaehlt.length) einfuegen(duplizieren($state.snapshot(gewaehlt) as SkizzenElement[], versatz()));
  }
  let ablage: SkizzenElement[] = [];
  const kopieren = () => (ablage = $state.snapshot(gewaehlt) as SkizzenElement[]);
  function ablageEinfuegen() {
    if (ablage.length) einfuegen(duplizieren(ablage, versatz()));
  }
  function ebene(nachVorne: boolean) {
    if (auswahl.length === 0) return;
    merken();
    const sel = skizze.elemente.filter((e) => auswahl.includes(e.id));
    const rest = skizze.elemente.filter((e) => !auswahl.includes(e.id));
    skizze.elemente = nachVorne ? [...rest, ...sel] : [...sel, ...rest];
  }
  function schieben(d: P) {
    if (gewaehlt.length === 0) return;
    merken('pfeiltasten');
    for (const e of gewaehlt) e.punkte = verschiebePunkte(e.punkte, d);
  }
  function aendern(schluessel: string, fn: (el: SkizzenElement) => void) {
    if (!einzeln) return;
    merken(`${einzeln.id}:${schluessel}`);
    fn(einzeln);
  }

  /* ---------------------------------------------------------------- Zeiger */

  type Ziehen =
    | { art: 'verschieben'; start: P; ursprung: Map<string, P[]>; anker: P[]; bezug: P; ziele: Ziele; bewegt: boolean }
    | { art: 'griff'; elId: string; index: number; ursprung: P[]; ziele: Ziele; bewegt: boolean }
    | { art: 'rahmen'; start: P; zusatz: boolean };
  let ziehen: Ziehen | null = null;

  function svgPunkt(e: { clientX: number; clientY: number }): P {
    const m = svg!.getScreenCTM();
    if (!m) return [0, 0];
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [p.x, p.y];
  }
  /** Einrast-Abstand: etwa 10 Bildschirmpixel, unabhängig vom Zoom */
  const toleranz = () => 10 / (svg?.getScreenCTM()?.a || 1);
  const raster = () => skizze.raster;

  /** Einfügepunkt: an Punkten/Kanten der Skizze, sonst am Raster (Umschalt = frei) */
  function einfuegePunkt(p: P, frei = false): P {
    if (frei) return p;
    return einrasten(p, zieleSammeln(skizze.elemente, new Set()), toleranz()) ?? (rasterAn ? rasten(p, raster()) : p);
  }

  function symbolWaehlen(typ: string | null) {
    // der Klick, den der Browser direkt nach dem Ablegen per Ziehen auslöst, ist kein Wählen
    if (klickNachAblegen) return;
    platzieren = typ;
    zeichnung = null;
  }

  /* ---------------------------------------------------------------- Punkt für Punkt zeichnen */

  /** Vieleck/Linienzug im Entstehen: gesetzte Punkte und Lage des Zeigers */
  let zeichnung = $state<{ typ: string; punkte: P[]; zeiger: P | null } | null>(null);
  const punktweise = $derived(!!platzieren && !!symbolDef(platzieren)?.punktweise);

  function zeichnungsPunkt(p: P, frei: boolean): P {
    if (frei) return p;
    const z = zieleSammeln(skizze.elemente, new Set());
    const bisher = zeichnung?.punkte ?? [];
    const t = einrasten(p, { ...z, punkte: [...z.punkte, ...bisher] }, toleranz());
    if (t) return t;
    const letzter = bisher.at(-1);
    if (letzter) return winkelRasten(letzter, p, 15, rasterAn ? raster() : 1);
    return rasterAn ? rasten(p, raster()) : p;
  }

  function zeichnungAbschliessen() {
    if (!zeichnung) return;
    const def = symbolDef(zeichnung.typ);
    const punkte = $state.snapshot(zeichnung.punkte) as P[];
    zeichnung = null;
    if (!def || punkte.length < (def.minPunkte ?? 3)) return;
    const el = neuesElement(def.typ, [0, 0]);
    el.punkte = punkte.map((q) => [Math.round(q[0] * 100) / 100, Math.round(q[1] * 100) / 100] as P);
    einfuegen([el]);
    platzieren = null;
  }

  function zeichnungKlick(p: P, frei: boolean) {
    const q = zeichnungsPunkt(p, frei);
    if (!zeichnung) {
      zeichnung = { typ: platzieren!, punkte: [q], zeiger: q };
      return;
    }
    const nah = (a: P) => abstand(a, q) <= toleranz();
    const erster = zeichnung.punkte[0]!;
    const letzter = zeichnung.punkte.at(-1)!;
    // Startpunkt antippen schließt, derselbe Punkt nochmals (Doppelklick) beendet
    if ((zeichnung.punkte.length >= 2 && nah(erster)) || nah(letzter)) zeichnungAbschliessen();
    else zeichnung.punkte.push(q);
  }

  /* ---------------------------------------------------------------- Ziehen aus der Symbolleiste */

  let ablegen = $state<{ typ: string; x0: number; y0: number; aktiv: boolean; client: P; pos: P | null; vorlage: SkizzenElement } | null>(
    null,
  );
  let klickNachAblegen = false;

  function ziehStart(typ: string, e: PointerEvent) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    ablegen = { typ, x0: e.clientX, y0: e.clientY, aktiv: false, client: [e.clientX, e.clientY], pos: null, vorlage: neuesElement(typ, [0, 0]) };
  }
  function ueberFlaeche(e: PointerEvent): boolean {
    const r = huelle?.getBoundingClientRect();
    return !!r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  }
  function ablegenBewegt(e: PointerEvent) {
    if (!ablegen) return;
    if (!ablegen.aktiv && Math.hypot(e.clientX - ablegen.x0, e.clientY - ablegen.y0) < 6) return;
    ablegen.aktiv = true;
    ablegen.client = [e.clientX, e.clientY];
    ablegen.pos = ueberFlaeche(e) ? einfuegePunkt(svgPunkt(e), e.shiftKey) : null;
  }
  function ablegenHoch(e: PointerEvent) {
    if (!ablegen) return;
    const a = ablegen;
    ablegen = null;
    if (!a.aktiv) return;
    // click folgt im selben Ereignisdurchlauf auf pointerup → danach wieder freigeben
    klickNachAblegen = true;
    setTimeout(() => (klickNachAblegen = false), 0);
    if (e.type === 'pointerup' && a.pos) {
      einfuegen([neuesElement(a.typ, a.pos)]);
      platzieren = null;
      zeichnung = null;
      svg?.focus({ preventScroll: true });
    }
  }
  const geist = $derived(
    ablegen?.aktiv && ablegen.pos ? { ...ablegen.vorlage, punkte: verschiebePunkte(ablegen.vorlage.punkte, ablegen.pos) } : null,
  );

  function zeigerRunter(e: PointerEvent) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = svgPunkt(e);
    svg!.focus({ preventScroll: true });

    if (punktweise) {
      zeichnungKlick(p, e.shiftKey);
      return;
    }
    if (platzieren) {
      einfuegen([neuesElement(platzieren, einfuegePunkt(p, e.shiftKey))]);
      platzieren = null;
      return;
    }

    const ziel = e.target as Element;
    const griff = ziel.closest('[data-griff]');
    const elG = ziel.closest('[data-id]');
    if (griff) {
      const [elId, index] = griff.getAttribute('data-griff')!.split(':');
      const el = skizze.elemente.find((x) => x.id === elId);
      if (!el) return;
      ziehen = {
        art: 'griff',
        elId: elId!,
        index: Number(index),
        ursprung: $state.snapshot(el.punkte) as P[],
        ziele: zieleSammeln(skizze.elemente, new Set([elId!])),
        bewegt: false,
      };
    } else if (elG) {
      const elId = elG.getAttribute('data-id')!;
      if (e.shiftKey) {
        auswahl = auswahl.includes(elId) ? auswahl.filter((a) => a !== elId) : [...auswahl, elId];
        if (!auswahl.includes(elId)) return;
      } else if (!auswahl.includes(elId)) {
        auswahl = [elId];
      }
      const ids = new Set(auswahl);
      const bewegte = skizze.elemente.filter((x) => ids.has(x.id));
      ziehen = {
        art: 'verschieben',
        start: p,
        ursprung: new Map(bewegte.map((x) => [x.id, $state.snapshot(x.punkte) as P[]])),
        anker: bewegte.flatMap((x) => elementAnker($state.snapshot(x) as SkizzenElement)),
        bezug: (bewegte.find((x) => x.id === elId) ?? bewegte[0]!).punkte[0]!,
        ziele: zieleSammeln(skizze.elemente, ids),
        bewegt: false,
      };
    } else {
      if (!e.shiftKey) auswahl = [];
      ziehen = { art: 'rahmen', start: p, zusatz: e.shiftKey };
    }
    svg!.setPointerCapture(e.pointerId);
  }

  function zeigerBewegt(e: PointerEvent) {
    if (zeichnung) {
      zeichnung.zeiger = zeichnungsPunkt(svgPunkt(e), e.shiftKey);
      return;
    }
    if (!ziehen) return;
    const p = svgPunkt(e);
    const frei = e.shiftKey;

    if (ziehen.art === 'rahmen') {
      const [x1, y1] = ziehen.start;
      rahmen = { x1: Math.min(x1, p[0]), y1: Math.min(y1, p[1]), x2: Math.max(x1, p[0]), y2: Math.max(y1, p[1]) };
      return;
    }

    if (ziehen.art === 'verschieben') {
      let d = sub(p, ziehen.start);
      if (!ziehen.bewegt && Math.hypot(d[0], d[1]) < toleranz() * 0.3) return;
      if (!ziehen.bewegt) {
        merken();
        ziehen.bewegt = true;
      }
      if (!frei) {
        let best: P | null = null;
        let bestD = toleranz();
        for (const a of ziehen.anker) {
          const q = add(a, d);
          const t = einrasten(q, ziehen.ziele, bestD);
          if (t && abstand(q, t) <= bestD) {
            bestD = abstand(q, t);
            best = sub(t, q);
          }
        }
        if (best) d = add(d, best);
        else if (rasterAn) d = sub(rasten(add(ziehen.bezug, d), raster()), ziehen.bezug);
      }
      for (const el of skizze.elemente) {
        const u = ziehen.ursprung.get(el.id);
        if (u) el.punkte = verschiebePunkte(u, d);
      }
      return;
    }

    // Griffpunkt
    const el = skizze.elemente.find((x) => x.id === (ziehen as { elId: string }).elId);
    if (!el) return;
    if (!ziehen.bewegt) {
      merken();
      ziehen.bewegt = true;
    }
    let q: P = p;
    const t = frei ? null : einrasten(p, ziehen.ziele, toleranz());
    if (t) q = t;
    else if (!frei && el.punkte.length === 2 && symbolDef(el.typ)?.winkelRasten !== false) q = winkelRasten(ziehen.ursprung[1 - ziehen.index]!, p, 15, rasterAn ? raster() : 1);
    else if (rasterAn) q = rasten(p, raster());
    el.punkte[ziehen.index] = [Math.round(q[0] * 100) / 100, Math.round(q[1] * 100) / 100];
  }

  function zeigerHoch() {
    if (ziehen?.art === 'rahmen' && rahmen) {
      const ids = imRahmen(skizze.elemente, rahmen);
      auswahl = ziehen.zusatz ? [...new Set([...auswahl, ...ids])] : ids;
    }
    ziehen = null;
    rahmen = null;
  }

  /** unsichtbare Trefferfläche (dünne Linien sind sonst mit dem Finger kaum zu treffen) */
  function treffer(el: SkizzenElement): string {
    const def = symbolDef(el.typ);
    if (!def) return '';
    if (def.punkte === 1) {
      const b = elementGrenzen(el);
      return b ? `<rect x="${b.x1}" y="${b.y1}" width="${b.x2 - b.x1}" height="${b.y2 - b.y1}" fill="#000" fill-opacity="0"/>` : '';
    }
    const k = kontext(el, def);
    const punkte = def.trefferPunkte ? def.trefferPunkte(k) : def.punkte === 'n' ? [...el.punkte, el.punkte[0]!] : el.punkte;
    return `<polyline points="${pts(punkte)}" fill="none" stroke="#000" stroke-opacity="0" stroke-width="${16 / zoom}" stroke-linejoin="round"/>`;
  }

  /* ---------------------------------------------------------------- Tastatur */

  function taste(e: KeyboardEvent) {
    const ziel = e.target as HTMLElement;
    if (ziel.closest('input, textarea, select, [contenteditable]')) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void speichern();
      }
      return;
    }
    const strg = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    let behandelt = true;
    if (zeichnung && (k === 'enter' || k === 'backspace' || k === 'escape')) {
      if (k === 'enter') zeichnungAbschliessen();
      else if (k === 'escape') zeichnung = null;
      else if (zeichnung.punkte.length > 1) zeichnung.punkte.pop();
      else zeichnung = null;
      e.preventDefault();
      return;
    }
    if (strg && k === 'z' && !e.shiftKey) rueckgaengig();
    else if (strg && (k === 'y' || (k === 'z' && e.shiftKey))) wiederholen();
    else if (strg && k === 's') void speichern();
    else if (strg && k === 'd') verdoppeln();
    else if (strg && k === 'c') kopieren();
    else if (strg && k === 'v') ablageEinfuegen();
    else if (strg && k === 'a') auswahl = skizze.elemente.map((x) => x.id);
    else if (strg) behandelt = false;
    else if (k === 'delete' || k === 'backspace') loeschen();
    else if (k === 'escape') {
      platzieren = null;
      zeichnung = null;
      auswahl = [];
    } else if (k === 'r') drehen(e.shiftKey ? -15 : 15);
    else if (k === 'm') spiegeln();
    else if (k.startsWith('arrow')) {
      const s = e.shiftKey ? 1 : skizze.raster;
      schieben(k === 'arrowleft' ? [-s, 0] : k === 'arrowright' ? [s, 0] : k === 'arrowup' ? [0, -s] : [0, s]);
    } else behandelt = false;
    if (behandelt) e.preventDefault();
  }

  /* ---------------------------------------------------------------- Zoom, Speichern */

  function einpassen() {
    if (!huelle) return;
    zoom = Math.max(0.25, Math.min(2, Math.floor(((huelle.clientWidth - 8) / skizze.breite) * 20) / 20));
  }
  const zoomen = (f: number) => (zoom = Math.max(0.25, Math.min(4, Math.round(zoom * f * 20) / 20)));

  async function speichern() {
    if (speichert) return;
    speichert = true;
    meldung = null;
    try {
      const antwort = await fetch(`/api/skizzen/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titel, alt, daten: $state.snapshot(skizze) }),
      });
      const r = await antwort.json();
      if (!antwort.ok) {
        const fehler = (r.fehler ?? []) as { pfad: (string | number)[]; meldung: string }[];
        throw new Error(fehler.map((f) => f.meldung).slice(0, 3).join(' ') || 'Speichern fehlgeschlagen.');
      }
      geaendert = false;
      mediumId = r.mediumId;
      const zeit = new Intl.DateTimeFormat('de-AT', { timeStyle: 'short' }).format(new Date());
      meldung = r.hinweis ? { art: 'warnung', text: r.hinweis } : { art: 'erfolg', text: `Gespeichert um ${zeit}.` };
    } catch (err) {
      meldung = { art: 'fehler', text: (err as Error).message };
    } finally {
      speichert = false;
    }
  }

  onMount(() => {
    einpassen();
    const warnen = (e: BeforeUnloadEvent) => {
      if (geaendert) e.preventDefault();
    };
    window.addEventListener('beforeunload', warnen);
    return () => window.removeEventListener('beforeunload', warnen);
  });

  const symbolName = $derived(platzieren ? symbolDef(platzieren)?.label : '');
</script>

<svelte:window onkeydown={taste} onpointermove={ablegenBewegt} onpointerup={ablegenHoch} onpointercancel={ablegenHoch} />

{#if ablegen?.aktiv && !ablegen.pos}
  <div class="zieh-chip" style={`left:${ablegen.client[0] + 12}px;top:${ablegen.client[1] + 12}px`} aria-hidden="true">
    {symbolDef(ablegen.typ)?.kurz ?? symbolDef(ablegen.typ)?.label}
  </div>
{/if}

<div class="skizzen-editor">
  <div class="kopf">
    <label>
      Titel
      <input type="text" bind:value={titel} maxlength="120" oninput={() => (geaendert = true)} />
    </label>
    <label class="breit">
      Beschreibung der Abbildung (Alternativtext)
      <input
        type="text"
        bind:value={alt}
        maxlength="500"
        placeholder="Was zeigt die Skizze? z. B. Einfeldträger mit Einzellast F und Auflagern A, B"
        oninput={() => (geaendert = true)}
      />
    </label>
    <div class="speichern">
      <button type="button" class="primaer" onclick={speichern} disabled={speichert}>
        {speichert ? 'Speichert …' : 'Speichern'}
      </button>
      {#if geaendert}<span class="leise">ungespeichert</span>{/if}
    </div>
  </div>
  {#if meldung}<p class={`meldung ${meldung.art}`} role="status">{meldung.text}</p>{/if}

  <div class="werkzeuge knopfleiste" role="toolbar" aria-label="Bearbeiten">
    <button type="button" onclick={rueckgaengig} disabled={verlauf.length === 0} title="Rückgängig (Strg+Z)">↶</button>
    <button type="button" onclick={wiederholen} disabled={zukunft.length === 0} title="Wiederholen (Strg+Y)">↷</button>
    <span class="trenner"></span>
    <button type="button" onclick={() => drehen(-15)} disabled={!gewaehlt.length} title="15° gegen den Uhrzeigersinn (Umschalt+R)">⟲ 15°</button>
    <button type="button" onclick={() => drehen(15)} disabled={!gewaehlt.length} title="15° im Uhrzeigersinn (R)">⟳ 15°</button>
    <button type="button" onclick={() => drehen(90)} disabled={!gewaehlt.length} title="90° im Uhrzeigersinn">⟳ 90°</button>
    <button type="button" onclick={spiegeln} disabled={!gewaehlt.length} title="Waagrecht spiegeln (M)">⇋</button>
    <button type="button" onclick={verdoppeln} disabled={!gewaehlt.length} title="Duplizieren (Strg+D)">⧉</button>
    <button type="button" onclick={() => ebene(true)} disabled={!gewaehlt.length} title="Nach vorne">▲</button>
    <button type="button" onclick={() => ebene(false)} disabled={!gewaehlt.length} title="Nach hinten">▼</button>
    <button type="button" class="gefahr" onclick={loeschen} disabled={!gewaehlt.length} title="Löschen (Entf)">🗑</button>
    <span class="trenner"></span>
    <label class="checkbox"><input type="checkbox" bind:checked={rasterAn} /> Raster</label>
    <span class="trenner"></span>
    <button type="button" onclick={() => zoomen(1 / 1.25)} title="Verkleinern">−</button>
    <span class="zoom">{Math.round(zoom * 100)} %</span>
    <button type="button" onclick={() => zoomen(1.25)} title="Vergrößern">+</button>
    <button type="button" onclick={einpassen} title="An die Breite anpassen">Einpassen</button>
  </div>

  <div class="arbeitsbereich">
    <aside class="links">
      <label class="ansicht">
        Symbole
        <select value={ansicht} onchange={(e) => ansichtWaehlen(e.currentTarget.value as Bereich | 'alle')}>
          {#each BEREICHE as b (b.id)}<option value={b.id}>{b.label}</option>{/each}
          <option value="alle">alle Symbole</option>
        </select>
      </label>
      <SkizzenPalette aktiv={platzieren} bereich={ansicht} onwahl={symbolWaehlen} onziehen={ziehStart} />
    </aside>

    <div class="mitte">
      <!-- immer vorhanden, damit sich die Zeichenfläche beim Wählen eines Symbols nicht verschiebt -->
      <p class="hinweis-platzieren" class:aktiv={!!platzieren} aria-live="polite">
        {#if punktweise}
          „{symbolName}“: Punkte antippen · Startpunkt schließt · Doppelklick oder Enter beendet · Rücktaste = letzter
          Punkt weg · Esc bricht ab
        {:else if platzieren}
          „{symbolName}“: auf die Zeichenfläche tippen, um es einzufügen (Esc bricht ab).
        {:else}
          Symbol auf die Fläche ziehen oder wählen und antippen · Elemente ziehen · Rahmen aufziehen für Mehrfachauswahl
        {/if}
      </p>
      <div class="huelle" bind:this={huelle}>
        <svg
          bind:this={svg}
          class:platzieren={!!platzieren}
          viewBox={`0 0 ${skizze.breite} ${skizze.hoehe}`}
          width={skizze.breite * zoom}
          height={skizze.hoehe * zoom}
          font-family={SCHRIFT}
          font-size={SCHRIFTGROESSE}
          role="application"
          aria-label="Zeichenfläche – Elemente mit Pfeiltasten verschieben, Entf löscht, R dreht"
          tabindex="0"
          onpointerdown={zeigerRunter}
          onpointermove={zeigerBewegt}
          onpointerup={zeigerHoch}
          onpointercancel={zeigerHoch}
        >
          {@html DEFS}
          <defs>
            <pattern id="sk-raster" width={skizze.raster} height={skizze.raster} patternUnits="userSpaceOnUse">
              <path d={`M ${skizze.raster} 0 L 0 0 0 ${skizze.raster}`} fill="none" stroke="#e6ebf0" stroke-width="0.6" />
            </pattern>
            <pattern id="sk-raster5" width={skizze.raster * 5} height={skizze.raster * 5} patternUnits="userSpaceOnUse">
              <rect width={skizze.raster * 5} height={skizze.raster * 5} fill="url(#sk-raster)" />
              <path d={`M ${skizze.raster * 5} 0 L 0 0 0 ${skizze.raster * 5}`} fill="none" stroke="#d3dbe3" stroke-width="0.8" />
            </pattern>
          </defs>
          <rect width={skizze.breite} height={skizze.hoehe} fill="#fff" />
          {#if rasterAn}<rect width={skizze.breite} height={skizze.hoehe} fill="url(#sk-raster5)" />{/if}

          {#each skizze.elemente as el (el.id)}
            <g data-id={el.id} class="element">{@html elementSvg(el)}{@html treffer(el)}</g>
          {/each}

          {#each gewaehlt as el (el.id)}
            {@const b = elementGrenzen(el)}
            {#if b}
              <rect class="auswahl" x={b.x1 - 3} y={b.y1 - 3} width={b.x2 - b.x1 + 6} height={b.y2 - b.y1 + 6} stroke-width={1.2 / zoom} />
            {/if}
            {#if symbolDef(el.typ)?.punkte !== 1}
              {#each el.punkte as p, i (i)}
                <circle class="griff" data-griff={`${el.id}:${i}`} cx={p[0]} cy={p[1]} r={7 / zoom} stroke-width={1.5 / zoom} />
              {/each}
            {/if}
          {/each}

          {#if geist}
            <g class="geist">{@html elementSvg(geist)}</g>
          {/if}

          {#if zeichnung}
            {@const linie = zeichnung.zeiger ? [...zeichnung.punkte, zeichnung.zeiger] : zeichnung.punkte}
            {@const schliessbar = zeichnung.punkte.length >= 2}
            <polyline class="gummiband" points={pts(linie)} stroke-width={1.5 / zoom} />
            {#each zeichnung.punkte as p, i (i)}
              <circle
                class="zeichenpunkt"
                class:start={i === 0 && schliessbar}
                cx={p[0]}
                cy={p[1]}
                r={(i === 0 && schliessbar ? 7 : 4) / zoom}
                stroke-width={1.5 / zoom}
              />
            {/each}
          {/if}

          {#if rahmen}
            <rect class="rahmen" x={rahmen.x1} y={rahmen.y1} width={rahmen.x2 - rahmen.x1} height={rahmen.y2 - rahmen.y1} stroke-width={1 / zoom} />
          {/if}
        </svg>
      </div>
    </div>

    <aside class="rechts">
      {#if einzeln}
        {#key einzeln.id}
          <SkizzenEigenschaften el={einzeln} {aendern} />
        {/key}
      {:else if gewaehlt.length > 1}
        <h2>{gewaehlt.length} Elemente ausgewählt</h2>
        <p class="hinweis">Gemeinsam verschieben, drehen, spiegeln, duplizieren oder löschen.</p>
      {:else}
        <h2>Zeichenfläche</h2>
        <div class="flaeche-felder">
          <label>Breite <input type="number" min="200" max="4000" step="50" bind:value={skizze.breite} onchange={() => (geaendert = true)} /></label>
          <label>Höhe <input type="number" min="150" max="4000" step="50" bind:value={skizze.hoehe} onchange={() => (geaendert = true)} /></label>
          <label>
            Raster
            <select bind:value={skizze.raster} onchange={() => (geaendert = true)}>
              {#each [5, 10, 20, 25] as r (r)}<option value={r}>{r} px</option>{/each}
            </select>
          </label>
        </div>
        <p class="hinweis">Das gespeicherte Bild wird automatisch auf den Inhalt zugeschnitten.</p>
        {#if mediumId}
          <p class="hinweis">
            <a href={`/medien/${mediumId}`} target="_blank" rel="noopener">Gespeichertes Bild ansehen</a> – in Bausteinen und
            Aufgaben über „Bild wählen“ einbinden.
          </p>
        {/if}
      {/if}

      <details class="kuerzel">
        <summary>Bedienung</summary>
        <ul>
          <li>Symbol aus der Leiste auf die Fläche ziehen – oder wählen und auf die Fläche tippen</li>
          <li>Vieleck und Linienzug: Punkte nacheinander antippen, Startpunkt schließt, Doppelklick/Enter beendet</li>
          <li>Ziehen verschiebt, Griffpunkte ändern Länge und Richtung</li>
          <li>Rahmen aufziehen oder Umschalt+Klick wählt mehrere</li>
          <li>Einrasten an Punkten, Kanten, 15°-Winkeln und am Raster – mit gedrückter Umschalttaste frei</li>
          <li><kbd>R</kbd> / <kbd>Umschalt+R</kbd> drehen, <kbd>M</kbd> spiegeln</li>
          <li><kbd>Pfeiltasten</kbd> verschieben (mit Umschalt pixelweise)</li>
          <li><kbd>Strg+Z</kbd>/<kbd>Strg+Y</kbd>, <kbd>Strg+C</kbd>/<kbd>Strg+V</kbd>, <kbd>Strg+D</kbd>, <kbd>Entf</kbd>, <kbd>Strg+S</kbd></li>
        </ul>
      </details>
    </aside>
  </div>
</div>

<style>
  .skizzen-editor {
    display: grid;
    gap: 0.6rem;
  }
  .kopf {
    display: grid;
    grid-template-columns: minmax(10rem, 16rem) minmax(0, 1fr) auto;
    gap: 0.75rem;
    align-items: end;
  }
  .kopf label {
    display: grid;
    gap: 0.2rem;
    font-weight: 600;
    font-size: 0.9rem;
  }
  .speichern {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }
  .meldung {
    margin: 0;
  }
  .werkzeuge {
    gap: 0.3rem;
    padding: 0.35rem;
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    background: var(--flaeche);
  }
  .werkzeuge button {
    padding: 0.3rem 0.6rem;
    min-width: 2.2rem;
    justify-content: center;
  }
  .trenner {
    width: 1px;
    align-self: stretch;
    background: var(--rand);
    margin: 0 0.2rem;
  }
  .zoom {
    min-width: 3.5rem;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }
  .arbeitsbereich {
    display: grid;
    grid-template-columns: 13.5rem minmax(0, 1fr) 16rem;
    gap: 0.75rem;
    align-items: start;
  }
  .links,
  .rechts {
    max-height: 75vh;
    overflow-y: auto;
  }
  .rechts {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.75rem;
    align-content: start;
    padding: 0.75rem;
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    background: var(--flaeche);
  }
  .rechts h2 {
    margin: 0;
    font-size: 1.05rem;
  }
  .flaeche-felder {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
  }
  .flaeche-felder label {
    display: grid;
    gap: 0.2rem;
    font-size: 0.9rem;
    font-weight: 600;
  }
  .huelle {
    overflow: auto;
    max-height: 75vh;
    border: 1px solid var(--rand);
    border-radius: var(--radius);
    background: var(--flaeche-2);
  }
  svg {
    display: block;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    cursor: default;
  }
  svg:focus-visible {
    outline: 3px solid var(--akzent);
    outline-offset: -3px;
  }
  svg.platzieren {
    cursor: crosshair;
  }
  svg :global(.element) {
    cursor: move;
  }
  svg.platzieren :global(.element) {
    cursor: crosshair;
  }
  .auswahl {
    fill: none;
    stroke: #2b7de9;
    stroke-dasharray: 4 3;
    pointer-events: none;
  }
  .griff {
    fill: #fff;
    stroke: #2b7de9;
    cursor: grab;
  }
  .geist {
    opacity: 0.55;
    pointer-events: none;
  }
  .gummiband {
    fill: none;
    stroke: #2b7de9;
    stroke-dasharray: 5 3;
    pointer-events: none;
  }
  .zeichenpunkt {
    fill: #2b7de9;
    stroke: #fff;
    pointer-events: none;
  }
  .zeichenpunkt.start {
    fill: #fff;
    stroke: #2b7de9;
  }
  .zieh-chip {
    position: fixed;
    z-index: 50;
    pointer-events: none;
    padding: 0.15rem 0.5rem;
    border-radius: var(--radius);
    background: var(--akzent);
    color: #fff;
    font-size: 0.8rem;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
  }
  .rahmen {
    fill: rgba(43, 125, 233, 0.08);
    stroke: #2b7de9;
    stroke-dasharray: 3 2;
    pointer-events: none;
  }
  .ansicht {
    display: grid;
    gap: 0.2rem;
    font-size: 0.8rem;
    font-weight: 600;
    margin-bottom: 0.2rem;
  }
  .ansicht select {
    padding: 0.25rem 0.4rem;
  }
  .hinweis-platzieren {
    margin: 0 0 0.4rem;
    font-size: 0.9rem;
    line-height: 1.4;
    height: 1.4em;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    color: var(--text-leise);
  }
  .hinweis-platzieren.aktiv {
    color: var(--text);
    font-weight: 600;
  }
  .kuerzel ul {
    padding-left: 1.1rem;
    margin: 0.4rem 0 0;
    font-size: 0.85rem;
    display: grid;
    gap: 0.25rem;
  }
  kbd {
    font-size: 0.8em;
    padding: 0 0.25em;
    border: 1px solid var(--rand);
    border-radius: 3px;
    background: var(--hintergrund);
  }
  @media (max-width: 60rem) {
    .kopf {
      grid-template-columns: 1fr;
    }
    .arbeitsbereich {
      grid-template-columns: 1fr;
    }
    .links,
    .rechts {
      max-height: none;
    }
    .links :global(.raster) {
      grid-template-columns: repeat(auto-fill, minmax(4.5rem, 1fr));
    }
  }
</style>
