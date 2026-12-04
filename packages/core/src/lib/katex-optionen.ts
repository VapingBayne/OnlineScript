/**
 * Gemeinsame KaTeX-Einstellungen für Markdown-Inhalte (Lernseite, Blöcke aus der Datenbank).
 */
import type { Nodes, Root } from 'mdast';

/**
 * \arraystretch vergrößert den Zeilenabstand in mehrzeiligen Umgebungen (aligned, cases, Matrizen),
 * damit Rechenwege mit Brüchen besser lesbar sind (KaTeX-Standard: 1).
 */
export function katexOptionen() {
  // Neues Objekt je Aufruf: KaTeX schreibt \gdef-Makros in das übergebene macros-Objekt.
  return { macros: { '\\arraystretch': '1.25' } };
}

/**
 * remark-Plugin: Brüche in Formeln im Fließtext ($…$) in voller Größe setzen (\displaystyle).
 * Im Textstil werden Brüche sonst sehr klein und gedrungen, Indizes wie F_{RA} sind kaum lesbar.
 */
export function remarkBruecheGross() {
  return (baum: Root) => {
    const besuche = (k: Nodes) => {
      const n = k as {
        type: string;
        value?: string;
        data?: { hChildren?: { type: string; value?: string }[] };
      };
      if (n.type === 'inlineMath' && n.value && /\\frac\b/.test(n.value) && !n.value.includes('\\displaystyle')) {
        n.value = `\\displaystyle ${n.value}`;
        // remark-math legt den Formeltext zusätzlich als hChildren ab – daraus rendert rehype-katex.
        const text = n.data?.hChildren?.[0];
        if (text?.type === 'text') text.value = n.value;
      }
      if ('children' in k) k.children.forEach(besuche);
    };
    besuche(baum);
  };
}
