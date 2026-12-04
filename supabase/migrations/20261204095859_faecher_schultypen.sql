-- =============================================================================
-- Fächer eingrenzen: Schultypen je Fach und je Lehrkraft
--
-- * faecher.schultypen  – in welchen Schultypen das Fach vorkommt (leer = in allen)
-- * faecher.aktiv       – ausgeblendete Fächer erscheinen nicht mehr in Auswahllisten;
--                         bestehende Inhalte behalten ihr Fach (Löschen geht nur, solange es unbenutzt ist)
-- * profile.schultypen  – an welchen Schultypen die Lehrkraft unterrichtet (leer = alle anzeigen)
--
-- Formulare der Autoren-App zeigen nur Fächer, deren Schultypen sich mit denen der Lehrkraft
-- überschneiden; „alle Fächer anzeigen“ hebt die Eingrenzung auf. Die Fächer verwaltet der Admin
-- in der Autoren-App (RLS „Fächer verwalten“ besteht bereits).
-- =============================================================================

alter table public.faecher
  add column schultypen text[] not null default '{}',
  add column aktiv boolean not null default true;

comment on column public.faecher.schultypen is 'Schultypen, in denen das Fach vorkommt (leer = alle)';
comment on column public.faecher.aktiv is 'false = in Auswahllisten ausgeblendet, bestehende Inhalte behalten das Fach';

create trigger faecher_schultypen before insert or update of schultypen on public.faecher
  for each row execute function public.pruefe_schultypen();

alter table public.profile
  add column schultypen text[] not null default '{}';

comment on column public.profile.schultypen is 'Schultypen, an denen die Lehrkraft unterrichtet (grenzt Auswahllisten ein; leer = alle)';

create trigger profile_schultypen before insert or update of schultypen on public.profile
  for each row execute function public.pruefe_schultypen();

-- Vorbelegung der bestehenden Fächer (vom Admin jederzeit änderbar)
update public.faecher set schultypen = '{htl,fachschule}'
 where slug in ('maschinenelemente', 'angewandte-informatik', 'technische-mechanik');
update public.faecher set schultypen = '{volksschule}'
 where slug = 'sachunterricht';
update public.faecher set schultypen = '{volksschule,mittelschule,ahs-unterstufe}'
 where slug in ('musik', 'kunst-und-gestaltung', 'technik-und-design', 'bewegung-und-sport');
-- Deutsch, Mathematik, Englisch: in allen Schultypen (leer)
