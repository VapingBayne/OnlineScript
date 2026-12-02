/**
 * Freigabe durch den Admin: Medien veröffentlichen, Inhalt freigeben, Neubau der Lernseite anstoßen.
 */
import type { Db } from './supabase';
import { ERLAUBTE_TYPEN } from './medien';

/**
 * Kopiert Medien aus dem privaten in den öffentlichen Bucket (nur ohne „pruefen“).
 * Gibt die Liste der nicht veröffentlichten pruefen-Medien zurück.
 */
export async function medienVeroeffentlichen(db: Db, ids: string[]): Promise<{ veroeffentlicht: number; pruefen: number }> {
  if (ids.length === 0) return { veroeffentlicht: 0, pruefen: 0 };
  const { data: medien, error } = await db.from('medien').select('id, bucket, pfad, mime_typ, pruefen').in('id', [...new Set(ids)]);
  if (error) throw new Error(`Medien laden: ${error.message}`);
  let veroeffentlicht = 0;
  let pruefen = 0;
  for (const m of medien ?? []) {
    if (m.pruefen) {
      pruefen++;
      continue;
    }
    if (m.bucket === 'oeffentlich') continue;
    const { data: datei, error: e1 } = await db.storage.from('privat').download(m.pfad);
    if (e1 || !datei) throw new Error(`Datei ${m.id} laden: ${e1?.message ?? 'nicht gefunden'}`);
    const endung = ERLAUBTE_TYPEN[m.mime_typ ?? ''] ?? m.pfad.slice(m.pfad.lastIndexOf('.'));
    const ziel = `m/${m.id}${endung}`;
    const { error: e2 } = await db.storage
      .from('oeffentlich')
      .upload(ziel, datei, { contentType: m.mime_typ ?? undefined, upsert: true });
    if (e2) throw new Error(`Datei ${m.id} veröffentlichen: ${e2.message}`);
    const { error: e3 } = await db.from('medien').update({ bucket: 'oeffentlich', pfad: ziel }).eq('id', m.id);
    if (e3) throw new Error(`Medium ${m.id} umstellen: ${e3.message}`);
    veroeffentlicht++;
  }
  return { veroeffentlicht, pruefen };
}

/**
 * Stößt den Neubau der Lernseite an (Build-Dienst auf dem eigenen Server, siehe deploy/).
 * Ohne BUILD_HOOK_URL passiert nichts – lokal baut man selbst.
 */
export async function neubauAnstossen(grund: string): Promise<string> {
  const url = import.meta.env.BUILD_HOOK_URL ?? process.env.BUILD_HOOK_URL;
  if (!url) return 'Kein Build-Dienst eingerichtet (BUILD_HOOK_URL). Lokal: npm run build mit INHALTE_QUELLE=datenbank.';
  const token = import.meta.env.BUILD_HOOK_TOKEN ?? process.env.BUILD_HOOK_TOKEN;
  try {
    const antwort = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ grund }),
      signal: AbortSignal.timeout(10_000),
    });
    return antwort.ok
      ? 'Die Lernseite wird neu gebaut – in ein bis zwei Minuten ist der Inhalt online.'
      : `Build-Dienst antwortet mit Fehler ${antwort.status}. Bitte später erneut auslösen.`;
  } catch (e) {
    return `Build-Dienst nicht erreichbar: ${(e as Error).message}`;
  }
}
