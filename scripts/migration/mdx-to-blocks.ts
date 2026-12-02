/**
 * Wandelt ein Unterkapitel (MDX mit Frontmatter) in Metadaten + Inhaltsblöcke um.
 *
 * - Fließtext, Überschriften, Listen, Tabellen und Formeln → `text`-Blöcke
 *   (aufeinanderfolgende Knoten werden zu einem Block zusammengefasst)
 * - <Merksatz>, <Beispiel> → eigene Blöcke (Inhalt als Markdown)
 * - <Abbildung …/> → `abbildung` (medium = bisheriger Pfad in public/, wird beim Import ersetzt)
 * - <Simulation …/> aus der Registry → `simulation` mit den Props
 *
 * Formeln bleiben Zeichen für Zeichen erhalten (geprüft in mdx-to-blocks.test.ts).
 */
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkMdx from 'remark-mdx';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import remarkStringify from 'remark-stringify';
import { parse as parseYaml } from 'yaml';
import { SIMULATIONEN } from '../../packages/core/src/components/simulations/registry';

/** minimale mdast/MDX-Knotenstruktur, soweit hier gebraucht */
export interface MdNode {
  type: string;
  value?: string;
  name?: string | null;
  attributes?: { type: string; name?: string; value?: string | { type: string; value: string } | null }[];
  children?: MdNode[];
  position?: { start: { line: number } };
}

export type RohAbbildung = {
  id: string;
  typ: 'abbildung';
  medium?: string;
  beschreibung: string;
  breite?: number;
  pruefen: boolean;
};
export type RohText = { id: string; typ: 'text'; markdown: string };
export type RohUnterblock = RohText | RohAbbildung;

export type RohBlock =
  | RohText
  | RohAbbildung
  | { id: string; typ: 'merksatz'; titel?: string; markdown: string }
  | { id: string; typ: 'beispiel'; titel?: string; inhalt: RohUnterblock[] }
  | { id: string; typ: 'simulation'; name: string; props: Record<string, string | number> };

export interface Umwandlung {
  frontmatter: Record<string, unknown>;
  bloecke: RohBlock[];
  /** Hinweise zu Stellen, die nicht automatisch übernommen werden konnten */
  warnungen: string[];
}

const parser = unified().use(remarkParse).use(remarkMdx).use(remarkMath).use(remarkGfm);

const stringifier = unified()
  .use(remarkStringify, { bullet: '-', emphasis: '*', strong: '*', fences: true, rule: '-' })
  .use(remarkMath)
  .use(remarkGfm);

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

export function zerlegeFrontmatter(quelltext: string): { frontmatter: Record<string, unknown>; body: string } {
  const treffer = FRONTMATTER.exec(quelltext);
  if (!treffer) return { frontmatter: {}, body: quelltext };
  return { frontmatter: (parseYaml(treffer[1]!) ?? {}) as Record<string, unknown>, body: quelltext.slice(treffer[0].length) };
}

export function parseMdx(body: string): MdNode {
  return parser.parse(body) as unknown as MdNode;
}

export function zuMarkdown(knoten: MdNode[]): string {
  const root = { type: 'root', children: knoten };
  return String(stringifier.stringify(root as never)).trim();
}

