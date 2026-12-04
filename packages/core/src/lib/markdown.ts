/**
 * Wandelt Markdown mit Formeln ($…$, $$…$$) aus YAML-Inhalten (Quizzes,
 * Übungen) zur Build-Zeit in HTML um. Roh-HTML im Markdown wird nicht
 * übernommen.
 */
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkRehype from 'remark-rehype';
import rehypeKatex from 'rehype-katex';
import { katexOptionen, remarkBruecheGross } from './katex-optionen';
import rehypeStringify from 'rehype-stringify';
import remarkSmartypants from 'remark-smartypants';
import { toString } from 'mdast-util-to-string';
import type { Heading, Nodes, Root } from 'mdast';

/** vergibt eindeutige IDs für Überschriften (github-slugger, wie Astro bei MDX) */
export interface Slugger {
  slug(text: string): string;
}

export interface Ueberschrift {
  depth: number;
  slug: string;
  text: string;
}

function ueberschriftenIn(baum: Root): Heading[] {
  const liste: Heading[] = [];
  const besuche = (k: Nodes) => {
    if (k.type === 'heading') liste.push(k);
    if ('children' in k) k.children.forEach(besuche);
  };
  besuche(baum);
  return liste;
}

/** remark-Plugin: setzt an jeder Überschrift eine ID aus dem übergebenen Slugger */
function remarkUeberschriftenIds(optionen: { slugger: Slugger }) {
  return (baum: Root) => {
    for (const h of ueberschriftenIn(baum)) {
      h.data = { ...h.data, hProperties: { ...h.data?.hProperties, id: optionen.slugger.slug(toString(h)) } };
    }
  };
}

/**
 * Markdown → HTML mit Überschriften-IDs (für Inhaltsblöcke; Slugger gilt für die ganze Seite).
 * Plugin-Reihenfolge wie Astro bei MDX (gfm → smartypants → math), damit Inhalte aus der
 * Datenbank genauso aussehen wie bisher (z. B. typografische Apostrophe „Hooke’sches“).
 */
export async function markdownZuHtmlMitIds(text: string, slugger: Slugger): Promise<string> {
  const p = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkSmartypants)
    .use(remarkMath)
    .use(remarkBruecheGross)
    .use(remarkUeberschriftenIds, { slugger })
    .use(remarkRehype)
    .use(rehypeKatex, katexOptionen())
    .use(rehypeStringify);
  return String(await p.process(text));
}

/** Überschriften eines Markdown-Textes mit denselben IDs wie markdownZuHtmlMitIds */
export function ueberschriftenAusMarkdown(text: string, slugger: Slugger): Ueberschrift[] {
  const p = unified().use(remarkParse).use(remarkGfm).use(remarkSmartypants).use(remarkMath);
  const baum = p.runSync(p.parse(text)) as Root;
  return ueberschriftenIn(baum).map((h) => {
    const t = toString(h);
    return { depth: h.depth, slug: slugger.slug(t), text: t };
  });
}

const prozessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
    .use(remarkBruecheGross)
  .use(remarkRehype)
  .use(rehypeKatex, katexOptionen())
  .use(rehypeStringify);

/** Markdown-Block → HTML (mit Absätzen) */
export async function markdownZuHtml(text: string): Promise<string> {
  return String(await prozessor.process(text));
}

/** Kurzer Markdown-Text → HTML ohne umschließenden Absatz (für Fragen, Antworten). */
export async function markdownInlineZuHtml(text: string): Promise<string> {
  const html = (await markdownZuHtml(text)).trim();
  const einAbsatz = /^<p>([\s\S]*)<\/p>$/.exec(html);
  if (einAbsatz && !einAbsatz[1]!.includes('<p>')) return einAbsatz[1]!;
  return html;
}
