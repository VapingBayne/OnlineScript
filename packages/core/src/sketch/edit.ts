/**
 * Bearbeitungsschritte des Zeichen-Editors als reine Funktionen (testbar, ohne Browser).
 */
import { add, boxEcken, drehen, mitte, rundP, sub, type Box, type P, type Ziele } from './geometry';
import { standardProps, symbolDef } from './registry';
import { elementAnker, elementGrenzen, elementKanten, skizzeGrenzen } from './render';
import type { SkizzenElement } from './types';

export const neueElementId = (): string => `e${crypto.randomUUID().replace(/-/g, '').slice(0, 10)}`;

export function neuesElement(typ: string, bei: P): SkizzenElement {
  const def = symbolDef(typ);
  if (!def) throw new Error(`Unbekanntes Symbol: ${typ}`);
  return {
    id: neueElementId(),
    typ,
    punkte: def.start.map((p) => rundP(add(p, bei))),
    drehung: 0,
    spiegeln: false,
    props: standardProps(def),
  };
}

export const verschiebePunkte = (punkte: readonly P[], d: P): P[] => punkte.map((p) => rundP(add(p, d)));

/** Winkel auf (-180°, 180°] bringen */
export function normWinkel(grad: number): number {
  let w = grad % 360;
  if (w > 180) w -= 360;
  if (w <= -180) w += 360;
  return Math.round(w * 100) / 100;
}

/** Mittelpunkt der Auswahl (Mitte des umschließenden Rechtecks) */
export function auswahlMitte(elemente: readonly SkizzenElement[]): P {
  const b = skizzeGrenzen(elemente);
  return b ? mitte([b.x1, b.y1], [b.x2, b.y2]) : [0, 0];
}

/** dreht die Elemente gemeinsam um ihre Mitte */
export function drehenElemente(elemente: readonly SkizzenElement[], grad: number): SkizzenElement[] {
  const m = elemente.length === 1 && symbolDef(elemente[0]!.typ)?.punkte === 1 ? elemente[0]!.punkte[0]! : auswahlMitte(elemente);
  return elemente.map((el) => {
    const def = symbolDef(el.typ);
    const punkte = el.punkte.map((p) => rundP(drehen(p, m, grad)));
    return def?.punkte === 1 ? { ...el, punkte, drehung: normWinkel(el.drehung + grad) } : { ...el, punkte };
  });
}

/** spiegelt die Elemente waagrecht an ihrer senkrechten Mittellinie */
export function spiegelnElemente(elemente: readonly SkizzenElement[]): SkizzenElement[] {
  const [mx] = auswahlMitte(elemente);
  return elemente.map((el) => {
    const def = symbolDef(el.typ);
    const punkte = el.punkte.map(([x, y]): P => rundP([2 * mx - x, y]));
    if (def?.punkte !== 1) return { ...el, punkte };
    if (def.spiegelbar === false) return { ...el, punkte };
    return { ...el, punkte, spiegeln: !el.spiegeln, drehung: normWinkel(-el.drehung) };
  });
}

export function duplizieren(elemente: readonly SkizzenElement[], versatz: P): SkizzenElement[] {
  return elemente.map((el) => ({
    ...structuredClone(el),
    id: neueElementId(),
    punkte: verschiebePunkte(el.punkte, versatz),
  }));
}

/** Einrast-Ziele aller Elemente außer den angegebenen */
export function zieleSammeln(elemente: readonly SkizzenElement[], ausser: ReadonlySet<string>): Ziele {
  const ziele: Ziele = { punkte: [], kanten: [] };
  for (const el of elemente) {
    if (ausser.has(el.id)) continue;
    ziele.punkte.push(...elementAnker(el));
    ziele.kanten.push(...elementKanten(el));
  }
  return ziele;
}

/** Elemente, deren Rechteck vollständig im Auswahlrahmen liegt */
export function imRahmen(elemente: readonly SkizzenElement[], rahmen: Box): string[] {
  return elemente
    .filter((el) => {
      const b = elementGrenzen(el);
      return !!b && boxEcken(b).every(([x, y]) => x >= rahmen.x1 && x <= rahmen.x2 && y >= rahmen.y1 && y <= rahmen.y2);
    })
    .map((el) => el.id);
}

/** Abstand zwischen zwei Punkten als Vektor (für Verschieben mit Einrasten) */
export const versatz = (von: P, nach: P): P => sub(nach, von);
