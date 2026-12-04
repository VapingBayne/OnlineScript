// Automatisch erzeugt mit `npm run db:typen` – nicht von Hand ändern.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "arbeitsblaetter": {
                  Row: {
                    "eigentuemer_id": string,"erstellt_am": string,"geaendert_am": string,"id": string,"titel": string
                  }
                  ComputedFields: never
                  Insert: {
                    "eigentuemer_id": string,"erstellt_am"?: string,"geaendert_am"?: string,"id"?: string,"titel": string
                  }
                  Update: {
                    "eigentuemer_id"?: string,"erstellt_am"?: string,"geaendert_am"?: string,"id"?: string,"titel"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "arbeitsblaetter_eigentuemer_id_fkey"
      columns: ["eigentuemer_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"arbeitsblatt_aufgaben": {
                  Row: {
                    "arbeitsblatt_id": string,"aufgabe_id": string,"nummer": number
                  }
                  ComputedFields: never
                  Insert: {
                    "arbeitsblatt_id": string,"aufgabe_id": string,"nummer": number
                  }
                  Update: {
                    "arbeitsblatt_id"?: string,"aufgabe_id"?: string,"nummer"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "arbeitsblatt_aufgaben_arbeitsblatt_id_fkey"
      columns: ["arbeitsblatt_id"]
isOneToOne: false
      referencedRelation: "arbeitsblaetter"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "arbeitsblatt_aufgaben_aufgabe_id_fkey"
      columns: ["aufgabe_id"]
isOneToOne: false
      referencedRelation: "aufgaben"
      referencedColumns: ["id"]
    }
                  ]
                },"aufgabe_versionen": {
                  Row: {
                    "aufgabe_id": string,"autor_id": string,"erstellt_am": string,"id": string,"inhalt": NonNullable<Json>,"kommentar": string | null,"nummer": number
                  }
                  ComputedFields: never
                  Insert: {
                    "aufgabe_id": string,"autor_id": string,"erstellt_am"?: string,"id"?: string,"inhalt": NonNullable<Json>,"kommentar"?: string | null,"nummer": number
                  }
                  Update: {
                    "aufgabe_id"?: string,"autor_id"?: string,"erstellt_am"?: string,"id"?: string,"inhalt"?: NonNullable<Json>,"kommentar"?: string | null,"nummer"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "aufgabe_versionen_aufgabe_id_fkey"
      columns: ["aufgabe_id"]
isOneToOne: false
      referencedRelation: "aufgaben"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "aufgabe_versionen_autor_id_fkey"
      columns: ["autor_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"aufgaben": {
                  Row: {
                    "aktuelle_version_id": string | null,"baustein_id": string | null,"eigentuemer_id": string,"erstellt_am": string,"fach": string | null,"geaendert_am": string,"id": string,"lehrplanbezug": string | null,"nummer": number | null,"quelle": string | null,"schlagworte": (string)[],"schulstufen": (number)[],"schultypen": (string)[],"schwierigkeit": number,"slug": string,"status": Database["public"]['Enums']["inhalt_status"],"veroeffentlichte_version_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "aktuelle_version_id"?: string | null,"baustein_id"?: string | null,"eigentuemer_id": string,"erstellt_am"?: string,"fach"?: string | null,"geaendert_am"?: string,"id"?: string,"lehrplanbezug"?: string | null,"nummer"?: number | null,"quelle"?: string | null,"schlagworte"?: (string)[],"schulstufen"?: (number)[],"schultypen"?: (string)[],"schwierigkeit": number,"slug": string,"status"?: Database["public"]['Enums']["inhalt_status"],"veroeffentlichte_version_id"?: string | null
                  }
                  Update: {
                    "aktuelle_version_id"?: string | null,"baustein_id"?: string | null,"eigentuemer_id"?: string,"erstellt_am"?: string,"fach"?: string | null,"geaendert_am"?: string,"id"?: string,"lehrplanbezug"?: string | null,"nummer"?: number | null,"quelle"?: string | null,"schlagworte"?: (string)[],"schulstufen"?: (number)[],"schultypen"?: (string)[],"schwierigkeit"?: number,"slug"?: string,"status"?: Database["public"]['Enums']["inhalt_status"],"veroeffentlichte_version_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "aufgaben_aktuelle_version_fk"
      columns: ["aktuelle_version_id"]
isOneToOne: false
      referencedRelation: "aufgabe_versionen"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "aufgaben_baustein_id_fkey"
      columns: ["baustein_id"]
isOneToOne: false
      referencedRelation: "bausteine"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "aufgaben_eigentuemer_id_fkey"
      columns: ["eigentuemer_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "aufgaben_fach_fkey"
      columns: ["fach"]
isOneToOne: false
      referencedRelation: "faecher"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "aufgaben_veroeffentlichte_version_fk"
      columns: ["veroeffentlichte_version_id"]
isOneToOne: false
      referencedRelation: "aufgabe_versionen"
      referencedColumns: ["id"]
    }
                  ]
                },"baustein_autoren": {
                  Row: {
                    "baustein_id": string,"profil_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "baustein_id": string,"profil_id": string
                  }
                  Update: {
                    "baustein_id"?: string,"profil_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "baustein_autoren_baustein_id_fkey"
      columns: ["baustein_id"]
isOneToOne: false
      referencedRelation: "bausteine"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "baustein_autoren_profil_id_fkey"
      columns: ["profil_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"baustein_versionen": {
                  Row: {
                    "autor_id": string,"baustein_id": string,"bloecke": NonNullable<Json>,"erstellt_am": string,"id": string,"kommentar": string | null,"nummer": number,"quiz": Json | null
                  }
                  ComputedFields: never
                  Insert: {
                    "autor_id": string,"baustein_id": string,"bloecke": NonNullable<Json>,"erstellt_am"?: string,"id"?: string,"kommentar"?: string | null,"nummer": number,"quiz"?: Json | null
                  }
                  Update: {
                    "autor_id"?: string,"baustein_id"?: string,"bloecke"?: NonNullable<Json>,"erstellt_am"?: string,"id"?: string,"kommentar"?: string | null,"nummer"?: number,"quiz"?: Json | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "baustein_versionen_autor_id_fkey"
      columns: ["autor_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "baustein_versionen_baustein_id_fkey"
      columns: ["baustein_id"]
isOneToOne: false
      referencedRelation: "bausteine"
      referencedColumns: ["id"]
    }
                  ]
                },"bausteine": {
                  Row: {
                    "aktuelle_version_id": string | null,"dauer_min": number | null,"eigentuemer_id": string,"erstellt_am": string,"fach": string | null,"geaendert_am": string,"id": string,"lehrplanbezug": string | null,"lernziele": (string)[],"quelle": string | null,"schlagworte": (string)[],"schulstufen": (number)[],"schultypen": (string)[],"schwierigkeit": number | null,"slug": string,"status": Database["public"]['Enums']["inhalt_status"],"titel": string,"veroeffentlichte_version_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "aktuelle_version_id"?: string | null,"dauer_min"?: number | null,"eigentuemer_id": string,"erstellt_am"?: string,"fach"?: string | null,"geaendert_am"?: string,"id"?: string,"lehrplanbezug"?: string | null,"lernziele"?: (string)[],"quelle"?: string | null,"schlagworte"?: (string)[],"schulstufen"?: (number)[],"schultypen"?: (string)[],"schwierigkeit"?: number | null,"slug": string,"status"?: Database["public"]['Enums']["inhalt_status"],"titel": string,"veroeffentlichte_version_id"?: string | null
                  }
                  Update: {
                    "aktuelle_version_id"?: string | null,"dauer_min"?: number | null,"eigentuemer_id"?: string,"erstellt_am"?: string,"fach"?: string | null,"geaendert_am"?: string,"id"?: string,"lehrplanbezug"?: string | null,"lernziele"?: (string)[],"quelle"?: string | null,"schlagworte"?: (string)[],"schulstufen"?: (number)[],"schultypen"?: (string)[],"schwierigkeit"?: number | null,"slug"?: string,"status"?: Database["public"]['Enums']["inhalt_status"],"titel"?: string,"veroeffentlichte_version_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "bausteine_aktuelle_version_fk"
      columns: ["aktuelle_version_id"]
isOneToOne: false
      referencedRelation: "baustein_versionen"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bausteine_eigentuemer_id_fkey"
      columns: ["eigentuemer_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bausteine_fach_fkey"
      columns: ["fach"]
isOneToOne: false
      referencedRelation: "faecher"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "bausteine_veroeffentlichte_version_fk"
      columns: ["veroeffentlichte_version_id"]
isOneToOne: false
      referencedRelation: "baustein_versionen"
      referencedColumns: ["id"]
    }
                  ]
                },"faecher": {
                  Row: {
                    "aktiv": boolean,"beschreibung": string | null,"farbe": string | null,"reihenfolge": number,"schultypen": (string)[],"slug": string,"titel": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aktiv"?: boolean,"beschreibung"?: string | null,"farbe"?: string | null,"reihenfolge"?: number,"schultypen"?: (string)[],"slug": string,"titel": string
                  }
                  Update: {
                    "aktiv"?: boolean,"beschreibung"?: string | null,"farbe"?: string | null,"reihenfolge"?: number,"schultypen"?: (string)[],"slug"?: string,"titel"?: string
                  }
                  Relationships: [
                    
                  ]
                },"freigabe_protokoll": {
                  Row: {
                    "aktion": string,"am": string,"id": number,"kommentar": string | null,"objekt_id": string,"objekt_typ": string,"version_id": string | null,"von": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "aktion": string,"am"?: string,"id"?: never,"kommentar"?: string | null,"objekt_id": string,"objekt_typ": string,"version_id"?: string | null,"von"?: string | null
                  }
                  Update: {
                    "aktion"?: string,"am"?: string,"id"?: never,"kommentar"?: string | null,"objekt_id"?: string,"objekt_typ"?: string,"version_id"?: string | null,"von"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "freigabe_protokoll_von_fkey"
      columns: ["von"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"kurs_abschnitte": {
                  Row: {
                    "beschreibung": string | null,"id": string,"jahrgang": number | null,"kurs_id": string,"lehrplanbezug": string | null,"nummer": number,"slug": string,"titel": string
                  }
                  ComputedFields: never
                  Insert: {
                    "beschreibung"?: string | null,"id"?: string,"jahrgang"?: number | null,"kurs_id": string,"lehrplanbezug"?: string | null,"nummer": number,"slug": string,"titel": string
                  }
                  Update: {
                    "beschreibung"?: string | null,"id"?: string,"jahrgang"?: number | null,"kurs_id"?: string,"lehrplanbezug"?: string | null,"nummer"?: number,"slug"?: string,"titel"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "kurs_abschnitte_kurs_id_fkey"
      columns: ["kurs_id"]
isOneToOne: false
      referencedRelation: "kurse"
      referencedColumns: ["id"]
    }
                  ]
                },"kurs_eintraege": {
                  Row: {
                    "abschnitt_id": string,"baustein_id": string,"nummer": number
                  }
                  ComputedFields: never
                  Insert: {
                    "abschnitt_id": string,"baustein_id": string,"nummer": number
                  }
                  Update: {
                    "abschnitt_id"?: string,"baustein_id"?: string,"nummer"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "kurs_eintraege_abschnitt_id_fkey"
      columns: ["abschnitt_id"]
isOneToOne: false
      referencedRelation: "kurs_abschnitte"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kurs_eintraege_baustein_id_fkey"
      columns: ["baustein_id"]
isOneToOne: false
      referencedRelation: "bausteine"
      referencedColumns: ["id"]
    }
                  ]
                },"kurse": {
                  Row: {
                    "beschreibung": string | null,"eigentuemer_id": string,"erstellt_am": string,"fach": string | null,"farbe": string | null,"geaendert_am": string,"id": string,"kurztitel": string | null,"offiziell": boolean,"reihenfolge": number,"schulstufen": (number)[],"schultypen": (string)[],"sichtbarkeit": Database["public"]['Enums']["sichtbarkeit"],"slug": string,"status": Database["public"]['Enums']["inhalt_status"],"titel": string
                  }
                  ComputedFields: never
                  Insert: {
                    "beschreibung"?: string | null,"eigentuemer_id": string,"erstellt_am"?: string,"fach"?: string | null,"farbe"?: string | null,"geaendert_am"?: string,"id"?: string,"kurztitel"?: string | null,"offiziell"?: boolean,"reihenfolge"?: number,"schulstufen"?: (number)[],"schultypen"?: (string)[],"sichtbarkeit"?: Database["public"]['Enums']["sichtbarkeit"],"slug": string,"status"?: Database["public"]['Enums']["inhalt_status"],"titel": string
                  }
                  Update: {
                    "beschreibung"?: string | null,"eigentuemer_id"?: string,"erstellt_am"?: string,"fach"?: string | null,"farbe"?: string | null,"geaendert_am"?: string,"id"?: string,"kurztitel"?: string | null,"offiziell"?: boolean,"reihenfolge"?: number,"schulstufen"?: (number)[],"schultypen"?: (string)[],"sichtbarkeit"?: Database["public"]['Enums']["sichtbarkeit"],"slug"?: string,"status"?: Database["public"]['Enums']["inhalt_status"],"titel"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "kurse_eigentuemer_id_fkey"
      columns: ["eigentuemer_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kurse_fach_fkey"
      columns: ["fach"]
isOneToOne: false
      referencedRelation: "faecher"
      referencedColumns: ["slug"]
    }
                  ]
                },"medien": {
                  Row: {
                    "alt": string,"bucket": string,"geloescht_am": string | null,"groesse_bytes": number | null,"hochgeladen_am": string,"hochgeladen_von": string,"id": string,"mime_typ": string | null,"pfad": string,"pruefen": boolean,"rechte_bestaetigt": boolean,"urheber": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alt": string,"bucket": string,"geloescht_am"?: string | null,"groesse_bytes"?: number | null,"hochgeladen_am"?: string,"hochgeladen_von": string,"id"?: string,"mime_typ"?: string | null,"pfad": string,"pruefen"?: boolean,"rechte_bestaetigt": boolean,"urheber"?: string | null
                  }
                  Update: {
                    "alt"?: string,"bucket"?: string,"geloescht_am"?: string | null,"groesse_bytes"?: number | null,"hochgeladen_am"?: string,"hochgeladen_von"?: string,"id"?: string,"mime_typ"?: string | null,"pfad"?: string,"pruefen"?: boolean,"rechte_bestaetigt"?: boolean,"urheber"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "medien_hochgeladen_von_fkey"
      columns: ["hochgeladen_von"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"profile": {
                  Row: {
                    "anzeigename": string,"bedingungen_akzeptiert_am": string | null,"bedingungen_version": string | null,"erstellt_am": string,"geaendert_am": string,"id": string,"rolle": Database["public"]['Enums']["rolle_global"],"schultypen": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "anzeigename": string,"bedingungen_akzeptiert_am"?: string | null,"bedingungen_version"?: string | null,"erstellt_am"?: string,"geaendert_am"?: string,"id": string,"rolle"?: Database["public"]['Enums']["rolle_global"],"schultypen"?: (string)[]
                  }
                  Update: {
                    "anzeigename"?: string,"bedingungen_akzeptiert_am"?: string | null,"bedingungen_version"?: string | null,"erstellt_am"?: string,"geaendert_am"?: string,"id"?: string,"rolle"?: Database["public"]['Enums']["rolle_global"],"schultypen"?: (string)[]
                  }
                  Relationships: [
                    
                  ]
                },"schultypen": {
                  Row: {
                    "land": string,"reihenfolge": number,"schulstufe_bis": number,"schulstufe_von": number,"slug": string,"titel": string
                  }
                  ComputedFields: never
                  Insert: {
                    "land"?: string,"reihenfolge"?: number,"schulstufe_bis": number,"schulstufe_von": number,"slug": string,"titel": string
                  }
                  Update: {
                    "land"?: string,"reihenfolge"?: number,"schulstufe_bis"?: number,"schulstufe_von"?: number,"slug"?: string,"titel"?: string
                  }
                  Relationships: [
                    
                  ]
                },"skizzen": {
                  Row: {
                    "alt": string,"daten": NonNullable<Json>,"eigentuemer_id": string,"erstellt_am": string,"geaendert_am": string,"geloescht_am": string | null,"id": string,"medium_id": string | null,"ordner_id": string | null,"titel": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: string,"daten"?: NonNullable<Json>,"eigentuemer_id": string,"erstellt_am"?: string,"geaendert_am"?: string,"geloescht_am"?: string | null,"id"?: string,"medium_id"?: string | null,"ordner_id"?: string | null,"titel": string
                  }
                  Update: {
                    "alt"?: string,"daten"?: NonNullable<Json>,"eigentuemer_id"?: string,"erstellt_am"?: string,"geaendert_am"?: string,"geloescht_am"?: string | null,"id"?: string,"medium_id"?: string | null,"ordner_id"?: string | null,"titel"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "skizzen_eigentuemer_id_fkey"
      columns: ["eigentuemer_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "skizzen_medium_id_fkey"
      columns: ["medium_id"]
isOneToOne: false
      referencedRelation: "medien"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "skizzen_ordner_id_fkey"
      columns: ["ordner_id"]
isOneToOne: false
      referencedRelation: "skizzen_ordner"
      referencedColumns: ["id"]
    }
                  ]
                },"skizzen_ordner": {
                  Row: {
                    "eigentuemer_id": string,"eltern_id": string | null,"erstellt_am": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "eigentuemer_id": string,"eltern_id"?: string | null,"erstellt_am"?: string,"id"?: string,"name": string
                  }
                  Update: {
                    "eigentuemer_id"?: string,"eltern_id"?: string | null,"erstellt_am"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "skizzen_ordner_eigentuemer_id_fkey"
      columns: ["eigentuemer_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "skizzen_ordner_eltern_id_fkey"
      columns: ["eltern_id"]
isOneToOne: false
      referencedRelation: "skizzen_ordner"
      referencedColumns: ["id"]
    }
                  ]
                },"unterlagen": {
                  Row: {
                    "dateiname": string,"einverstaendnis": boolean,"einverstaendnis_fassung": string | null,"fach": string | null,"geaendert_am": string,"groesse_bytes": number | null,"hochgeladen_am": string,"hochgeladen_von": string,"id": string,"kurs_id": string | null,"notiz": string | null,"pfad": string,"status": string,"titel": string,"urheber_id": string | null,"urheber_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "dateiname": string,"einverstaendnis": boolean,"einverstaendnis_fassung"?: string | null,"fach"?: string | null,"geaendert_am"?: string,"groesse_bytes"?: number | null,"hochgeladen_am"?: string,"hochgeladen_von": string,"id"?: string,"kurs_id"?: string | null,"notiz"?: string | null,"pfad": string,"status"?: string,"titel": string,"urheber_id"?: string | null,"urheber_name"?: string | null
                  }
                  Update: {
                    "dateiname"?: string,"einverstaendnis"?: boolean,"einverstaendnis_fassung"?: string | null,"fach"?: string | null,"geaendert_am"?: string,"groesse_bytes"?: number | null,"hochgeladen_am"?: string,"hochgeladen_von"?: string,"id"?: string,"kurs_id"?: string | null,"notiz"?: string | null,"pfad"?: string,"status"?: string,"titel"?: string,"urheber_id"?: string | null,"urheber_name"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "unterlagen_fach_fkey"
      columns: ["fach"]
isOneToOne: false
      referencedRelation: "faecher"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "unterlagen_hochgeladen_von_fkey"
      columns: ["hochgeladen_von"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "unterlagen_kurs_id_fkey"
      columns: ["kurs_id"]
isOneToOne: false
      referencedRelation: "kurse"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "unterlagen_urheber_id_fkey"
      columns: ["urheber_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "akzeptiere_bedingungen":
{ Args: { "p_version": string }; Returns: undefined
                           },
"darf_aufgabe_bearbeiten":
{ Args: { "p_aufgabe": string }; Returns: boolean
                           },
"darf_baustein_bearbeiten":
{ Args: { "p_baustein": string }; Returns: boolean
                           },
"hat_bedingungen_akzeptiert":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"inhalt_einreichen":
{ Args: { "p_id": string,"p_kommentar"?: string,"p_typ": string }; Returns: undefined
                           },
"inhalt_freigeben":
{ Args: { "p_id": string,"p_kommentar"?: string,"p_typ": string }; Returns: undefined
                           },
"inhalt_sperren":
{ Args: { "p_id": string,"p_kommentar": string,"p_typ": string }; Returns: undefined
                           },
"inhalt_zurueckweisen":
{ Args: { "p_id": string,"p_kommentar": string,"p_typ": string }; Returns: undefined
                           },
"ist_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"ist_autor":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"ist_system":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"setze_rolle":
{ Args: { "p_profil": string,"p_rolle": Database["public"]['Enums']["rolle_global"] }; Returns: undefined
                           },
"tabelle_fuer":
{ Args: { "p_typ": string }; Returns: string
                           }
          }
          Enums: {
            "inhalt_status": "entwurf"|"eingereicht"|"freigegeben"|"gesperrt","rolle_global": "admin"|"autor"|"nutzer","sichtbarkeit": "privat"|"schule"|"oeffentlich"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "inhalt_status": ["entwurf", "eingereicht", "freigegeben", "gesperrt"],"rolle_global": ["admin", "autor", "nutzer"],"sichtbarkeit": ["privat", "schule", "oeffentlich"]
          }
        }
} as const
