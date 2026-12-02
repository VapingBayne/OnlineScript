-- =============================================================================
-- Testdaten für die LOKALE Entwicklung (npm run db:reset). Nie auf dem Server einspielen.
-- Stammdaten (Schultypen, Fächer) entsprechen packages/core/src/schemas/metadaten.ts.
-- =============================================================================

-- ----------------------------------------------------------------- Schultypen (Österreich)
insert into public.schultypen (slug, titel, land, schulstufe_von, schulstufe_bis, reihenfolge) values
  ('volksschule', 'Volksschule', 'AT', 1, 4, 1),
  ('mittelschule', 'Mittelschule', 'AT', 5, 8, 2),
  ('ahs-unterstufe', 'AHS-Unterstufe', 'AT', 5, 8, 3),
  ('ahs-oberstufe', 'AHS-Oberstufe', 'AT', 9, 12, 4),
  ('polytechnische-schule', 'Polytechnische Schule', 'AT', 9, 9, 5),
  ('berufsschule', 'Berufsschule', 'AT', 10, 13, 6),
  ('fachschule', 'Fachschule (BMS)', 'AT', 9, 12, 7),
  ('htl', 'HTL', 'AT', 9, 13, 8),
  ('hak', 'HAK', 'AT', 9, 13, 9),
  ('hlw', 'HLW / HUM', 'AT', 9, 13, 10),
  ('bafep', 'BAfEP', 'AT', 9, 13, 11);

-- ----------------------------------------------------------------- Fächer
insert into public.faecher (slug, titel, farbe, reihenfolge) values
  ('maschinenelemente', 'Maschinenelemente', '#b45309', 1),
  ('angewandte-informatik', 'Angewandte Informatik', '#047857', 2),
  ('technische-mechanik', 'Technische Mechanik und Berechnung', '#1d4ed8', 3),
  ('deutsch', 'Deutsch', '#be123c', 10),
  ('mathematik', 'Mathematik', '#4338ca', 11),
  ('sachunterricht', 'Sachunterricht', '#15803d', 12),
  ('englisch', 'Englisch', '#0e7490', 13),
  ('musik', 'Musik', '#a21caf', 14),
  ('kunst-und-gestaltung', 'Kunst und Gestaltung', '#c2410c', 15),
  ('technik-und-design', 'Technik und Design', '#57534e', 16),
  ('bewegung-und-sport', 'Bewegung und Sport', '#0369a1', 17);

-- ----------------------------------------------------------------- Testkonten (nur lokal!)
-- admin@lokal.test / lokal-admin   ·   autorin@lokal.test / lokal-autorin   ·   nutzer@lokal.test / lokal-nutzer
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
   'admin@lokal.test', crypt('lokal-admin', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"anzeigename":"Admin (lokal)"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated',
   'autorin@lokal.test', crypt('lokal-autorin', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"anzeigename":"Autorin (lokal)"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated',
   'nutzer@lokal.test', crypt('lokal-nutzer', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"anzeigename":"Nutzer (lokal)"}', now(), now(), '', '', '', '');

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text, 'email',
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), now(), now(), now()
  from auth.users u
 where u.email like '%@lokal.test';

-- Profile werden vom Trigger angelegt; hier Rollen und Zustimmung setzen (seed läuft als Superuser)
update public.profile set rolle = 'admin', bedingungen_version = '2026-12', bedingungen_akzeptiert_am = now()
 where id = '00000000-0000-4000-8000-000000000001';
update public.profile set rolle = 'autor', bedingungen_version = '2026-12', bedingungen_akzeptiert_am = now()
 where id = '00000000-0000-4000-8000-000000000002';
