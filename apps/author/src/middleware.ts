/**
 * Läuft vor jeder Seite: Sitzung aus den Cookies lesen, Benutzer beim Auth-Server prüfen,
 * Profil laden und den Zugang regeln.
 *
 * - nicht angemeldet → /anmelden
 * - Nutzungsbedingungen noch nicht (in der aktuellen Fassung) akzeptiert → /bedingungen
 * - Konto noch nicht als Autor freigeschaltet → /freischaltung
 */
import { defineMiddleware } from 'astro:middleware';
import { benutzerClient } from './lib/supabase';
import { BEDINGUNGEN_VERSION, istAutor, istOeffentlich, type Profil } from './lib/auth';

export const onRequest = defineMiddleware(async (ctx, next) => {
  const pfad = ctx.url.pathname;
  const db = benutzerClient(ctx.request, ctx.cookies);
  ctx.locals.db = db;
  ctx.locals.benutzer = null;
  ctx.locals.profil = null;

  // getUser() fragt den Auth-Server (nicht nur das Cookie) – sicher für Zugriffsentscheidungen
  const { data } = await db.auth.getUser();
  if (data.user) {
    ctx.locals.benutzer = { id: data.user.id, email: data.user.email ?? '' };
    const { data: profil } = await db
      .from('profile')
      .select('id, anzeigename, rolle, bedingungen_version, schultypen')
      .eq('id', data.user.id)
      .single();
    ctx.locals.profil = (profil as Profil | null) ?? null;
  }

  if (istOeffentlich(pfad)) return next();

  const zurueck = encodeURIComponent(pfad + ctx.url.search);
  if (!ctx.locals.benutzer) return ctx.redirect(`/anmelden?ziel=${zurueck}`);

  const profil = ctx.locals.profil;
  const frei = ['/abmelden', '/bedingungen', '/freischaltung', '/konto', '/passwort-neu'];
  if (frei.includes(pfad)) return next();
  if (!profil || profil.bedingungen_version !== BEDINGUNGEN_VERSION) {
    return ctx.redirect(`/bedingungen?ziel=${zurueck}`);
  }
  if (!istAutor(profil)) return ctx.redirect('/freischaltung');

  const antwort = await next();
  // persönliche Seiten nie zwischenspeichern
  antwort.headers.set('Cache-Control', 'private, no-store');
  return antwort;
});
