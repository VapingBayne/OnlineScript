/// <reference types="astro/client" />

type Db = import('./lib/supabase').Db;
type Profil = import('./lib/auth').Profil;

declare namespace App {
  interface Locals {
    db: Db;
    /** angemeldeter Benutzer (geprüft beim Auth-Server), sonst null */
    benutzer: { id: string; email: string } | null;
    profil: Profil | null;
  }
}
