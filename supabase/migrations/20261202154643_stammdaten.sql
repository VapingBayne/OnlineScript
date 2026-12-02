-- =============================================================================
-- Stammdaten (lokal UND auf dem Server): Schultypen Österreich und vorbelegte Fächer.
-- Entspricht packages/core/src/schemas/metadaten.ts. Weitere Einträge über den Admin.
-- =============================================================================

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
  ('bafep', 'BAfEP', 'AT', 9, 13, 11)
on conflict (slug) do nothing;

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
  ('bewegung-und-sport', 'Bewegung und Sport', '#0369a1', 17)
on conflict (slug) do nothing;
