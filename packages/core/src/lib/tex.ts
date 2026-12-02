/**
 * KaTeX-Hilfen für Simulationen (Formeln mit eingesetzten Werten).
 */
import katex from 'katex';
import { zahlLatex } from './format';

/** Formel als abgesetzter Block (HTML). */
export function texBlock(formel: string): string {
  return katex.renderToString(formel, { displayMode: true, throwOnError: false });
}

/** Zahl mit Einheit für KaTeX, z. B. `wertTex(4.8, 'kN')` → `4{,}8\,\text{kN}`. */
export function wertTex(wert: number, einheit = '', stellen = 2): string {
  if (!Number.isFinite(wert)) return '\\infty';
  return einheit ? `${zahlLatex(wert, stellen)}\\,\\text{${einheit}}` : zahlLatex(wert, stellen);
}
