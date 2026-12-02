/**
 * Bibliothek der Simulationen. Jede Simulation ist eine Svelte-Komponente; hier stehen
 * ihre Beschreibung und die einstellbaren Startwerte (Props). Aus den Feldern entstehen
 * das Formular in der Autoren-App und das Prüfschema für Simulations-Blöcke.
 *
 * Neue Simulation: Komponente anlegen, hier eintragen und in Simulation.astro einhängen
 * (ein Test prüft, dass beide Listen übereinstimmen).
 */
import { z } from 'astro/zod';

export type Feld =
  | {
      typ: 'zahl';
      name: string;
      label: string;
      einheit?: string;
      min: number;
      max: number;
      schritt?: number;
      standard?: number;
    }
  | {
      typ: 'auswahl';
      name: string;
      label: string;
      optionen: readonly { wert: string | number; label: string }[];
      standard: string | number;
    };

export interface SimulationEintrag {
  titel: string;
  beschreibung: string;
  fach: string;
  felder: readonly Feld[];
}

const zahl = (
  name: string,
  label: string,
  einheit: string | undefined,
  min: number,
  max: number,
  standard?: number,
  schritt?: number,
): Feld => ({ typ: 'zahl', name, label, einheit, min, max, standard, schritt });

export const SIMULATIONEN = {
  // ------------------------------------------------------------ Technische Mechanik
  Balkenlager: {
    titel: 'Auflagerkräfte am Einfeldträger',
    beschreibung: 'Last verschieben und ändern – Auflagerkräfte, Kraftpfeile und Momentengleichung live.',
    fach: 'technische-mechanik',
    felder: [
      zahl('laenge', 'Stützweite l', 'm', 1, 50, 6, 0.1),
      zahl('last', 'Last F', 'kN', 0, 500, 10, 0.5),
      zahl('position', 'Abstand a der Last von A (leer = Mitte)', 'm', 0, 50, undefined, 0.05),
      zahl('maxLast', 'größte einstellbare Last', 'kN', 1, 500, 50, 1),
      zahl('maxLaenge', 'größte einstellbare Stützweite', 'm', 1, 50, 12, 1),
    ],
  },
  Schnittgroessen: {
    titel: 'Schnittgrößen am Träger',
    beschreibung: 'Querkraft-, Normalkraft- und Momentenverlauf für Einzelkraft und Streckenlast.',
    fach: 'technische-mechanik',
    felder: [
      zahl('laenge', 'Stützweite l', 'm', 1, 12, 6, 0.1),
      zahl('kraft', 'Einzelkraft F', 'kN', 0, 50, 10, 0.5),
      zahl('winkel', 'Winkel α zur Balkenachse', '°', 10, 90, 30, 1),
      zahl('position', 'Abstand a vom Lager A', 'm', 0, 12, 4, 0.05),
      zahl('streckenlast', 'Streckenlast q', 'kN/m', 0, 10, 0, 0.1),
    ],
  },
  Gleichgewichtslagen: {
    titel: 'Gleichgewichtslagen',
    beschreibung: 'Stabile, labile und indifferente Lage einer Kugel bzw. eines Körpers.',
    fach: 'technische-mechanik',
    felder: [
      {
        typ: 'auswahl',
        name: 'lage',
        label: 'Startlage',
        optionen: [
          { wert: 'stabil', label: 'stabil' },
          { wert: 'labil', label: 'labil' },
          { wert: 'indifferent', label: 'indifferent' },
        ],
        standard: 'stabil',
      },
    ],
  },
  Standsicherheit: {
    titel: 'Standsicherheit',
    beschreibung: 'Kippmoment und Standmoment eines Körpers mit seitlicher Kraft.',
    fach: 'technische-mechanik',
    felder: [
      zahl('gewicht', 'Gewichtskraft F_G', 'N', 100, 2000, 1000, 50),
      zahl('kraft', 'Kraft F', 'N', 0, 1500, 300, 10),
      zahl('hoehe', 'Angriffshöhe a', 'm', 0.05, 1, 0.8, 0.01),
      zahl('breite', 'Standfläche B', 'm', 0.3, 1.2, 0.6, 0.02),
      zahl('kopf', 'Kopfbreite', '% von B', 20, 100, 60, 5),
    ],
  },
  SchiefeEbene: {
    titel: 'Schiefe Ebene mit Reibung',
    beschreibung: 'Hangabtriebskraft, Normalkraft und Haftreibung in Abhängigkeit vom Neigungswinkel.',
    fach: 'technische-mechanik',
    felder: [
      zahl('alpha', 'Neigungswinkel α', '°', 0, 60, 25, 0.5),
      zahl('gewicht', 'Gewichtskraft F_G', 'N', 10, 200, 100, 5),
      zahl('mu0', 'Haftreibungszahl µ₀', undefined, 0.1, 1, 0.5, 0.01),
    ],
  },
  Reibungsfaecher: {
    titel: 'Reibungskegel (Reibungsfächer)',
    beschreibung: 'Liegt die resultierende Kraft innerhalb des Reibungskegels, haftet der Körper.',
    fach: 'technische-mechanik',
    felder: [
      zahl('gewicht', 'Gewichtskraft F_G', 'N', 10, 200, 100, 5),
      zahl('fx', 'Zugkraft F_x', 'N', -100, 100, 30, 2),
      zahl('fy', 'Zugkraft F_y (räumlich)', 'N', -100, 100, 0, 2),
      zahl('mu0', 'Haftreibungszahl µ₀', undefined, 0.1, 1, 0.5, 0.01),
    ],
  },
  KippenGleiten: {
    titel: 'Kippen oder Gleiten',
    beschreibung: 'Ob ein Körper unter einer Seitenkraft zuerst kippt oder gleitet.',
    fach: 'technische-mechanik',
    felder: [
      zahl('gewicht', 'Gewichtskraft F_G', 'N', 20, 200, 100, 5),
      zahl('kraft', 'Verschiebekraft F', 'N', 0, 150, 30, 1),
      zahl('hoehe', 'Angriffshöhe h', 'm', 0, 0.8, 0.5, 0.01),
      zahl('breite', 'Körperbreite B', 'm', 0.2, 1, 0.4, 0.02),
      zahl('mu0', 'Haftreibungszahl µ₀', undefined, 0.1, 1, 0.5, 0.01),
    ],
  },
  Keil: {
    titel: 'Keil mit Reibung',
    beschreibung: 'Kräfte am Keil beim Anheben einer Last, Selbsthemmung.',
    fach: 'technische-mechanik',
    felder: [
      zahl('gewicht', 'Gewichtskraft F_G', 'N', 100, 2000, 1000, 50),
      zahl('alpha', 'Keilwinkel α', '°', 5, 30, 20, 0.5),
      zahl('mu0', 'Reibungszahl µ₀', undefined, 0.05, 0.6, 0.3, 0.01),
      zahl('kraft', 'Schiebekraft F', 'N', 0, 5000, 1100, 10),
    ],
  },
  Seilreibung: {
    titel: 'Seilreibung (Euler-Eytelwein)',
    beschreibung: 'Haltekraft eines Seils abhängig von Umschlingungswinkel und Reibungszahl.',
    fach: 'technische-mechanik',
    felder: [
      zahl('last', 'Last F_G', 'N', 0, 5000, 1000, 10),
      zahl('reibungszahl', 'Haftreibungszahl µ₀', undefined, 0, 0.8, 0.25, 0.01),
      zahl('umschlingung', 'Umschlingungswinkel α', '°', 0, 1080, 180, 5),
    ],
  },
  Knickung: {
    titel: 'Knickung nach Euler',
    beschreibung: 'Knickkraft und Schlankheitsgrad für die vier Euler-Fälle.',
    fach: 'technische-mechanik',
    felder: [
      {
        typ: 'auswahl',
        name: 'fall',
        label: 'Euler-Fall',
        optionen: [
          { wert: 1, label: 'Fall 1' },
          { wert: 2, label: 'Fall 2' },
          { wert: 3, label: 'Fall 3' },
          { wert: 4, label: 'Fall 4' },
        ],
        standard: 2,
      },
      zahl('laenge', 'Stablänge L', 'mm', 100, 4000, 1000, 10),
      zahl('durchmesser', 'Durchmesser d', 'mm', 4, 120, 20, 1),
      zahl('emodul', 'E-Modul E', 'N/mm²', 50000, 220000, 210000, 1000),
      zahl('streckgrenze', 'Streckgrenze R_e', 'N/mm²', 150, 1000, 235, 5),
    ],
  },
  // ------------------------------------------------------------ Maschinenelemente
  Passung: {
    titel: 'ISO-Passung',
    beschreibung: 'Toleranzfelder von Bohrung und Welle, Höchst-/Mindestspiel und Passungsart.',
    fach: 'maschinenelemente',
    felder: [
      zahl('nennmass', 'Nennmaß N', 'mm', 1, 500, 25),
      zahl('ES', 'Bohrung oberes Abmaß ES', 'µm', -150, 150, 21),
      zahl('EI', 'Bohrung unteres Abmaß EI', 'µm', -150, 150, 0),
      zahl('es', 'Welle oberes Abmaß es', 'µm', -150, 150, -7),
      zahl('ei', 'Welle unteres Abmaß ei', 'µm', -150, 150, -20),
    ],
  },
  Verspannung: {
    titel: 'Verspannungsschaubild',
    beschreibung: 'Vorspannkraft, Betriebskraft, Restklemmkraft und Gesamtschraubenkraft.',
    fach: 'maschinenelemente',
    felder: [
      zahl('vorspannkraft', 'Vorspannkraft F_V', 'kN', 0, 60, 20, 0.5),
      zahl('betriebskraft', 'Betriebskraft F_B', 'kN', 0, 60, 8, 0.5),
      zahl('nachgiebigkeitSchraube', 'Nachgiebigkeit Schraube δ_S', 'µm/kN', 0.2, 10, 3, 0.1),
      zahl('nachgiebigkeitTeile', 'Nachgiebigkeit Teile δ_T', 'µm/kN', 0.2, 10, 1, 0.1),
    ],
  },
  Federschaltung: {
    titel: 'Federschaltung',
    beschreibung: 'Zwei Federn parallel oder in Serie – Gesamtfederrate, Federweg und Kennlinien.',
    fach: 'maschinenelemente',
    felder: [
      zahl('rate1', 'Federrate R₁', 'N/mm', 1, 100, 10),
      zahl('rate2', 'Federrate R₂', 'N/mm', 1, 100, 20),
      zahl('kraft', 'Kraft F', 'N', 0, 2000, 200, 10),
    ],
  },
  Lagerlebensdauer: {
    titel: 'Wälzlager-Lebensdauer',
    beschreibung: 'Äquivalente Last, L10 und L10h mit Lebensdauerkurve.',
    fach: 'maschinenelemente',
    felder: [
      zahl('tragzahl', 'dynamische Tragzahl C', 'kN', 1, 300, 19.5, 0.5),
      zahl('radialkraft', 'Radialkraft F_r', 'kN', 0, 100, 2, 0.1),
      zahl('axialkraft', 'Axialkraft F_a', 'kN', 0, 50, 0, 0.1),
      zahl('drehzahl', 'Drehzahl n', '1/min', 10, 10000, 1500, 10),
      zahl('sollLebensdauer', 'geforderte Lebensdauer', 'h', 500, 100000, 10000, 500),
    ],
  },
  Zahnradpaar: {
    titel: 'Stirnradpaar',
    beschreibung: 'Übersetzung, Teilkreise und Achsabstand – die Räder kämmen sichtbar.',
    fach: 'maschinenelemente',
    felder: [
      zahl('modul', 'Modul m', 'mm', 1, 10, 4, 0.5),
      zahl('zaehne1', 'Zähnezahl Ritzel z₁', undefined, 8, 40, 12, 1),
      zahl('zaehne2', 'Zähnezahl Rad z₂', undefined, 8, 100, 24, 1),
      zahl('drehzahl', 'Antriebsdrehzahl n₁', '1/min', 10, 3000, 1200, 10),
    ],
  },
} as const satisfies Record<string, SimulationEintrag>;

