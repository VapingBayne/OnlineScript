-- =============================================================================
-- Unterlagen: PDFs von Kolleg:innen, die der Admin hochlädt und am Entwicklungsrechner
-- aufbereitet (Zwischenlösung bis zur automatischen Umwandlung, siehe docs/import.md)
--
-- Ablauf: Admin lädt hoch (status offen) → `npm run unterlagen:holen` lädt die Datei nach
-- unterlagen/eingang/<id>/ (in_arbeit) → Aufbereitung + Import als Entwurf (uebernommen).
-- Die Datei liegt im privaten Bucket im Ordner des Admins (<admin-id>/unterlagen/…), dafür
-- reichen die bestehenden Storage-Regeln.
-- Nur der Admin sieht und ändert Unterlagen; Skripte arbeiten mit dem Service-Schlüssel.
-- =============================================================================

create table public.unterlagen (
  id uuid primary key default gen_random_uuid(),
  titel text not null check (char_length(trim(titel)) >= 2),
  fach text references public.faecher (slug) on update cascade,
  -- Urheber:in: Konto in der Autoren-App oder (noch ohne Konto) freier Name
  urheber_id uuid references public.profile (id),
  urheber_name text,
  -- Ziel: bestehender Kurs; null = neuer Kurs aus dem Fach
  kurs_id uuid references public.kurse (id) on delete set null,
  -- Urheber:in ist mit Aufbereitung und Veröffentlichung einverstanden (Pflicht)
  einverstaendnis boolean not null check (einverstaendnis),
  notiz text,
  pfad text not null unique,
  dateiname text not null,
  groesse_bytes bigint check (groesse_bytes >= 0),
  status text not null default 'offen' check (status in ('offen', 'in_arbeit', 'uebernommen', 'verworfen')),
  hochgeladen_von uuid not null references public.profile (id),
  hochgeladen_am timestamptz not null default now(),
  geaendert_am timestamptz not null default now(),
  check (urheber_id is not null or char_length(trim(coalesce(urheber_name, ''))) >= 2)
);
comment on table public.unterlagen is 'Hochgeladene Unterlagen (PDF) von Kolleg:innen zur Aufbereitung als Baustein-Entwürfe. Nur Admin.';
comment on column public.unterlagen.kurs_id is 'Ziel-Kurs; null = neuer Kurs aus dem Fach';
comment on column public.unterlagen.pfad is 'Pfad im privaten Bucket (<admin-id>/unterlagen/<uuid>.pdf)';

create trigger unterlagen_geaendert_am before update on public.unterlagen
  for each row execute function public.setze_geaendert_am();

alter table public.unterlagen enable row level security;

create policy "Unterlagen: nur Admin" on public.unterlagen for all to authenticated
  using (public.ist_admin()) with check (public.ist_admin());

-- Ganze Skripte sind oft größer als 20 MB: Grenze des privaten Buckets anheben
-- (Medien-Uploads begrenzt die Autoren-App weiterhin selbst auf 20 MB)
update storage.buckets set file_size_limit = 50 * 1024 * 1024 where id = 'privat';
