-- =============================================================================
-- Unterlagen: Lehrkräfte laden ihre PDFs selbst hoch (statt des Admins)
--
-- - Autor:innen legen Unterlagen an, deren Urheber:in sie selbst sind, und sehen nur die eigenen.
-- - Den Status (in Arbeit, übernommen, verworfen) setzt weiterhin nur der Admin bzw. das Skript
--   `npm run unterlagen:holen` (Service-Schlüssel).
-- - Als Nachweis wird die Fassung des bestätigten Einverständnistexts gespeichert
--   (Text in apps/author/src/lib/unterlagen.ts, UNTERLAGEN_FASSUNG).
-- - Die Datei liegt im privaten Bucket im eigenen Ordner (<benutzer-id>/unterlagen/…); dafür
--   reichen die bestehenden Storage-Regeln (eigener Ordner, Admin liest alles).
-- =============================================================================

alter table public.unterlagen add column einverstaendnis_fassung text;
comment on column public.unterlagen.einverstaendnis_fassung is
  'Fassung des bestätigten Einverständnistexts (z. B. 2026-12); null = vom Admin hochgeladen (alter Ablauf)';
comment on table public.unterlagen is
  'Hochgeladene Unterlagen (PDF) von Lehrkräften zur Aufbereitung als Baustein-Entwürfe. Lehrkräfte sehen die eigenen, der Admin alle.';
comment on column public.unterlagen.pfad is 'Pfad im privaten Bucket (<benutzer-id>/unterlagen/<uuid>.pdf)';

drop policy "Unterlagen: nur Admin" on public.unterlagen;

create policy "Unterlagen: Admin alles" on public.unterlagen for all to authenticated
  using (public.ist_admin()) with check (public.ist_admin());

create policy "Unterlagen: eigene sehen" on public.unterlagen for select to authenticated
  using (hochgeladen_von = (select auth.uid()) or urheber_id = (select auth.uid()));

create policy "Unterlagen: selbst hochladen" on public.unterlagen for insert to authenticated
  with check (
    public.ist_autor()
    and public.hat_bedingungen_akzeptiert()
    and hochgeladen_von = (select auth.uid())
    and urheber_id = (select auth.uid())
    and status = 'offen'
    and einverstaendnis_fassung is not null
    and split_part(pfad, '/', 1) = (select auth.uid())::text
  );
