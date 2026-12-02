-- =============================================================================
-- Grundschema Autorensystem (Phase 2)
--
-- Inhalte: Bausteine (Lerneinheiten aus Blöcken) und Aufgaben (Übungsbeispiele),
-- jeweils mit unveränderlichen Versionen. Kurse stellen Bausteine zusammen.
-- Veröffentlicht wird nur, was ein Admin freigegeben hat.
-- Zugriff ausschließlich über Row Level Security (siehe CLAUDE.md).
-- =============================================================================

-- ----------------------------------------------------------------- Aufzählungen

create type public.rolle_global as enum ('admin', 'autor', 'nutzer');
comment on type public.rolle_global is 'admin: alles; autor: darf Inhalte erstellen; nutzer: nur lesen (ab Phase 3 Lehrer/Schüler)';

create type public.inhalt_status as enum ('entwurf', 'eingereicht', 'freigegeben', 'gesperrt');
comment on type public.inhalt_status is 'Status der aktuellen Version; was live ist, bestimmt veroeffentlichte_version_id';

create type public.sichtbarkeit as enum ('privat', 'schule', 'oeffentlich');

-- ----------------------------------------------------------------- Hilfsfunktion Zeitstempel

create function public.setze_geaendert_am()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.geaendert_am := now();
  return new;
end;
$$;

-- ----------------------------------------------------------------- Profile

create table public.profile (
  id uuid primary key references auth.users (id) on delete cascade,
  anzeigename text not null check (char_length(anzeigename) between 2 and 80),
  rolle public.rolle_global not null default 'nutzer',
  -- Zustimmung zu den Nutzungsbedingungen für Autoren (Rechte an Uploads, Freistellung)
  bedingungen_version text,
  bedingungen_akzeptiert_am timestamptz,
  erstellt_am timestamptz not null default now(),
  geaendert_am timestamptz not null default now()
);
comment on table public.profile is 'Ein Profil je Benutzer. Datensparsam: keine E-Mail-Kopie, nur Anzeigename und Rolle.';

create trigger profile_geaendert_am before update on public.profile
  for each row execute function public.setze_geaendert_am();

-- Neues Konto → Profil anlegen (Rolle immer „nutzer“, Autoren ernennt der Admin)
create function public.neues_profil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profile (id, anzeigename)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'anzeigename'), ''),
      split_part(new.email, '@', 1),
      'Neues Konto'
    )
  );
  return new;
end;
$$;

create trigger auth_neues_profil after insert on auth.users
  for each row execute function public.neues_profil();

-- ----------------------------------------------------------------- Rollen-Prüfungen
-- security definer, damit die Prüfungen nicht selbst an RLS scheitern (keine Rekursion)

create function public.ist_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profile where id = (select auth.uid()) and rolle = 'admin');
$$;

create function public.ist_autor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profile where id = (select auth.uid()) and rolle in ('admin', 'autor'));
$$;

-- Aufruf durch das System (Seed, Migration, Server mit Service-Schlüssel) statt durch einen Browser-Benutzer.
-- Erkennbar an der Rolle im JWT: Browser-Zugriffe sind immer „authenticated“ oder „anon“.
create function public.ist_system()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', 'system')
         not in ('authenticated', 'anon');
$$;

create function public.hat_bedingungen_akzeptiert()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profile where id = (select auth.uid()) and bedingungen_akzeptiert_am is not null
  );
$$;

-- Rolle und Zustimmung kann man nicht selbst ändern (Zustimmung nur über akzeptiere_bedingungen)
create function public.profil_schuetzen()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not (public.ist_admin() or public.ist_system()) then
    if new.rolle is distinct from old.rolle then
      raise exception 'Nur ein Admin darf Rollen ändern.' using errcode = '42501';
    end if;
    if (new.bedingungen_version, new.bedingungen_akzeptiert_am)
         is distinct from (old.bedingungen_version, old.bedingungen_akzeptiert_am)
       and current_setting('app.bedingungen_setzen', true) is distinct from 'ja' then
      raise exception 'Die Zustimmung wird über akzeptiere_bedingungen() gespeichert.' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger profile_schuetzen before update on public.profile
  for each row execute function public.profil_schuetzen();

