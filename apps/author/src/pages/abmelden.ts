import type { APIRoute } from 'astro';

export const POST: APIRoute = async ({ locals, redirect }) => {
  await locals.db.auth.signOut();
  return redirect('/anmelden?hinweis=abgemeldet');
};
