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
import rehypeStringify from 'rehype-stringify';

const prozessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkRehype)
  .use(rehypeKatex)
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