export type SimulationName = keyof typeof SIMULATIONEN;

export const SIMULATIONSNAMEN = Object.keys(SIMULATIONEN) as SimulationName[];

/** Prüfschema für die Props einer Simulation (alle Felder optional, Grenzen aus der Registry) */
export function propsSchema(name: SimulationName) {
  const form: Record<string, z.ZodTypeAny> = {};
  for (const f of SIMULATIONEN[name].felder as readonly Feld[]) {
    if (f.typ === 'zahl') {
      form[f.name] = z
        .number()
        .min(f.min, `${f.label}: mindestens ${f.min}`)
        .max(f.max, `${f.label}: höchstens ${f.max}`)
        .optional();
    } else {
      const werte = f.optionen.map((o) => o.wert);
      form[f.name] = z
        .union([z.string(), z.number()])
        .refine((w) => werte.includes(w), `${f.label}: ungültige Auswahl`)
        .optional();
    }
  }
  return z.object(form).strict();
}

/** Startwerte einer Simulation laut Registry */
export function standardProps(name: SimulationName): Record<string, string | number> {
  const props: Record<string, string | number> = {};
  for (const f of SIMULATIONEN[name].felder as readonly Feld[]) {
    if (f.standard !== undefined) props[f.name] = f.standard;
  }
  return props;
}