create function public.akzeptiere_bedingungen(p_version text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Nicht angemeldet.' using errcode = '42501';
  end if;
  perform set_config('app.bedingungen_setzen', 'ja', true);
  update public.profile
     set bedingungen_version = p_version, bedingungen_akzeptiert_am = now()
   where id = (select auth.uid());
end;
$$;

-- ----------------------------------------------------------------- Metadaten-Stammdaten

create table public.schultypen (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titel text not null,
  land char(2) not null default 'AT',
  schulstufe_von smallint not null check (schulstufe_von between 1 and 13),
  schulstufe_bis smallint not null check (schulstufe_bis between 1 and 13),
  reihenfolge smallint not null default 0,
  check (schulstufe_von <= schulstufe_bis)
);
comment on table public.schultypen is 'Schultypen mit umfasster Schulstufe; AT vorbelegt (packages/core/src/schemas/metadaten.ts), erweiterbar';

create table public.faecher (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titel text not null,
  beschreibung text,
  farbe text check (farbe ~ '^#[0-9a-fA-F]{6}$'),
  reihenfolge smallint not null default 0
);

-- Schultypen in Arrays prüfen (Fremdschlüssel sind in Arrays nicht möglich)
create function public.pruefe_schultypen()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  unbekannt text[];
begin
  select array_agg(t) into unbekannt
    from unnest(new.schultypen) as t
   where not exists (select 1 from public.schultypen s where s.slug = t);
  if unbekannt is not null then
    raise exception 'Unbekannte Schultypen: %', array_to_string(unbekannt, ', ') using errcode = '23503';
  end if;
  return new;
end;
$$;

-- Schulstufen 1–13
create domain public.schulstufen as smallint[]
  default '{}'
  check (value <@ '{1,2,3,4,5,6,7,8,9,10,11,12,13}'::smallint[]);

-- ----------------------------------------------------------------- Medien

create table public.medien (
  id uuid primary key default gen_random_uuid(),
  bucket text not null check (bucket in ('oeffentlich', 'privat')),
  pfad text not null,
  alt text not null check (char_length(trim(alt)) >= 5),
  urheber text,
  mime_typ text,
  groesse_bytes bigint check (groesse_bytes >= 0),
  -- Haftung: Der Hochladende bestätigt, die Rechte zu besitzen (siehe CLAUDE.md, Regel 5)
  rechte_bestaetigt boolean not null check (rechte_bestaetigt),
  pruefen boolean not null default false,
  hochgeladen_von uuid not null references public.profile (id),
  hochgeladen_am timestamptz not null default now(),
  -- nie hart löschen: Nachweis, wer was wann hochgeladen hat, bleibt erhalten
  geloescht_am timestamptz,
  unique (bucket, pfad),
  -- Abbildungen mit Verdacht auf Buchvorlage nie öffentlich
  check (not pruefen or bucket = 'privat')
);
comment on table public.medien is 'Hochgeladene Bilder und Dateien. Löschen nur als Markierung (geloescht_am).';

-- ----------------------------------------------------------------- Bausteine

create table public.bausteine (
  id uuid primary key default gen_random_uuid(),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titel text not null check (char_length(trim(titel)) >= 2),
  fach text references public.faecher (slug) on update cascade,
  lernziele text[] not null default '{}',
  dauer_min integer check (dauer_min > 0),
  schulstufen public.schulstufen not null default '{}',
  schultypen text[] not null default '{}',
  schlagworte text[] not null default '{}',
  lehrplanbezug text,
  schwierigkeit smallint check (schwierigkeit between 1 and 3),
  -- interne Herkunftsangabe (z. B. Skript, Buchseite), nicht öffentlich
  quelle text,
  eigentuemer_id uuid not null references public.profile (id),
  status public.inhalt_status not null default 'entwurf',
  aktuelle_version_id uuid,
  veroeffentlichte_version_id uuid,
  erstellt_am timestamptz not null default now(),
  geaendert_am timestamptz not null default now()
  -- Slug ist nicht global eindeutig: eindeutig muss er nur innerhalb eines Kursabschnitts sein (URL)
);
comment on table public.bausteine is 'Wiederverwendbare Lerneinheiten (bisher Unterkapitel). Inhalt in baustein_versionen.';

create table public.baustein_versionen (
  id uuid primary key default gen_random_uuid(),
  baustein_id uuid not null references public.bausteine (id) on delete cascade,
  nummer integer not null,
  -- Liste der Inhaltsblöcke, geprüft mit packages/core/src/schemas/bloecke.ts
  bloecke jsonb not null check (jsonb_typeof(bloecke) = 'array'),
  -- Quiz (packages/core/src/schemas/inhalte.ts, quizSchema) oder null
  quiz jsonb check (quiz is null or jsonb_typeof(quiz) = 'object'),
  autor_id uuid not null references public.profile (id),
  kommentar text,
  erstellt_am timestamptz not null default now(),
  unique (baustein_id, nummer)
);
comment on table public.baustein_versionen is 'Unveränderliche Versionen eines Bausteins (nur einfügen, nie ändern).';

alter table public.bausteine
  add constraint bausteine_aktuelle_version_fk
    foreign key (aktuelle_version_id) references public.baustein_versionen (id) on delete set null,
  add constraint bausteine_veroeffentlichte_version_fk
    foreign key (veroeffentlichte_version_id) references public.baustein_versionen (id) on delete restrict;

create table public.baustein_autoren (
  baustein_id uuid not null references public.bausteine (id) on delete cascade,
  profil_id uuid not null references public.profile (id) on delete cascade,
  primary key (baustein_id, profil_id)
);
comment on table public.baustein_autoren is 'Mitautoren, die einen Baustein ebenfalls bearbeiten dürfen.';

-- ----------------------------------------------------------------- Aufgaben (Aufgabenpool)

create table public.aufgaben (
  id uuid primary key default gen_random_uuid(),
  -- optional einem Baustein zugeordnet (Übungen zum Baustein), sonst frei im Pool
  baustein_id uuid references public.bausteine (id) on delete set null,
  nummer integer,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  fach text references public.faecher (slug) on update cascade,
  schwierigkeit smallint not null check (schwierigkeit between 1 and 3),
  schulstufen public.schulstufen not null default '{}',
  schultypen text[] not null default '{}',
  schlagworte text[] not null default '{}',
  lehrplanbezug text,
  quelle text,
  eigentuemer_id uuid not null references public.profile (id),
  status public.inhalt_status not null default 'entwurf',
  aktuelle_version_id uuid,
  veroeffentlichte_version_id uuid,
  erstellt_am timestamptz not null default now(),
  geaendert_am timestamptz not null default now(),
  unique (fach, slug)
);

create table public.aufgabe_versionen (
  id uuid primary key default gen_random_uuid(),
  aufgabe_id uuid not null references public.aufgaben (id) on delete cascade,
  nummer integer not null,
  -- Felder wie uebungBeispielSchema: titel, angabe, ergebnis, loesungsweg, bild (Medien-ID), bild_alt
  inhalt jsonb not null check (jsonb_typeof(inhalt) = 'object' and inhalt ? 'titel' and inhalt ? 'angabe'),
  autor_id uuid not null references public.profile (id),
  kommentar text,
  erstellt_am timestamptz not null default now(),
  unique (aufgabe_id, nummer)
);

alter table public.aufgaben
  add constraint aufgaben_aktuelle_version_fk
    foreign key (aktuelle_version_id) references public.aufgabe_versionen (id) on delete set null,
  add constraint aufgaben_veroeffentlichte_version_fk
    foreign key (veroeffentlichte_version_id) references public.aufgabe_versionen (id) on delete restrict;

-- ----------------------------------------------------------------- Kurse

create table public.kurse (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titel text not null,
  kurztitel text,
  beschreibung text,
  fach text references public.faecher (slug) on update cascade,
  farbe text check (farbe ~ '^#[0-9a-fA-F]{6}$'),
  reihenfolge smallint not null default 0,
  schulstufen public.schulstufen not null default '{}',
  schultypen text[] not null default '{}',
  eigentuemer_id uuid not null references public.profile (id),
  sichtbarkeit public.sichtbarkeit not null default 'privat',
  -- offizielle Kurse (bisherige Fächer) erscheinen auf der Lernseite
  offiziell boolean not null default false,
  status public.inhalt_status not null default 'entwurf',
  erstellt_am timestamptz not null default now(),
  geaendert_am timestamptz not null default now()
);
comment on table public.kurse is 'Zusammenstellung von Bausteinen. Private Kurse braucht keine Freigabe; öffentlich/offiziell nur durch Admin.';

create table public.kurs_abschnitte (
  id uuid primary key default gen_random_uuid(),
  kurs_id uuid not null references public.kurse (id) on delete cascade,
  nummer integer not null check (nummer > 0),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titel text not null,
  jahrgang smallint check (jahrgang between 1 and 13),
  lehrplanbezug text,
  beschreibung text,
  unique (kurs_id, nummer),
  unique (kurs_id, slug)
);
comment on table public.kurs_abschnitte is 'Abschnitte eines Kurses (bisher Kapitel).';

create table public.kurs_eintraege (
  abschnitt_id uuid not null references public.kurs_abschnitte (id) on delete cascade,
  baustein_id uuid not null references public.bausteine (id) on delete restrict,
  nummer integer not null check (nummer > 0),
  primary key (abschnitt_id, baustein_id),
  unique (abschnitt_id, nummer)
);

-- Innerhalb eines Abschnitts darf jeder Baustein-Slug nur einmal vorkommen (sonst wäre die URL mehrdeutig)
create function public.pruefe_slug_im_abschnitt()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1
      from public.kurs_eintraege e
      join public.bausteine b on b.id = e.baustein_id
     where e.abschnitt_id = new.abschnitt_id
       and e.baustein_id <> new.baustein_id
       and b.slug = (select slug from public.bausteine where id = new.baustein_id)
  ) then
    raise exception 'Im Abschnitt gibt es schon einen Baustein mit diesem Slug.' using errcode = '23505';
  end if;
  return new;
