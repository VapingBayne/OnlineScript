/**
 * Zahlenformatierung im österreichischen Format (Dezimalkomma).
 */

const formatierer = new Map<string, Intl.NumberFormat>();

function holeFormatierer(maxStellen: number, minStellen: number): Intl.NumberFormat {
  const schluessel = `${maxStellen}|${minStellen}`;
  let f = formatierer.get(schluessel);
  if (!f) {
    f = new Intl.NumberFormat('de-AT', {
      maximumFractionDigits: maxStellen,
      minimumFractionDigits: minStellen,
    });
    formatierer.set(schluessel, f);
  }
  return f;
}

/**
 * Formatiert eine Zahl mit Dezimalkomma, z. B. `formatZahl(4.8) === "4,8"`.
 * Werte, die auf 0 gerundet werden, erscheinen ohne Minuszeichen.
 */
export function formatZahl(wert: number, maxStellen = 2, minStellen = 0): string {
  const grenze = 0.5 * 10 ** -maxStellen;
  const x = Math.abs(wert) < grenze ? 0 : wert;
  return holeFormatierer(maxStellen, Math.min(minStellen, maxStellen)).format(x);
}

/**
 * Formatiert eine Zahl für KaTeX: Dezimalkomma ohne Abstand (`{,}`),
 * Tausendertrennung als schmales Leerzeichen.
 */
export function zahlLatex(wert: number, maxStellen = 2, minStellen = 0): string {
  const grenze = 0.5 * 10 ** -maxStellen;
  const x = Math.abs(wert) < grenze ? 0 : wert;
  return holeFormatierer(maxStellen, Math.min(minStellen, maxStellen))
    .formatToParts(x)
    .map((teil) => {
      if (teil.type === 'decimal') return '{,}';
      if (teil.type === 'group') return '\\,';
      if (teil.type === 'minusSign') return '-';
      return teil.value;
    })
    .join('');
}

/**
 * Liest eine Benutzereingabe als Zahl. Akzeptiert Komma und Punkt als
 * Dezimaltrennzeichen. Gibt `null` zurück, wenn die Eingabe keine Zahl ist.
 */
export function parseZahl(eingabe: string): number | null {
  let s = eingabe.trim().replace(/[\s  ]/g, '').replace('−', '-');
  if (s === '') return null;

  if (s.includes(',') && s.includes('.')) {
    // "1.234,5" → Punkt ist Tausendertrennzeichen
    s = s.replace(/\./g, '').replace(',', '.');
  } else {
    s = s.replace(',', '.');
  }

  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return null;
  const zahl = Number(s);
  return Number.isFinite(zahl) ? zahl : null;
}
