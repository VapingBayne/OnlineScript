-- Der Admin veröffentlicht bei der Freigabe Dateien in den Bucket „oeffentlich“ (Upload mit upsert).
-- Dafür braucht die Storage-API auch ein Leserecht auf die Objekte des Buckets.
-- (Lesen über die öffentliche URL ist ohnehin für alle möglich; das Auflisten bleibt dem Admin vorbehalten.)
create policy "Öffentlich: Admin liest" on storage.objects for select to authenticated
  using (bucket_id = 'oeffentlich' and public.ist_admin());
