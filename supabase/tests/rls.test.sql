-- =============================================================================
-- Tests der Zugriffsregeln (RLS) und des Freigabe-Ablaufs.
-- Ausführen: npm run supabase -- test db   (läuft in einer Transaktion, ändert nichts dauerhaft)
-- Testkonten aus seed.sql: Admin …001, Autorin …002, Nutzer …003
-- =============================================================================
begin;
select no_plan();

-- Hilfsfunktionen: als bestimmter Benutzer handeln
create function pg_temp.als(p_id uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;
create function pg_temp.anonym() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
end;
$$;
create function pg_temp.system() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
end;
$$;

-- ----------------------------------------------------------------- anonym
select pg_temp.anonym();
select is((select count(*)::int from public.schultypen), 11, 'Anonym: Schultypen lesbar');
select is((select count(*)::int from public.faecher), 11, 'Anonym: Fächer lesbar');
select is((select count(*)::int from public.profile), 0, 'Anonym: keine Profile sichtbar');
select throws_ok(
  $$ insert into public.bausteine (slug, titel, eigentuemer_id) values ('x', 'X', '00000000-0000-4000-8000-000000000002') $$,
  '42501', null, 'Anonym: darf keine Bausteine anlegen'
);

-- ----------------------------------------------------------------- Nutzer (kein Autor)
select pg_temp.als('00000000-0000-4000-8000-000000000003');
select throws_ok(
  $$ insert into public.bausteine (slug, titel, eigentuemer_id) values ('nutzer-test', 'Test', '00000000-0000-4000-8000-000000000003') $$,
  '42501', null, 'Nutzer: darf keine Bausteine anlegen'
);
select throws_ok(
  $$ update public.profile set rolle = 'admin' where id = '00000000-0000-4000-8000-000000000003' $$,
  '42501', 'Nur ein Admin darf Rollen ändern.', 'Nutzer: kann sich nicht selbst zum Admin machen'
);
select lives_ok(
  $$ update public.profile set anzeigename = 'Neuer Name' where id = '00000000-0000-4000-8000-000000000003' $$,
  'Nutzer: darf den eigenen Anzeigenamen ändern'
);
select throws_ok(
  $$ update public.profile set bedingungen_akzeptiert_am = now() where id = '00000000-0000-4000-8000-000000000003' $$,
  '42501', null, 'Nutzer: Zustimmung nur über akzeptiere_bedingungen()'
);

-- ----------------------------------------------------------------- Autorin: Baustein anlegen und bearbeiten
select pg_temp.als('00000000-0000-4000-8000-000000000002');
select lives_ok(
  $$ insert into public.bausteine (id, slug, titel, fach, schulstufen, schultypen, eigentuemer_id)
     values ('10000000-0000-4000-8000-000000000001', 'einfeldtraeger', 'Einfeldträger', 'technische-mechanik',
             '{9}', '{htl}', '00000000-0000-4000-8000-000000000002') $$,
  'Autorin: legt einen Baustein an'
);
select throws_ok(
  $$ insert into public.bausteine (slug, titel, schultypen, eigentuemer_id)
     values ('falsch', 'Falsch', '{gibtsnicht}', '00000000-0000-4000-8000-000000000002') $$,
  '23503', null, 'Unbekannter Schultyp wird abgelehnt'
);
select throws_ok(
  $$ insert into public.bausteine (slug, titel, schulstufen, eigentuemer_id)
     values ('falsch2', 'Falsch', '{14}', '00000000-0000-4000-8000-000000000002') $$,
  '23514', null, 'Schulstufe 14 wird abgelehnt'
);
select lives_ok(
  $$ insert into public.baustein_versionen (id, baustein_id, bloecke, autor_id)
     values ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
             '[{"id":"t1","typ":"text","markdown":"Version 1"}]', '00000000-0000-4000-8000-000000000002') $$,
  'Autorin: speichert Version 1'
);
select is(
  (select aktuelle_version_id from public.bausteine where id = '10000000-0000-4000-8000-000000000001'),
  '20000000-0000-4000-8000-000000000001'::uuid, 'Neue Version wird aktuelle Version'
);
select is(
  (select nummer from public.baustein_versionen where id = '20000000-0000-4000-8000-000000000001'), 1,
  'Versionen werden fortlaufend nummeriert'
);
select throws_ok(
  $$ update public.bausteine set status = 'freigegeben' where id = '10000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'Autorin: kann nicht selbst freigeben (Status)'
);
select throws_ok(
  $$ update public.bausteine set veroeffentlichte_version_id = aktuelle_version_id where id = '10000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'Autorin: kann nicht selbst veröffentlichen'
);
select throws_ok(
  $$ select public.inhalt_freigeben('baustein', '10000000-0000-4000-8000-000000000001') $$,
  '42501', null, 'Autorin: inhalt_freigeben() verweigert'
);
select lives_ok(
  $$ select public.inhalt_einreichen('baustein', '10000000-0000-4000-8000-000000000001', 'Bitte prüfen') $$,
  'Autorin: reicht zur Prüfung ein'
);
select is(
  (select status::text from public.bausteine where id = '10000000-0000-4000-8000-000000000001'), 'eingereicht',
  'Status ist eingereicht'
);