end;
$$;

create trigger kurs_eintraege_slug before insert or update on public.kurs_eintraege
  for each row execute function public.pruefe_slug_im_abschnitt();

-- ----------------------------------------------------------------- Arbeitsblätter

create table public.arbeitsblaetter (
  id uuid primary key default gen_random_uuid(),
  titel text not null,
  eigentuemer_id uuid not null references public.profile (id),
  erstellt_am timestamptz not null default now(),
  geaendert_am timestamptz not null default now()
);

create table public.arbeitsblatt_aufgaben (
  arbeitsblatt_id uuid not null references public.arbeitsblaetter (id) on delete cascade,
  aufgabe_id uuid not null references public.aufgaben (id) on delete restrict,
  nummer integer not null check (nummer > 0),
  primary key (arbeitsblatt_id, aufgabe_id),
  unique (arbeitsblatt_id, nummer)
);

-- ----------------------------------------------------------------- Freigabe-Protokoll

create table public.freigabe_protokoll (
  id bigint generated always as identity primary key,
  objekt_typ text not null check (objekt_typ in ('baustein', 'aufgabe', 'kurs')),
  objekt_id uuid not null,
  version_id uuid,
  aktion text not null check (aktion in ('eingereicht', 'freigegeben', 'zurueckgewiesen', 'gesperrt')),
  kommentar text,
  von uuid references public.profile (id),
  am timestamptz not null default now()
);
comment on table public.freigabe_protokoll is 'Nachvollziehbarkeit: wer hat wann was eingereicht, freigegeben, zurückgewiesen oder gesperrt.';

