-- =============================================================================
-- Tests der Zugriffsregeln für Unterlagen (PDFs von Kolleg:innen, nur Admin).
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

-- ----------------------------------------------------------------- Autorin und Nutzer
select pg_temp.als('00000000-0000-4000-8000-000000000002');
select is((select count(*)::int from public.unterlagen), 0, 'Autorin: sieht keine Unterlagen (auch nicht die eigenen)');
select throws_ok(
  $$ insert into public.unterlagen (titel, urheber_name, einverstaendnis, pfad, dateiname, hochgeladen_von)
     values ('Fremd', 'X Y', true, '00000000-0000-4000-8000-000000000002/unterlagen/x.pdf', 'x.pdf', '00000000-0000-4000-8000-000000000002') $$,
  '42501', null, 'Autorin: darf keine Unterlagen anlegen'
);
update public.unterlagen set status = 'verworfen';

select pg_temp.als('00000000-0000-4000-8000-000000000003');
select is((select count(*)::int from public.unterlagen), 0, 'Nutzer: sieht keine Unterlagen');

select pg_temp.system();
select is(
  (select status from public.unterlagen where id = '40000000-0000-4000-8000-000000000001'), 'in_arbeit',
  'Autorin kann den Status nicht ändern'
);
select is(
  (select file_size_limit from storage.buckets where id = 'privat'), 50::bigint * 1024 * 1024,
  'Privater Bucket nimmt Skripte bis 50 MB'
);

select * from finish();
rollback;
