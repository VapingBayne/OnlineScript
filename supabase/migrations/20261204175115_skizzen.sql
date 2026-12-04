-- =============================================================================
-- Zeichen-Editor: Skizzen (semantisch als JSON) in persönlichen Ordnern.
-- Das SVG zur Skizze liegt als normales Medium in „medien“ (Einbindung als Abbildung).
-- Anforderungen: docs/zeichen-editor.md
-- =============================================================================

create table public.skizzen_ordner (
  id uuid primary key default gen_random_uuid(),
  eigentuemer_id uuid not null references public.profile (id),
  -- null = oberste Ebene; Löschen nur leerer Ordner (restrict)
  eltern_id uuid references public.skizzen_ordner (id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 80),
  erstellt_am timestamptz not null default now(),
  unique nulls not distinct (eigentuemer_id, eltern_id, name)
);
comment on table public.skizzen_ordner is 'Persönliche Ordner (verschachtelt) zum Ordnen der Skizzen.';

create table public.skizzen (
  id uuid primary key default gen_random_uuid(),
  eigentuemer_id uuid not null references public.profile (id),
  ordner_id uuid references public.skizzen_ordner (id) on delete set null,
  titel text not null check (char_length(trim(titel)) between 1 and 120),
  -- Skizze nach dem Schema in packages/core/src/sketch/schema.ts (geprüft in der Autoren-App)
  daten jsonb not null default '{"version": 1, "elemente": []}'::jsonb,
  -- Alternativtext der Abbildung (Pflicht, sobald ein SVG erzeugt wird)
  alt text not null default '',
  -- zuletzt erzeugtes SVG; nach einer Veröffentlichung wird beim nächsten Speichern ein neues Medium angelegt
  medium_id uuid references public.medien (id),
  erstellt_am timestamptz not null default now(),
  geaendert_am timestamptz not null default now(),
  -- nicht hart löschen (versehentliches Löschen rückgängig machen können)
  geloescht_am timestamptz
);
comment on table public.skizzen is 'Schemaskizzen aus dem Zeichen-Editor (JSON) mit zugehörigem SVG-Medium.';

create index skizzen_eigentuemer_idx on public.skizzen (eigentuemer_id, ordner_id);
create index skizzen_ordner_eigentuemer_idx on public.skizzen_ordner (eigentuemer_id, eltern_id);
create index skizzen_medium_idx on public.skizzen (medium_id);

create trigger skizzen_geaendert_am before update on public.skizzen
  for each row execute function public.setze_geaendert_am();

-- Ordner: Elternordner gehört demselben Benutzer, keine Zyklen beim Verschieben
create function public.skizzen_ordner_pruefen()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  aktuell uuid := new.eltern_id;
  tiefe integer := 0;
begin
  if new.eltern_id is null then
    return new;
  end if;
  if not exists (select 1 from public.skizzen_ordner where id = new.eltern_id and eigentuemer_id = new.eigentuemer_id) then
    raise exception 'Der übergeordnete Ordner gehört einem anderen Benutzer.' using errcode = '42501';
  end if;
  while aktuell is not null loop
    if aktuell = new.id then
      raise exception 'Ein Ordner kann nicht in sich selbst verschoben werden.' using errcode = '23514';
    end if;
    tiefe := tiefe + 1;
    if tiefe > 20 then
      raise exception 'Ordner sind höchstens 20 Ebenen tief.' using errcode = '23514';
    end if;
    select eltern_id into aktuell from public.skizzen_ordner where id = aktuell;
  end loop;
  return new;
end;
$$;
create trigger skizzen_ordner_pruefen before insert or update on public.skizzen_ordner
  for each row execute function public.skizzen_ordner_pruefen();

-- Skizze: Ordner und Medium müssen dem Eigentümer gehören
create function public.skizze_pruefen()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.ordner_id is not null
     and not exists (select 1 from public.skizzen_ordner where id = new.ordner_id and eigentuemer_id = new.eigentuemer_id) then
    raise exception 'Der Ordner gehört einem anderen Benutzer.' using errcode = '42501';
  end if;
  if new.medium_id is not null
     and not exists (select 1 from public.medien where id = new.medium_id and hochgeladen_von = new.eigentuemer_id) then
    raise exception 'Das Medium gehört einem anderen Benutzer.' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and new.eigentuemer_id <> old.eigentuemer_id and not public.ist_admin() then
    raise exception 'Der Eigentümer einer Skizze kann nicht geändert werden.' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger skizze_pruefen before insert or update on public.skizzen
  for each row execute function public.skizze_pruefen();

-- ----------------------------------------------------------------- Row Level Security
alter table public.skizzen_ordner enable row level security;
alter table public.skizzen enable row level security;

create policy "Skizzen-Ordner lesen" on public.skizzen_ordner for select to authenticated
  using (eigentuemer_id = (select auth.uid()) or public.ist_admin());
create policy "Skizzen-Ordner anlegen" on public.skizzen_ordner for insert to authenticated
  with check (public.ist_autor() and public.hat_bedingungen_akzeptiert() and eigentuemer_id = (select auth.uid()));
create policy "Skizzen-Ordner ändern" on public.skizzen_ordner for update to authenticated
  using (eigentuemer_id = (select auth.uid())) with check (eigentuemer_id = (select auth.uid()));
create policy "Skizzen-Ordner löschen" on public.skizzen_ordner for delete to authenticated
  using (eigentuemer_id = (select auth.uid()));

create policy "Skizzen lesen" on public.skizzen for select to authenticated
  using (eigentuemer_id = (select auth.uid()) or public.ist_admin());
create policy "Skizzen anlegen" on public.skizzen for insert to authenticated
  with check (public.ist_autor() and public.hat_bedingungen_akzeptiert() and eigentuemer_id = (select auth.uid()));
create policy "Skizzen ändern" on public.skizzen for update to authenticated
  using (eigentuemer_id = (select auth.uid())) with check (eigentuemer_id = (select auth.uid()));
-- kein delete: Löschen nur als Markierung (geloescht_am)
