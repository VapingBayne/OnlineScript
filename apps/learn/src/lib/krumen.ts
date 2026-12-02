import type { Krume } from '@/components/layout/typen';
import type { FachEintrag, KapitelInfo, UnterkapitelInfo } from './inhalte';
import { kapitelPfad, pfad, unterkapitelPfad } from '@core/lib/urls';

/** Brotkrümel Start › Fach › Kapitel › Unterkapitel › (Zusatz) */
export function krumen(
  fach: FachEintrag,
  kapitel?: KapitelInfo,
  unterkapitel?: UnterkapitelInfo,
  zusatz?: string,
): Krume[] {
  const liste: Krume[] = [
    { label: 'Start', href: pfad() },
    { label: fach.data.kurztitel ?? fach.data.titel, href: pfad(fach.id) },
  ];
  if (kapitel) {
    liste.push({ label: `${kapitel.eintrag.data.nummer} ${kapitel.eintrag.data.titel}`, href: kapitelPfad(kapitel.fach, kapitel.slug) });
  }
  if (unterkapitel) {
    liste.push({ label: `${unterkapitel.nummer} ${unterkapitel.eintrag.data.titel}`, href: unterkapitelPfad(unterkapitel) });
  }
  if (zusatz) liste.push({ label: zusatz });
  return liste;
}
