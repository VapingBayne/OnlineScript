/**
 * Supabase-Zugriff der Autoren-App.
 *
 * - `benutzerClient`: mit der Sitzung des angemeldeten Lehrers (Cookies). Alle Lese- und
 *   Schreibzugriffe laufen darüber, die Datenbank prüft die Rechte (RLS).
 * - `dienstClient`: mit dem geheimen Schlüssel, NUR serverseitig und nur für Dinge, die RLS
 *   bewusst nicht erlaubt (z. B. E-Mail-Adressen der Benutzer für den Admin). Nie im Browser.
 */
import { createServerClient, parseCookieHeader } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AstroCookies } from 'astro';
import type { Database } from '@core/lib/database.types';

export type Db = SupabaseClient<Database>;

function umgebung(name: string): string {
  const wert = import.meta.env[name] ?? process.env[name];
  if (!wert) throw new Error(`Umgebungsvariable ${name} fehlt (siehe .env.example).`);
  return wert;
}

export const supabaseUrl = () => umgebung('PUBLIC_SUPABASE_URL');

export function benutzerClient(request: Request, cookies: AstroCookies): Db {
  return createServerClient<Database>(supabaseUrl(), umgebung('PUBLIC_SUPABASE_PUBLISHABLE_KEY'), {
    cookies: {
      getAll: () =>
        parseCookieHeader(request.headers.get('cookie') ?? '').map((c) => ({ name: c.name, value: c.value ?? '' })),
      setAll: (liste) => {
        for (const { name, value, options } of liste) {
          cookies.set(name, value, { ...options, path: '/', httpOnly: true, sameSite: 'lax' });
        }
      },
    },
  });
}

let dienst: Db | undefined;
export function dienstClient(): Db {
  dienst ??= createClient<Database>(supabaseUrl(), umgebung('SUPABASE_SECRET_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return dienst;
}
