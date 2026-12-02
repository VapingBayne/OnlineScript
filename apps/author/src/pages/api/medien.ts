/** Hochladen aus dem Editor (Abbildung, Download): multipart/form-data → neues Medium als JSON */
import type { APIRoute } from 'astro';
import { hochladen, uploadPruefen } from '../../lib/medien';
import { json } from '../../lib/pruefen';

export const POST: APIRoute = async ({ request, locals }) => {
  const form = await request.formData();
  const daten = {
    datei: form.get('datei') as File,
    alt: String(form.get('alt') ?? ''),
    urheber: String(form.get('urheber') ?? ''),
    rechteBestaetigt: form.get('rechte') === 'ja',
    pruefen: form.get('pruefen') === 'ja',
  };
  const fehler = uploadPruefen(daten);
  if (fehler) return json({ fehler }, 422);
  try {
    return json({ medium: await hochladen(locals.db, locals.benutzer!.id, daten) });
  } catch (e) {
    return json({ fehler: (e as Error).message }, 500);
  }
};
