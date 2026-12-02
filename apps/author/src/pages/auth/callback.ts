/**
 * Ziel der Links aus E-Mails (Adresse bestätigen, Passwort zurücksetzen): tauscht den
 * Einmal-Code gegen eine Sitzung und leitet weiter.
 */
import type { APIRoute } from 'astro';
import { sicheresZiel } from '../../lib/auth';

export const GET: APIRoute = async ({ url, locals, redirect }) => {
  const code = url.searchParams.get('code');
  const ziel = sicheresZiel(url.searchParams.get('ziel'));
  if (!code) return redirect('/anmelden?hinweis=link');
  const { error } = await locals.db.auth.exchangeCodeForSession(code);
  if (error) return redirect('/anmelden?hinweis=link');
  return redirect(ziel);
};
