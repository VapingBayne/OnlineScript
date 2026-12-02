-- Eigentümer sehen ihre Bausteine/Aufgaben direkt (ohne Hilfsfunktion).
--
-- Grund: Beim Anlegen mit RETURNING (insert … select) prüft Postgres die Lese-Regel für die
-- neue Zeile. darf_*_bearbeiten() ist STABLE und sieht die gerade eingefügte Zeile noch nicht
-- → „new row violates row-level security policy“. Der direkte Vergleich mit eigentuemer_id
-- funktioniert auch für die neue Zeile.

drop policy "Bausteine lesen" on public.bausteine;
create policy "Bausteine lesen" on public.bausteine for select to authenticated
  using (
    eigentuemer_id = (select auth.uid())
    or status = 'freigegeben'
    or veroeffentlichte_version_id is not null
    or public.darf_baustein_bearbeiten(id)
  );

drop policy "Aufgaben lesen" on public.aufgaben;
create policy "Aufgaben lesen" on public.aufgaben for select to authenticated
  using (
    eigentuemer_id = (select auth.uid())
    or status = 'freigegeben'
    or veroeffentlichte_version_id is not null
    or public.darf_aufgabe_bearbeiten(id)
  );