-- ----------------------------------------------------------------- Nutzer sieht keine Entwürfe
select pg_temp.als('00000000-0000-4000-8000-000000000003');
select is((select count(*)::int from public.bausteine), 0, 'Nutzer: sieht eingereichten Baustein nicht');
select is((select count(*)::int from public.baustein_versionen), 0, 'Nutzer: sieht keine Entwurfsversionen');

-- ----------------------------------------------------------------- Admin gibt frei
select pg_temp.als('00000000-0000-4000-8000-000000000001');
select lives_ok(
  $$ select public.inhalt_freigeben('baustein', '10000000-0000-4000-8000-000000000001', 'Passt') $$,
  'Admin: gibt frei'
);
select is(
  (select veroeffentlichte_version_id from public.bausteine where id = '10000000-0000-4000-8000-000000000001'),
  '20000000-0000-4000-8000-000000000001'::uuid, 'Freigegebene Version ist veröffentlicht'
);
select is(
  (select count(*)::int from public.freigabe_protokoll where objekt_id = '10000000-0000-4000-8000-000000000001'), 2,
  'Protokoll enthält Einreichen und Freigabe'
);

-- ----------------------------------------------------------------- Nutzer sieht nur die veröffentlichte Version
select pg_temp.als('00000000-0000-4000-8000-000000000003');
select is((select count(*)::int from public.bausteine), 1, 'Nutzer: sieht freigegebenen Baustein');

select pg_temp.als('00000000-0000-4000-8000-000000000002');
select lives_ok(
  $$ insert into public.baustein_versionen (id, baustein_id, bloecke, autor_id)
     values ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001',
             '[{"id":"t1","typ":"text","markdown":"Version 2"}]', '00000000-0000-4000-8000-000000000002') $$,
  'Autorin: überarbeitet den freigegebenen Baustein'
);
select is(
  (select status::text from public.bausteine where id = '10000000-0000-4000-8000-000000000001'), 'entwurf',
  'Überarbeitung geht zurück in den Entwurf'
);
select is(
  (select veroeffentlichte_version_id from public.bausteine where id = '10000000-0000-4000-8000-000000000001'),
  '20000000-0000-4000-8000-000000000001'::uuid, 'Live bleibt die freigegebene Version 1'
);

select pg_temp.als('00000000-0000-4000-8000-000000000003');
select results_eq(
  $$ select nummer from public.baustein_versionen $$, $$ values (1) $$,
  'Nutzer: sieht nur die veröffentlichte Version 1, nicht den neuen Entwurf'
);
-- ohne update-Policy betrifft ein UPDATE 0 Zeilen (kein Fehler) → danach Inhalt prüfen
update public.baustein_versionen set bloecke = '[]';
select pg_temp.als('00000000-0000-4000-8000-000000000002');
update public.baustein_versionen set bloecke = '[]';
select pg_temp.system();
select is(
  (select count(*)::int from public.baustein_versionen where bloecke = '[]'::jsonb), 0,
  'Versionen sind unveränderlich (auch für die Autorin)'
);

