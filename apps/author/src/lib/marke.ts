/**
 * Name der Autoren-App im Kopf, im Seitentitel und auf der Anmeldeseite.
 * Je Instanz über AUTOR_APP_NAME einstellbar (z. B. eigener Name für die HTL-Instanz),
 * zur Laufzeit gelesen, damit dasselbe Docker-Image für mehrere Instanzen passt.
 */
export const APP_NAME: string =
  (process.env.AUTOR_APP_NAME || import.meta.env.AUTOR_APP_NAME || '').trim() || 'OnlineScript Studio';
