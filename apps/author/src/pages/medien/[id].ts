/**
 * Liefert eine Mediendatei aus – mit den Rechten des angemeldeten Benutzers (RLS):
 * eigene Uploads, veröffentlichte Dateien, für den Admin alles.
 */
import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ params, locals }) => {
  const { db } = locals;
  const { data: m } = await db.from('medien').select('bucket, pfad, mime_typ').eq('id', params.id!).maybeSingle();
  if (!m) return new Response('Nicht gefunden', { status: 404 });

  let inhalt: Blob | null = null;
  if (m.bucket === 'oeffentlich') {
    const antwort = await fetch(db.storage.from('oeffentlich').getPublicUrl(m.pfad).data.publicUrl);
    if (antwort.ok) inhalt = await antwort.blob();
  } else {
    const { data } = await db.storage.from('privat').download(m.pfad);
    inhalt = data;
  }
  if (!inhalt) return new Response('Nicht gefunden', { status: 404 });

  return new Response(inhalt, {
    headers: {
      'Content-Type': m.mime_typ ?? 'application/octet-stream',
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
      // hochgeladene SVGs dürfen beim direkten Öffnen keine Skripte ausführen
      'Content-Security-Policy': "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
    },
  });
};
