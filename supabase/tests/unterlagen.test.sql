-- =============================================================================
-- Tests der Zugriffsregeln für Unterlagen (Lehrkräfte laden selbst hoch, Admin sieht alle).
-- Ausführen: npm run db:test   (läuft in einer Transaktion, ändert nichts dauerhaft)
-- Testkonten aus seed.sql: Admin …001, Autorin …002, Nutzer …003
-- =============================================================================
begin;
select no_plan();

create function pg_temp.als(p_id uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;
create function pg_temp.system() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
end;
$$;

-- ----------------------------------------------------------------- Admin
select pg_temp.als('00000000-0000-4000-8000-000000000001');
select lives_ok(
  $$ insert into public.unterlagen (id, titel, fach, urheber_name, einverstaendnis, pfad, dateiname, hochgeladen_von)
     values ('40000000-0000-4000-8000-000000000001', 'Skript Fertigungstechnik', 'maschinenelemente', 'Maria Muster', true,
             '00000000-0000-4000-8000-000000000001/unterlagen/test.pdf', 'test.pdf', '00000000-0000-4000-8000-000000000001') $$,
  'Admin: lädt eine Unterlage hoch (Urheberin ohne Konto)'
);
select lives_ok(
  $$ insert into public.unterlagen (titel, urheber_id, einverstaendnis, pfad, dateiname, hochgeladen_von)
     values ('Skript der Autorin', '00000000-0000-4000-8000-000000000002', true,
             '00000000-0000-4000-8000-000000000001/unterlagen/test2.pdf', 'test2.pdf', '00000000-0000-4000-8000-000000000001') $$,
  'Admin: lädt eine Unterlage einer Autorin mit Konto hoch'
);
select throws_ok(
  $$ insert into public.unterlagen (titel, urheber_name, einverstaendnis, pfad, dateiname, hochgeladen_von)
     values ('Ohne Einverständnis', 'Maria Muster', false, 'a/b.pdf', 'b.pdf', '00000000-0000-4000-8000-000000000001') $$,
  '23514', null, 'Einverständnis ist Pflicht'
);
select throws_ok(
  $$ insert into public.unterlagen (titel, einverstaendnis, pfad, dateiname, hochgeladen_von)
     values ('Ohne Urheber', true, 'a/c.pdf', 'c.pdf', '00000000-0000-4000-8000-000000000001') $$,
  '23514', null, 'Urheber:in (Konto oder Name) ist Pflicht'
);
select throws_ok(
  $$ update public.unterlagen set status = 'erledigt' where id = '40000000-0000-4000-8000-000000000001' $$,
  '23514', null, 'Nur bekannte Status-Werte'
);
select lives_ok(
  $$ update public.unterlagen set status = 'in_arbeit' where id = '40000000-0000-4000-8000-000000000001' $$,
  'Admin: ändert den Status'
);

-- ----------------------------------------------------------------- Autorin lädt selbst hoch
select pg_temp.als('00000000-0000-4000-8000-000000000002');
select lives_ok(
  $$ insert into public.unterlagen (id, titel, fach, urheber_id, einverstaendnis, einverstaendnis_fassung, pfad, dateiname, hochgeladen_von)
     values ('40000000-0000-4000-8000-000000000002', 'Mein Skript', 'maschinenelemente', '00000000-0000-4000-8000-000000000002', true, '2026-12',
             '00000000-0000-4000-8000-000000000002/unterlagen/mein.pdf', 'mein.pdf', '00000000-0000-4000-8000-000000000002') $$,
  'Autorin: lädt eine eigene Unterlage hoch'
);
select is(
  (select count(*)::int from public.unterlagen), 2,
  'Autorin: sieht nur Unterlagen, deren Urheberin oder Hochladende sie ist'
);
select throws_ok(
  $$ insert into public.unterlagen (titel, urheber_name, einverstaendnis, einverstaendnis_fassung, pfad, dateiname, hochgeladen_von)
     values ('Für jemand anderen', 'X Y', true, '2026-12', '00000000-0000-4000-8000-000000000002/unterlagen/x.pdf', 'x.pdf', '00000000-0000-4000-8000-000000000002') $$,
  '42501', null, 'Autorin: darf nur eigene Unterlagen anlegen (Urheberin = sie selbst)'
);
select throws_ok(
  $$ insert into public.unterlagen (titel, urheber_id, einverstaendnis, pfad, dateiname, hochgeladen_von)
     values ('Ohne Fassung', '00000000-0000-4000-8000-000000000002', true, '00000000-0000-4000-8000-000000000002/unterlagen/y.pdf', 'y.pdf', '00000000-0000-4000-8000-000000000002') $$,
  '42501', null, 'Autorin: Fassung des Einverständnisses ist Pflicht'
);
select throws_ok(
  $$ insert into public.unterlagen (titel, urheber_id, einverstaendnis, einverstaendnis_fassung, pfad, dateiname, hochgeladen_von)
     values ('Fremder Ordner', '00000000-0000-4000-8000-000000000002', true, '2026-12', '00000000-0000-4000-8000-000000000001/unterlagen/z.pdf', 'z.pdf', '00000000-0000-4000-8000-000000000002') $$,
  '42501', null, 'Autorin: Datei muss im eigenen Ordner liegen'
);
select throws_ok(
  $$ insert into public.unterlagen (titel, urheber_id, einverstaendnis, einverstaendnis_fassung, status, pfad, dateiname, hochgeladen_von)
     values ('Gleich übernommen', '00000000-0000-4000-8000-000000000002', true, '2026-12', 'uebernommen', '00000000-0000-4000-8000-000000000002/unterlagen/w.pdf', 'w.pdf', '00000000-0000-4000-8000-000000000002') $$,
  '42501', null, 'Autorin: neue Unterlagen sind immer offen'
);
update public.unterlagen set status = 'verworfen';

select pg_temp.als('00000000-0000-4000-8000-000000000003');
select is((select count(*)::int from public.unterlagen), 0, 'Nutzer: sieht keine Unterlagen');
select throws_ok(
  $$ insert into public.unterlagen (titel, urheber_id, einverstaendnis, einverstaendnis_fassung, pfad, dateiname, hochgeladen_von)
     values ('Nutzer', '00000000-0000-4000-8000-000000000003', true, '2026-12', '00000000-0000-4000-8000-000000000003/unterlagen/n.pdf', 'n.pdf', '00000000-0000-4000-8000-000000000003') $$,
  '42501', null, 'Nutzer: darf keine Unterlagen anlegen'
);

select pg_temp.als('00000000-0000-4000-8000-000000000001');
select is((select count(*)::int from public.unterlagen), 3, 'Admin: sieht alle Unterlagen');

select pg_temp.system();
select is(
  (select count(*)::int from public.unterlagen where status = 'verworfen'), 0,
  'Autorin kann den Status nicht ändern (auch nicht bei eigenen)'
);
select is(
  (select file_size_limit from storage.buckets where id = 'privat'), 50::bigint * 1024 * 1024,
  'Privater Bucket nimmt Skripte bis 50 MB'
);

select * from finish();
rollback;
