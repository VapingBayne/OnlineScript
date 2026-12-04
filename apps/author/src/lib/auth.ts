/** Rollen, Bedingungen und Zugriffsregeln der Autoren-App (die eigentliche Prüfung macht RLS). */

export type Rolle = 'admin' | 'autor' | 'nutzer';

export interface Profil {
  id: string;
  anzeigename: string;
  rolle: Rolle;
  bedingungen_version: string | null;
  /** Schultypen, an denen die Lehrkraft unterrichtet (grenzt Auswahllisten ein; leer = alle) */
  schultypen: string[];
}

/** aktuelle Fassung der Nutzungsbedingungen für Autoren (bei Änderung erhöhen → erneute Zustimmung) */
export const BEDINGUNGEN_VERSION = '2026-12';

export const MIN_PASSWORT_LAENGE = 10;

/** Seiten ohne Anmeldung */
const OEFFENTLICH = ['/anmelden', '/registrieren', '/passwort-vergessen', '/auth/'];

export function istOeffentlich(pfad: string): boolean {
  return OEFFENTLICH.some((p) => (p.endsWith('/') ? pfad.startsWith(p) : pfad === p || pfad === `${p}/`));
}

export const istAdmin = (p: Profil | null) => p?.rolle === 'admin';
export const istAutor = (p: Profil | null) => p?.rolle === 'admin' || p?.rolle === 'autor';

/** nur relative Ziele innerhalb der App zulassen (kein offener Redirect) */
export function sicheresZiel(ziel: string | null | undefined, standard = '/'): string {
  if (!ziel || !ziel.startsWith('/') || ziel.startsWith('//') || ziel.includes('\\')) return standard;
  return ziel;
}

/** verständliche deutsche Meldungen für häufige Fehler des Auth-Servers */
export function authFehler(meldung: string | undefined, code?: string): string {
  switch (code) {
    case 'invalid_credentials':
      return 'E-Mail oder Passwort ist falsch.';
    case 'email_not_confirmed':
      return 'Bitte zuerst die E-Mail-Adresse über den Link in der Bestätigungsmail bestätigen.';
    case 'user_already_exists':
    case 'email_exists':
      return 'Mit dieser E-Mail-Adresse gibt es schon ein Konto. Bitte anmelden oder das Passwort zurücksetzen.';
    case 'weak_password':
      return `Das Passwort ist zu schwach (mindestens ${MIN_PASSWORT_LAENGE} Zeichen).`;
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Zu viele Versuche. Bitte ein paar Minuten warten und es dann erneut versuchen.';
    case 'same_password':
      return 'Das neue Passwort muss sich vom bisherigen unterscheiden.';
  }
  return meldung ? `Das hat nicht geklappt: ${meldung}` : 'Das hat nicht geklappt. Bitte erneut versuchen.';
}
