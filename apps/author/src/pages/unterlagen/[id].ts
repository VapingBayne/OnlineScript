/**
 * Liefert das PDF einer Unterlage aus – dem Admin und der Lehrkraft, die sie hochgeladen hat
 * (RLS auf „unterlagen“ und Storage entscheiden).
 */
import type { APIRoute } from 'astro';
import { istAutor } from '../../lib/auth';

export const GET: APIRoute = async ({ params, locals }) => {
  const { db, profil } = locals;
  if (!istAutor(profil)) return new Response('Nicht erlaubt', { status: 403 });
  const { data: u } = await db.from('unterlagen').select('pfad, dateiname').eq('id', params.id!).maybeSingle();
  if (!u) return new Response('Nicht gefunden', { status: 404 });

  const { data } = await db.storage.from('privat').download(u.pfad);
  if (!data) return new Response('Nicht gefunden', { status: 404 });

  return new Response(data, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${u.dateiname.replace(/"/g, '')}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
