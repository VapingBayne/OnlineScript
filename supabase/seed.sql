-- =============================================================================
-- Testdaten für die LOKALE Entwicklung (npm run db:reset). Nie auf dem Server einspielen.
-- Stammdaten (Schultypen, Fächer) kommen aus der Migration „stammdaten“.
-- =============================================================================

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