-- ----------------------------------------------------------------- Kurse
select pg_temp.als('00000000-0000-4000-8000-000000000002');
select lives_ok(
  $$ insert into public.kurse (id, slug, titel, eigentuemer_id)
     values ('30000000-0000-4000-8000-000000000001', 'mein-kurs', 'Mein Kurs', '00000000-0000-4000-8000-000000000002');
     insert into public.kurs_abschnitte (id, kurs_id, nummer, slug, titel)
     values ('31000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 1, 'statik', 'Statik');
     insert into public.kurs_eintraege (abschnitt_id, baustein_id, nummer)
     values ('31000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 1) $$,
  'Autorin: stellt einen privaten Kurs aus einem freigegebenen Baustein zusammen'
);
select throws_ok(
  $$ update public.kurse set offiziell = true where id = '30000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'Autorin: kann Kurs nicht offiziell machen'
);
select throws_ok(
  $$ update public.kurse set sichtbarkeit = 'oeffentlich' where id = '30000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'Autorin: kann Kurs nicht selbst öffentlich schalten'
);

select pg_temp.als('00000000-0000-4000-8000-000000000003');
select is((select count(*)::int from public.kurse), 0, 'Nutzer: sieht fremden privaten Kurs nicht');

-- ----------------------------------------------------------------- Medien
select pg_temp.als('00000000-0000-4000-8000-000000000002');
select throws_ok(
  $$ insert into public.medien (bucket, pfad, alt, rechte_bestaetigt, pruefen, hochgeladen_von)
     values ('oeffentlich', 'x.png', 'Skizze eines Trägers', true, true, '00000000-0000-4000-8000-000000000002') $$,
  '23514', null, 'pruefen-Bilder nie im öffentlichen Bucket'
);
select throws_ok(
  $$ insert into public.medien (bucket, pfad, alt, rechte_bestaetigt, hochgeladen_von)
     values ('privat', 'y.png', 'Skizze eines Trägers', false, '00000000-0000-4000-8000-000000000002') $$,
  '42501', null, 'Hochladen nur mit Bestätigung der Rechte (Policy greift vor der CHECK-Bedingung)'
);
select lives_ok(
  $$ insert into public.medien (bucket, pfad, alt, rechte_bestaetigt, hochgeladen_von)
     values ('privat', '00000000-0000-4000-8000-000000000002/z.png', 'Skizze eines Trägers', true, '00000000-0000-4000-8000-000000000002') $$,
  'Autorin: lädt mit Bestätigung hoch'
);
delete from public.medien;
select pg_temp.system();
select is((select count(*)::int from public.medien), 1, 'Medien lassen sich nicht hart löschen');

select pg_temp.als('00000000-0000-4000-8000-000000000003');
select throws_ok(
  $$ insert into public.medien (bucket, pfad, alt, rechte_bestaetigt, hochgeladen_von)
     values ('privat', 'n.png', 'Skizze eines Trägers', true, '00000000-0000-4000-8000-000000000003') $$,
  '42501', null, 'Nutzer: darf nichts hochladen'
);

-- ----------------------------------------------------------------- Sperren nach Meldung
select pg_temp.als('00000000-0000-4000-8000-000000000001');
select lives_ok(
  $$ select public.inhalt_sperren('baustein', '10000000-0000-4000-8000-000000000001', 'Meldung: Rechtsverletzung') $$,
  'Admin: sperrt den Baustein'
);
select pg_temp.als('00000000-0000-4000-8000-000000000003');
select is((select count(*)::int from public.bausteine), 0, 'Nutzer: gesperrter Baustein ist nicht mehr sichtbar');

select pg_temp.als('00000000-0000-4000-8000-000000000002');
select throws_ok(
  $$ update public.bausteine set status = 'entwurf' where id = '10000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'Autorin: kann eine Sperre nicht selbst aufheben'
);

-- ----------------------------------------------------------------- Anlegen mit RETURNING (Autoren-App)
select pg_temp.als('00000000-0000-4000-8000-000000000002');
select lives_ok(
  $$ insert into public.bausteine (slug, titel, eigentuemer_id)
     values ('returning-test', 'Anlegen mit Rückgabe', '00000000-0000-4000-8000-000000000002') returning id $$,
  'Autorin: neuer Baustein ist sofort lesbar (insert … returning)'
);
select lives_ok(
  $$ insert into public.aufgaben (slug, schwierigkeit, eigentuemer_id)
     values ('returning-test', 1, '00000000-0000-4000-8000-000000000002') returning id $$,
  'Autorin: neue Aufgabe ist sofort lesbar (insert … returning)'
);

select pg_temp.system();
select * from finish();
rollback;