function attributwert(a: NonNullable<MdNode['attributes']>[number]): string | number | boolean {
  if (a.value === null || a.value === undefined) return true; // <Abbildung pruefen />
  if (typeof a.value === 'string') return a.value;
  const ausdruck = a.value.value.trim();
  if (/^-?\d+(\.\d+)?$/.test(ausdruck)) return Number(ausdruck);
  if (ausdruck === 'true' || ausdruck === 'false') return ausdruck === 'true';
  const zeichenkette = /^(['"])(.*)\1$/.exec(ausdruck);
  if (zeichenkette) return zeichenkette[2]!;
  throw new Error(`Ausdruck {${ausdruck}} kann nicht übernommen werden.`);
}

function attribute(knoten: MdNode): Record<string, string | number | boolean> {
  const ergebnis: Record<string, string | number | boolean> = {};
  for (const a of knoten.attributes ?? []) {
    if (a.type !== 'mdxJsxAttribute' || !a.name || a.name.includes(':')) continue; // client:visible u. ä.
    ergebnis[a.name] = attributwert(a);
  }
  return ergebnis;
}

function abbildung(id: string, knoten: MdNode, warnungen: string[]): RohAbbildung {
  const attr = attribute(knoten);
  if (typeof attr.beschreibung !== 'string') {
    warnungen.push(`Zeile ${knoten.position?.start.line ?? 0}: Abbildung ohne Beschreibung.`);
  }
  return {
    id,
    typ: 'abbildung',
    ...(typeof attr.src === 'string' ? { medium: attr.src } : {}),
    beschreibung: String(attr.beschreibung ?? ''),
    ...(typeof attr.breite === 'number' ? { breite: attr.breite } : {}),
    pruefen: attr.pruefen === true,
  };
}

/**
 * Zerlegt eine Folge von Knoten in Blöcke: aufeinanderfolgender Fließtext → ein Text-Block,
 * JSX-Elemente → über `element` behandelt.
 */
function zerlege<T extends { typ: string }>(
  knotenliste: MdNode[],
  neueId: () => string,
  warnungen: string[],
  element: (knoten: MdNode) => T | undefined,
): (T | RohText)[] {
  const ergebnis: (T | RohText)[] = [];
  let sammlung: MdNode[] = [];
  const textAbschliessen = () => {
    if (sammlung.length === 0) return;
    const markdown = zuMarkdown(sammlung);
    if (markdown) ergebnis.push({ id: neueId(), typ: 'text', markdown });
    sammlung = [];
  };

  for (const knoten of knotenliste) {
    if (knoten.type === 'mdxjsEsm' || knoten.type === 'mdxFlowExpression') continue; // import, Kommentare
    if (knoten.type !== 'mdxJsxFlowElement') {
      if (knoten.type === 'paragraph' && knoten.children?.some((k) => k.type === 'mdxJsxTextElement')) {
        warnungen.push(
          `Zeile ${knoten.position?.start.line ?? 0}: JSX innerhalb eines Absatzes – als Text übernommen, bitte prüfen.`,
        );
      }
      sammlung.push(knoten);
      continue;
    }
    textAbschliessen();
    const block = element(knoten);
    if (block) ergebnis.push(block);
  }
  textAbschliessen();
  return ergebnis;
}

export function mdxZuBloecken(quelltext: string): Umwandlung {
  const { frontmatter, body } = zerlegeFrontmatter(quelltext);
  const baum = parseMdx(body);
  const warnungen: string[] = [];
  let zaehler = 0;
  const neueId = () => `b${++zaehler}`;

  const bloecke = zerlege<RohBlock>(baum.children ?? [], neueId, warnungen, (knoten) => {
    const zeile = knoten.position?.start.line ?? 0;
    const name = knoten.name ?? '';
    const attr = attribute(knoten);

    if (name === 'Merksatz') {
      return {
        id: neueId(),
        typ: 'merksatz',
        ...(typeof attr.titel === 'string' ? { titel: attr.titel } : {}),
        markdown: zuMarkdown(knoten.children ?? []),
      };
    }
    if (name === 'Beispiel') {
      const id = neueId();
      // Inhalt eines Beispiels: Text und Skizzen (Unterblöcke)
      const inhalt = zerlege<RohUnterblock>(knoten.children ?? [], neueId, warnungen, (kind) => {
        if (kind.name === 'Abbildung') return abbildung(neueId(), kind, warnungen);
        warnungen.push(`Zeile ${kind.position?.start.line ?? 0}: <${kind.name}> in einem Beispiel – nicht übernommen.`);
        return undefined;
      });
      return { id, typ: 'beispiel', ...(typeof attr.titel === 'string' ? { titel: attr.titel } : {}), inhalt };
    }
    if (name === 'Abbildung') return abbildung(neueId(), knoten, warnungen);
    if (name in SIMULATIONEN) {
      const props: Record<string, string | number> = {};
      for (const [k, v] of Object.entries(attr)) {
        if (typeof v === 'boolean') warnungen.push(`Zeile ${zeile}: ${name}.${k} ist ein Wahrheitswert – ignoriert.`);
        else props[k] = v;
      }
      return { id: neueId(), typ: 'simulation', name, props };
    }
    warnungen.push(`Zeile ${zeile}: Unbekannte Komponente <${name}> – nicht übernommen.`);
    return undefined;
  });

  return { frontmatter, bloecke, warnungen };
}

/** Markdown aller Text-Inhalte eines Blocks (auch der Unterblöcke eines Beispiels) */
export function texteVon(block: RohBlock): string[] {
  if (block.typ === 'beispiel') return block.inhalt.flatMap((u) => ('markdown' in u ? [u.markdown] : []));
  return 'markdown' in block ? [block.markdown] : [];
}

/** alle Abbildungen, auch innerhalb von Beispielen */
export function abbildungenVon(bloecke: RohBlock[]): RohAbbildung[] {
  return bloecke.flatMap((b) =>
    b.typ === 'abbildung' ? [b] : b.typ === 'beispiel' ? b.inhalt.filter((u): u is RohAbbildung => u.typ === 'abbildung') : [],
  );
}

/** Alle Formeln eines Markdown-/MDX-Textes (für die Prüfung, dass nichts verloren geht) */
export function formeln(markdown: string): string[] {
  const liste: string[] = [];
  const besuche = (k: MdNode) => {
    if ((k.type === 'math' || k.type === 'inlineMath') && typeof k.value === 'string') liste.push(k.value);
    k.children?.forEach(besuche);
  };
  besuche(parseMdx(markdown));
  return liste;
}
