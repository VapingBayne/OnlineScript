/** Quiz für die Anzeige vorbereiten (Markdown/Formeln → HTML), wie auf der Lernseite */
import type { VorbereiteteFrage } from '@core/components/quiz/typen';
import type { Quiz } from '@core/schemas/inhalte';
import { markdownInlineZuHtml, markdownZuHtml } from '@core/lib/markdown';

export function quizVorbereiten(quiz: Quiz): Promise<VorbereiteteFrage[]> {
  return Promise.all(
    quiz.fragen.map(async (f) => ({
      daten: f,
      html: {
        frage: await markdownInlineZuHtml(f.frage),
        erklaerung: f.erklaerung ? await markdownZuHtml(f.erklaerung) : undefined,
        optionen: 'antworten' in f ? await Promise.all(f.antworten.map(markdownInlineZuHtml)) : undefined,
        links: f.typ === 'zuordnung' ? await Promise.all(f.paare.map((p) => markdownInlineZuHtml(p.links))) : undefined,
      },
    })),
  );
}