-- ----------------------------------------------------------------- Zeitstempel- und Metadaten-Trigger

create trigger bausteine_geaendert_am before update on public.bausteine
  for each row execute function public.setze_geaendert_am();
create trigger aufgaben_geaendert_am before update on public.aufgaben
  for each row execute function public.setze_geaendert_am();
create trigger kurse_geaendert_am before update on public.kurse
  for each row execute function public.setze_geaendert_am();
create trigger arbeitsblaetter_geaendert_am before update on public.arbeitsblaetter
  for each row execute function public.setze_geaendert_am();

create trigger bausteine_schultypen before insert or update of schultypen on public.bausteine
  for each row execute function public.pruefe_schultypen();
create trigger aufgaben_schultypen before insert or update of schultypen on public.aufgaben
  for each row execute function public.pruefe_schultypen();
create trigger kurse_schultypen before insert or update of schultypen on public.kurse
  for each row execute function public.pruefe_schultypen();

-- ----------------------------------------------------------------- Bearbeitungsrechte

create function public.darf_baustein_bearbeiten(p_baustein uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.ist_admin()
      or exists (select 1 from public.bausteine b where b.id = p_baustein and b.eigentuemer_id = (select auth.uid()))
      or exists (select 1 from public.baustein_autoren a where a.baustein_id = p_baustein and a.profil_id = (select auth.uid()));
$$;

create function public.darf_aufgabe_bearbeiten(p_aufgabe uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.ist_admin()
      or exists (select 1 from public.aufgaben a where a.id = p_aufgabe and a.eigentuemer_id = (select auth.uid()))
      or exists (
        select 1 from public.aufgaben a
          join public.baustein_autoren ba on ba.baustein_id = a.baustein_id
         where a.id = p_aufgabe and ba.profil_id = (select auth.uid())
      );
$$;

-- Status und Veröffentlichung schützen: Autoren dürfen nur zwischen entwurf und eingereicht wechseln
create function public.inhalt_schuetzen()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.ist_admin() or public.ist_system() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.status not in ('entwurf') or new.veroeffentlichte_version_id is not null then
      raise exception 'Neue Inhalte beginnen als Entwurf.' using errcode = '42501';
    end if;
    return new;
  end if;
  if new.eigentuemer_id is distinct from old.eigentuemer_id then
    raise exception 'Nur ein Admin darf den Eigentümer ändern.' using errcode = '42501';
  end if;
  if new.veroeffentlichte_version_id is distinct from old.veroeffentlichte_version_id then
    raise exception 'Nur ein Admin darf Inhalte veröffentlichen.' using errcode = '42501';
  end if;
  if new.status is distinct from old.status
     and (new.status not in ('entwurf', 'eingereicht') or old.status = 'gesperrt') then
    raise exception 'Diesen Status darf nur ein Admin setzen.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger bausteine_schuetzen before insert or update on public.bausteine
  for each row execute function public.inhalt_schuetzen();
create trigger aufgaben_schuetzen before insert or update on public.aufgaben
  for each row execute function public.inhalt_schuetzen();

-- Kurse: offiziell/öffentlich und Freigabe nur durch Admin
create function public.kurs_schuetzen()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.ist_admin() or public.ist_system() then
    return new;
  end if;
  if new.offiziell then
    raise exception 'Offizielle Kurse legt nur ein Admin fest.' using errcode = '42501';
  end if;
  if new.sichtbarkeit = 'oeffentlich' and (tg_op = 'INSERT' or old.sichtbarkeit <> 'oeffentlich') then
    raise exception 'Öffentlich schaltet nur ein Admin (Kurs zur Prüfung einreichen).' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and new.eigentuemer_id is distinct from old.eigentuemer_id then
    raise exception 'Nur ein Admin darf den Eigentümer ändern.' using errcode = '42501';
  end if;
  if new.status not in ('entwurf', 'eingereicht')
     and (tg_op = 'INSERT' or new.status is distinct from old.status) then
    raise exception 'Diesen Status darf nur ein Admin setzen.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger kurse_schuetzen before insert or update on public.kurse
  for each row execute function public.kurs_schuetzen();

-- Neue Version: fortlaufende Nummer, wird aktuelle Version, Inhalt geht zurück in den Entwurf
create function public.baustein_version_neu()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and (tg_when = 'BEFORE') then
    select coalesce(max(nummer), 0) + 1 into new.nummer
      from public.baustein_versionen where baustein_id = new.baustein_id;
    return new;
  end if;
  update public.bausteine
     set aktuelle_version_id = new.id,
         status = case when status = 'gesperrt' then status else 'entwurf'::public.inhalt_status end
   where id = new.baustein_id;
  return null;
end;
$$;

create trigger baustein_version_nummer before insert on public.baustein_versionen
  for each row execute function public.baustein_version_neu();
create trigger baustein_version_aktuell after insert on public.baustein_versionen
  for each row execute function public.baustein_version_neu();

create function public.aufgabe_version_neu()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_when = 'BEFORE' then
    select coalesce(max(nummer), 0) + 1 into new.nummer
      from public.aufgabe_versionen where aufgabe_id = new.aufgabe_id;
    return new;
  end if;
  update public.aufgaben
     set aktuelle_version_id = new.id,
         status = case when status = 'gesperrt' then status else 'entwurf'::public.inhalt_status end
   where id = new.aufgabe_id;
  return null;
end;
$$;

create trigger aufgabe_version_nummer before insert on public.aufgabe_versionen
  for each row execute function public.aufgabe_version_neu();
create trigger aufgabe_version_aktuell after insert on public.aufgabe_versionen
  for each row execute function public.aufgabe_version_neu();

-- ----------------------------------------------------------------- Freigabe-Ablauf (Funktionen)

create function public.tabelle_fuer(p_typ text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_typ when 'baustein' then 'bausteine' when 'aufgabe' then 'aufgaben' when 'kurs' then 'kurse' end;
$$;

-- Autor reicht die aktuelle Version zur Prüfung ein
create function public.inhalt_einreichen(p_typ text, p_id uuid, p_kommentar text default null)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  tabelle text := public.tabelle_fuer(p_typ);
  version uuid;
  geaendert integer;
begin
  if tabelle is null then
    raise exception 'Unbekannter Inhaltstyp: %', p_typ using errcode = '22023';
  end if;
  if p_typ <> 'kurs' then
    execute format('select aktuelle_version_id from public.%I where id = $1', tabelle) into version using p_id;
    if version is null then
      raise exception 'Es gibt noch keine gespeicherte Version zum Einreichen.' using errcode = '22023';
    end if;
  end if;
  -- läuft mit den Rechten des Aufrufers: RLS und inhalt_schuetzen() gelten
  execute format('update public.%I set status = ''eingereicht'' where id = $1 and status = ''entwurf''', tabelle)
    using p_id;
  get diagnostics geaendert = row_count;
  if geaendert = 0 then
    raise exception 'Einreichen nicht möglich (kein Entwurf oder keine Berechtigung).' using errcode = '42501';
  end if;
  insert into public.freigabe_protokoll (objekt_typ, objekt_id, version_id, aktion, kommentar, von)
  values (p_typ, p_id, version, 'eingereicht', p_kommentar, (select auth.uid()));
end;
$$;

-- Admin gibt die aktuelle Version frei (sie wird veröffentlicht)
create function public.inhalt_freigeben(p_typ text, p_id uuid, p_kommentar text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  tabelle text := public.tabelle_fuer(p_typ);
  version uuid;
begin
  if not (public.ist_admin() or public.ist_system()) then
    raise exception 'Nur ein Admin darf freigeben.' using errcode = '42501';
  end if;
  if tabelle is null then
    raise exception 'Unbekannter Inhaltstyp: %', p_typ using errcode = '22023';
  end if;
  if p_typ = 'kurs' then
    update public.kurse set status = 'freigegeben' where id = p_id;
  else
    execute format('select aktuelle_version_id from public.%I where id = $1', tabelle) into version using p_id;
    if version is null then
      raise exception 'Keine Version vorhanden.' using errcode = '22023';
    end if;
    execute format(
      'update public.%I set status = ''freigegeben'', veroeffentlichte_version_id = aktuelle_version_id where id = $1',
      tabelle
    ) using p_id;
  end if;
  insert into public.freigabe_protokoll (objekt_typ, objekt_id, version_id, aktion, kommentar, von)
  values (p_typ, p_id, version, 'freigegeben', p_kommentar, (select auth.uid()));
end;
$$;

-- Admin weist zurück (zurück in den Entwurf, mit Kommentar für den Autor)
create function public.inhalt_zurueckweisen(p_typ text, p_id uuid, p_kommentar text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  tabelle text := public.tabelle_fuer(p_typ);
begin
  if not (public.ist_admin() or public.ist_system()) then
    raise exception 'Nur ein Admin darf zurückweisen.' using errcode = '42501';
  end if;
  if tabelle is null then
    raise exception 'Unbekannter Inhaltstyp: %', p_typ using errcode = '22023';
  end if;
  if coalesce(trim(p_kommentar), '') = '' then
    raise exception 'Bitte einen Kommentar für den Autor angeben.' using errcode = '22023';
  end if;
  execute format('update public.%I set status = ''entwurf'' where id = $1', tabelle) using p_id;
  insert into public.freigabe_protokoll (objekt_typ, objekt_id, aktion, kommentar, von)
  values (p_typ, p_id, 'zurueckgewiesen', p_kommentar, (select auth.uid()));
end;
$$;

-- Admin sperrt einen Inhalt sofort (z. B. nach Meldung einer Rechtsverletzung): nicht mehr veröffentlicht
create function public.inhalt_sperren(p_typ text, p_id uuid, p_kommentar text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  tabelle text := public.tabelle_fuer(p_typ);
begin
  if not (public.ist_admin() or public.ist_system()) then
    raise exception 'Nur ein Admin darf sperren.' using errcode = '42501';
  end if;
  if tabelle is null then
    raise exception 'Unbekannter Inhaltstyp: %', p_typ using errcode = '22023';
  end if;
  if p_typ = 'kurs' then
    update public.kurse set status = 'gesperrt' where id = p_id;
  else
    execute format(
      'update public.%I set status = ''gesperrt'', veroeffentlichte_version_id = null where id = $1', tabelle
    ) using p_id;
  end if;
  insert into public.freigabe_protokoll (objekt_typ, objekt_id, aktion, kommentar, von)
  values (p_typ, p_id, 'gesperrt', p_kommentar, (select auth.uid()));
end;
$$;

-- Admin vergibt Rollen (z. B. Lehrer zum Autor machen)
create function public.setze_rolle(p_profil uuid, p_rolle public.rolle_global)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.ist_admin() or public.ist_system()) then
    raise exception 'Nur ein Admin darf Rollen vergeben.' using errcode = '42501';
  end if;
  update public.profile set rolle = p_rolle where id = p_profil;
end;
$$;

-- ----------------------------------------------------------------- Indizes

create index bausteine_fach_idx on public.bausteine (fach);
create index bausteine_status_idx on public.bausteine (status);
create index bausteine_eigentuemer_idx on public.bausteine (eigentuemer_id);
create index bausteine_schulstufen_idx on public.bausteine using gin (schulstufen);
create index bausteine_schultypen_idx on public.bausteine using gin (schultypen);
create index bausteine_schlagworte_idx on public.bausteine using gin (schlagworte);
create index baustein_versionen_baustein_idx on public.baustein_versionen (baustein_id);
create index baustein_autoren_profil_idx on public.baustein_autoren (profil_id);

create index aufgaben_baustein_idx on public.aufgaben (baustein_id, nummer);
create index aufgaben_fach_idx on public.aufgaben (fach);
create index aufgaben_eigentuemer_idx on public.aufgaben (eigentuemer_id);
create index aufgaben_schulstufen_idx on public.aufgaben using gin (schulstufen);
create index aufgaben_schultypen_idx on public.aufgaben using gin (schultypen);
create index aufgaben_schlagworte_idx on public.aufgaben using gin (schlagworte);
create index aufgabe_versionen_aufgabe_idx on public.aufgabe_versionen (aufgabe_id);

create index kurse_eigentuemer_idx on public.kurse (eigentuemer_id);
create index kurs_abschnitte_kurs_idx on public.kurs_abschnitte (kurs_id);
create index kurs_eintraege_baustein_idx on public.kurs_eintraege (baustein_id);
create index arbeitsblaetter_eigentuemer_idx on public.arbeitsblaetter (eigentuemer_id);
create index arbeitsblatt_aufgaben_aufgabe_idx on public.arbeitsblatt_aufgaben (aufgabe_id);
create index medien_hochgeladen_von_idx on public.medien (hochgeladen_von);
create index freigabe_protokoll_objekt_idx on public.freigabe_protokoll (objekt_typ, objekt_id);

-- ----------------------------------------------------------------- Row Level Security

alter table public.profile enable row level security;
alter table public.schultypen enable row level security;
alter table public.faecher enable row level security;
alter table public.medien enable row level security;
alter table public.bausteine enable row level security;
alter table public.baustein_versionen enable row level security;
alter table public.baustein_autoren enable row level security;
alter table public.aufgaben enable row level security;
alter table public.aufgabe_versionen enable row level security;
alter table public.kurse enable row level security;
alter table public.kurs_abschnitte enable row level security;
alter table public.kurs_eintraege enable row level security;
alter table public.arbeitsblaetter enable row level security;
alter table public.arbeitsblatt_aufgaben enable row level security;
alter table public.freigabe_protokoll enable row level security;

-- Profile: angemeldete Benutzer sehen Anzeigenamen (für Mitautoren, Kursersteller); ändern nur das eigene
create policy "Profile lesen (angemeldet)" on public.profile
  for select to authenticated using (true);
create policy "Eigenes Profil ändern" on public.profile
  for update to authenticated
  using (id = (select auth.uid()) or public.ist_admin())
  with check (id = (select auth.uid()) or public.ist_admin());

-- Stammdaten: alle lesen, nur Admin schreibt
create policy "Schultypen lesen" on public.schultypen for select to anon, authenticated using (true);
create policy "Schultypen verwalten" on public.schultypen for all to authenticated
  using (public.ist_admin()) with check (public.ist_admin());
create policy "Fächer lesen" on public.faecher for select to anon, authenticated using (true);
create policy "Fächer verwalten" on public.faecher for all to authenticated
  using (public.ist_admin()) with check (public.ist_admin());

-- Medien: eigene, öffentliche oder alles für Admin; Hochladen nur Autoren mit akzeptierten Bedingungen
create policy "Medien lesen" on public.medien for select to authenticated
  using (hochgeladen_von = (select auth.uid()) or (bucket = 'oeffentlich' and geloescht_am is null) or public.ist_admin());
create policy "Medien hochladen" on public.medien for insert to authenticated
  with check (
    public.ist_autor() and public.hat_bedingungen_akzeptiert()
    and hochgeladen_von = (select auth.uid()) and rechte_bestaetigt
  );
create policy "Eigene Medien ändern" on public.medien for update to authenticated
  using (hochgeladen_von = (select auth.uid()) or public.ist_admin())
  with check (hochgeladen_von = (select auth.uid()) or public.ist_admin());
-- kein delete: Löschen nur als Markierung (geloescht_am)

-- Bausteine
create policy "Bausteine lesen" on public.bausteine for select to authenticated
  using (status = 'freigegeben' or veroeffentlichte_version_id is not null or public.darf_baustein_bearbeiten(id));
create policy "Bausteine anlegen" on public.bausteine for insert to authenticated
  with check (public.ist_autor() and public.hat_bedingungen_akzeptiert() and eigentuemer_id = (select auth.uid()));
create policy "Bausteine bearbeiten" on public.bausteine for update to authenticated
  using (public.darf_baustein_bearbeiten(id)) with check (public.darf_baustein_bearbeiten(id));
create policy "Bausteine löschen" on public.bausteine for delete to authenticated
  using (public.ist_admin() or (eigentuemer_id = (select auth.uid()) and veroeffentlichte_version_id is null));

create policy "Baustein-Versionen lesen" on public.baustein_versionen for select to authenticated
  using (
    public.darf_baustein_bearbeiten(baustein_id)
    or exists (select 1 from public.bausteine b where b.id = baustein_id and b.veroeffentlichte_version_id = baustein_versionen.id)
  );
create policy "Baustein-Versionen speichern" on public.baustein_versionen for insert to authenticated
  with check (public.darf_baustein_bearbeiten(baustein_id) and autor_id = (select auth.uid()));
-- kein update/delete: Versionen sind unveränderlich

create policy "Mitautoren lesen" on public.baustein_autoren for select to authenticated
  using (profil_id = (select auth.uid()) or public.darf_baustein_bearbeiten(baustein_id));
create policy "Mitautoren verwalten" on public.baustein_autoren for all to authenticated
  using (public.ist_admin() or exists (select 1 from public.bausteine b where b.id = baustein_id and b.eigentuemer_id = (select auth.uid())))
  with check (public.ist_admin() or exists (select 1 from public.bausteine b where b.id = baustein_id and b.eigentuemer_id = (select auth.uid())));

-- Aufgaben
create policy "Aufgaben lesen" on public.aufgaben for select to authenticated
  using (status = 'freigegeben' or veroeffentlichte_version_id is not null or public.darf_aufgabe_bearbeiten(id));
create policy "Aufgaben anlegen" on public.aufgaben for insert to authenticated
  with check (public.ist_autor() and public.hat_bedingungen_akzeptiert() and eigentuemer_id = (select auth.uid()));
create policy "Aufgaben bearbeiten" on public.aufgaben for update to authenticated
  using (public.darf_aufgabe_bearbeiten(id)) with check (public.darf_aufgabe_bearbeiten(id));
create policy "Aufgaben löschen" on public.aufgaben for delete to authenticated
  using (public.ist_admin() or (eigentuemer_id = (select auth.uid()) and veroeffentlichte_version_id is null));

create policy "Aufgaben-Versionen lesen" on public.aufgabe_versionen for select to authenticated
  using (
    public.darf_aufgabe_bearbeiten(aufgabe_id)
    or exists (select 1 from public.aufgaben a where a.id = aufgabe_id and a.veroeffentlichte_version_id = aufgabe_versionen.id)
  );
create policy "Aufgaben-Versionen speichern" on public.aufgabe_versionen for insert to authenticated
  with check (public.darf_aufgabe_bearbeiten(aufgabe_id) and autor_id = (select auth.uid()));

-- Kurse: eigene, öffentliche freigegebene oder alles für Admin („schule“ folgt in Phase 3)
create policy "Kurse lesen" on public.kurse for select to authenticated
  using (
    eigentuemer_id = (select auth.uid()) or public.ist_admin()
    or (status = 'freigegeben' and (sichtbarkeit = 'oeffentlich' or offiziell))
  );
create policy "Kurse anlegen" on public.kurse for insert to authenticated
  with check (public.ist_autor() and eigentuemer_id = (select auth.uid()));
create policy "Kurse bearbeiten" on public.kurse for update to authenticated
  using (eigentuemer_id = (select auth.uid()) or public.ist_admin())
  with check (eigentuemer_id = (select auth.uid()) or public.ist_admin());
create policy "Kurse löschen" on public.kurse for delete to authenticated
  using (public.ist_admin() or (eigentuemer_id = (select auth.uid()) and not offiziell));

create policy "Kursabschnitte lesen" on public.kurs_abschnitte for select to authenticated
  using (exists (select 1 from public.kurse k where k.id = kurs_id));
create policy "Kursabschnitte verwalten" on public.kurs_abschnitte for all to authenticated
  using (exists (select 1 from public.kurse k where k.id = kurs_id and (k.eigentuemer_id = (select auth.uid()) or public.ist_admin())))
  with check (exists (select 1 from public.kurse k where k.id = kurs_id and (k.eigentuemer_id = (select auth.uid()) or public.ist_admin())));

-- Einträge: nur Bausteine, die der Lehrer sehen darf (freigegeben oder eigene)
create policy "Kurseinträge lesen" on public.kurs_eintraege for select to authenticated
  using (exists (select 1 from public.kurs_abschnitte a where a.id = abschnitt_id));
create policy "Kurseinträge verwalten" on public.kurs_eintraege for all to authenticated
  using (exists (
    select 1 from public.kurs_abschnitte a join public.kurse k on k.id = a.kurs_id
     where a.id = abschnitt_id and (k.eigentuemer_id = (select auth.uid()) or public.ist_admin())
  ))
  with check (
    exists (
      select 1 from public.kurs_abschnitte a join public.kurse k on k.id = a.kurs_id
       where a.id = abschnitt_id and (k.eigentuemer_id = (select auth.uid()) or public.ist_admin())
    )
    and exists (select 1 from public.bausteine b where b.id = baustein_id)
  );

-- Arbeitsblätter: privat je Lehrer
create policy "Eigene Arbeitsblätter" on public.arbeitsblaetter for all to authenticated
  using (eigentuemer_id = (select auth.uid()) or public.ist_admin())
  with check (public.ist_autor() and eigentuemer_id = (select auth.uid()));
create policy "Aufgaben eigener Arbeitsblätter" on public.arbeitsblatt_aufgaben for all to authenticated
  using (exists (select 1 from public.arbeitsblaetter w where w.id = arbeitsblatt_id and (w.eigentuemer_id = (select auth.uid()) or public.ist_admin())))
  with check (
    exists (select 1 from public.arbeitsblaetter w where w.id = arbeitsblatt_id and w.eigentuemer_id = (select auth.uid()))
    and exists (select 1 from public.aufgaben a where a.id = aufgabe_id)
  );

-- Protokoll: Admin alles, Autoren die Einträge zu ihren Inhalten; geschrieben wird nur über die Funktionen
create policy "Protokoll lesen" on public.freigabe_protokoll for select to authenticated
  using (
    public.ist_admin()
    or von = (select auth.uid())
    or (objekt_typ = 'baustein' and public.darf_baustein_bearbeiten(objekt_id))
    or (objekt_typ = 'aufgabe' and public.darf_aufgabe_bearbeiten(objekt_id))
    or (objekt_typ = 'kurs' and exists (select 1 from public.kurse k where k.id = objekt_id and k.eigentuemer_id = (select auth.uid())))
  );
create policy "Protokoll eintragen (Einreichen)" on public.freigabe_protokoll for insert to authenticated
  with check (von = (select auth.uid()) and aktion = 'eingereicht');

-- Admin-Funktionen nicht für anonyme Aufrufe
revoke execute on function public.inhalt_freigeben(text, uuid, text) from anon, public;
revoke execute on function public.inhalt_zurueckweisen(text, uuid, text) from anon, public;
revoke execute on function public.inhalt_sperren(text, uuid, text) from anon, public;
revoke execute on function public.setze_rolle(uuid, public.rolle_global) from anon, public;
revoke execute on function public.inhalt_einreichen(text, uuid, text) from anon, public;
revoke execute on function public.akzeptiere_bedingungen(text) from anon, public;
grant execute on function public.inhalt_freigeben(text, uuid, text) to authenticated;
grant execute on function public.inhalt_zurueckweisen(text, uuid, text) to authenticated;
grant execute on function public.inhalt_sperren(text, uuid, text) to authenticated;
grant execute on function public.setze_rolle(uuid, public.rolle_global) to authenticated;
grant execute on function public.inhalt_einreichen(text, uuid, text) to authenticated;
grant execute on function public.akzeptiere_bedingungen(text) to authenticated;

-- ----------------------------------------------------------------- Storage

insert into storage.buckets (id, name, public, file_size_limit)
values
  ('oeffentlich', 'oeffentlich', true, 20 * 1024 * 1024),
  ('privat', 'privat', false, 20 * 1024 * 1024);

-- privat: Autoren laden in ihren eigenen Ordner (<benutzer-id>/…), Admin sieht alles
create policy "Privat: eigene Dateien lesen" on storage.objects for select to authenticated
  using (bucket_id = 'privat' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.ist_admin()));
create policy "Privat: in eigenen Ordner hochladen" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'privat' and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.ist_autor() and public.hat_bedingungen_akzeptiert()
  );
create policy "Privat: eigene Dateien ersetzen" on storage.objects for update to authenticated
  using (bucket_id = 'privat' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- oeffentlich: nur Admin schreibt (veröffentlichte Dateien); lesen kann jeder über die öffentliche URL
create policy "Öffentlich: Admin schreibt" on storage.objects for insert to authenticated
  with check (bucket_id = 'oeffentlich' and public.ist_admin());
create policy "Öffentlich: Admin ersetzt" on storage.objects for update to authenticated
  using (bucket_id = 'oeffentlich' and public.ist_admin());
create policy "Öffentlich: Admin löscht" on storage.objects for delete to authenticated
  using (bucket_id = 'oeffentlich' and public.ist_admin());
