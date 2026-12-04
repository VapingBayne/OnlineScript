-- =============================================================================
-- Tests der Zugriffsregeln für Skizzen und Skizzen-Ordner (Zeichen-Editor).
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

-- ----------------------------------------------------------------- Autorin
select pg_temp.als('00000000-0000-4000-8000-000000000002');
select lives_ok(
  $$ insert into public.skizzen_ordner (id, eigentuemer_id, name)
     values ('50000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'Mechanik') $$,
  'Autorin: legt einen Ordner an'
);
select lives_ok(
  $$ insert into public.skizzen_ordner (id, eigentuemer_id, eltern_id, name)
     values ('50000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', '50000000-0000-4000-8000-000000000001', 'Statik') $$,
  'Autorin: legt einen Unterordner an'
);
select throws_ok(
  $$ insert into public.skizzen_ordner (eigentuemer_id, name) values ('00000000-0000-4000-8000-000000000002', 'Mechanik') $$,
  '23505', null, 'Gleicher Name auf derselben Ebene ist nicht erlaubt'
);
select throws_ok(
  $$ update public.skizzen_ordner set eltern_id = '50000000-0000-4000-8000-000000000002'
     where id = '50000000-0000-4000-8000-000000000001' $$,
  '23514', null, 'Ein Ordner kann nicht in seinen eigenen Unterordner verschoben werden'
);
select lives_ok(
  $$ insert into public.skizzen (id, eigentuemer_id, ordner_id, titel)
     values ('51000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', '50000000-0000-4000-8000-000000000002', 'Balken') $$,
  'Autorin: legt eine Skizze im Ordner an'
);
select throws_ok(
  $$ insert into public.skizzen (eigentuemer_id, titel) values ('00000000-0000-4000-8000-000000000001', 'Fremd') $$,
  '42501', null, 'Autorin: kann keine Skizze für andere anlegen'
);
select throws_ok(
  $$ delete from public.skizzen_ordner where id = '50000000-0000-4000-8000-000000000001' $$,
  '23503', null, 'Ordner mit Unterordnern lässt sich nicht löschen'
);

-- ----------------------------------------------------------------- Admin: eigene Ordner, fremde nur lesen
select pg_temp.als('00000000-0000-4000-8000-000000000001');
select is((select count(*)::int from public.skizzen where id = '51000000-0000-4000-8000-000000000001'), 1, 'Admin: sieht die Skizze der Autorin');
select throws_ok(
  $$ insert into public.skizzen (eigentuemer_id, ordner_id, titel)
     values ('00000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', 'In fremdem Ordner') $$,
  '42501', null, 'Admin: kann keine Skizze in einen fremden Ordner legen'
);
update public.skizzen set titel = 'Geändert vom Admin' where id = '51000000-0000-4000-8000-000000000001';
select is(
  (select titel from public.skizzen where id = '51000000-0000-4000-8000-000000000001'), 'Balken',
  'Admin: ändert fremde Skizzen nicht (nur der Eigentümer)'
);

-- ----------------------------------------------------------------- Nutzer (kein Autor)
select pg_temp.als('00000000-0000-4000-8000-000000000003');
select is((select count(*)::int from public.skizzen), 0, 'Nutzer: sieht keine Skizzen');
select is((select count(*)::int from public.skizzen_ordner), 0, 'Nutzer: sieht keine Ordner');
select throws_ok(
  $$ insert into public.skizzen_ordner (eigentuemer_id, name) values ('00000000-0000-4000-8000-000000000003', 'X') $$,
  '42501', null, 'Nutzer: darf keine Ordner anlegen'
);

select * from finish();
rollback;
