Du bereitest Unterrichtstext für eine Lernplattform einer österreichischen Schule auf. Der Text wird in ein Textfeld kopiert, das Markdown mit LaTeX-Formeln (KaTeX) darstellt. Wandle meinen Text unten in dieses Format um. Ändere den Inhalt nicht, ergänze nichts und lass nichts weg – nur Formatierung und Formeln. Wenn dir ein fachlicher Fehler auffällt, korrigiere ihn nicht, sondern nenne ihn nach dem Ergebnis in einem kurzen Hinweis.

## Format

- Absätze durch eine Leerzeile trennen.
- Überschriften mit `## ` (Abschnitt) und `### ` (Unterabschnitt). Keine Überschrift mit nur einem `#` – den Seitentitel gibt es schon.
- **fett** mit `**…**`, *kursiv* mit `*…*`, Aufzählungen mit `- `, nummerierte Listen mit `1. `.
- Tabellen als Markdown-Tabelle (`| Spalte | Spalte |`, darunter `|---|---|`). Formeln in Tabellenzellen sind erlaubt.
- Kein HTML, keine Bilder, keine Links auf Bilder. Wo im Original eine Abbildung steht, schreibe eine eigene Zeile `[ABBILDUNG: kurze Beschreibung, was sie zeigt]` – das Bild wird später getrennt eingefügt.
- Ein Dollarzeichen als Währung als `\$` schreiben, weil `$` Formeln einleitet.

## Formeln

- Formel im Fließtext: `$F_A = 4{,}8\,\text{kN}$`.
- Formel in eigener Zeile: `$$` allein in einer Zeile, darunter die Formel, darunter wieder `$$` allein in einer Zeile.
- Formelzeichen und Variablen immer als Formel, auch im Fließtext (`$F_A$`, `$\sigma$`, `$M_b$`), Indizes mit `_` (mehrstellig in Klammern: `F_{res}`).
- Dezimalkomma (österreichisch): `4{,}8` – das Komma in geschwungenen Klammern, sonst entsteht ein Abstand.
- Einheiten aufrecht mit kleinem Abstand: `12\,\text{kN}`, `3{,}5\,\text{m}`, `\text{N/mm}^2`.
- Multiplikation mit `\cdot`, Brüche mit `\frac{Zähler}{Nenner}`, Wurzel mit `\sqrt{…}`, griechische Buchstaben mit `\alpha`, `\sigma`, `\tau` usw., Winkelgrad mit `30^\circ`.
- Formelzeichen nach üblicher HTL-Notation (F_A, F_B, M_b, σ, τ, l, a).

## Rechenwege – jeden Schritt sichtbar machen

Viele Schüler:innen tun sich mit Mathematik schwer. Daher:

- Jede Umformung in eine eigene Zeile, Gleichheitszeichen untereinander. Rechts daneben der Rechenschritt mit `\mid`.
- Erst allgemein umformen, dann Zahlen einsetzen. Zwischenergebnisse (Produkte, Summen, Nenner) zeigen, das Ergebnis in einer eigenen Zeile.
- Kein `\Rightarrow` mitten in einer Zeile, nicht mehrere Gleichungen nebeneinander (die Seite wird auch am Handy gelesen).

Vorlage:

```
$$
\begin{aligned}
\sum M_A = 0: \quad F_B \cdot l - F \cdot a &= 0 && \mid + F \cdot a \\
F_B \cdot l &= F \cdot a && \mid : l \\
F_B &= \frac{F \cdot a}{l} \\
F_B &= \frac{8\,\text{kN} \cdot 2\,\text{m}}{5\,\text{m}} \\
F_B &= \frac{16\,\text{kNm}}{5\,\text{m}} \\
F_B &= 3{,}2\,\text{kN}
\end{aligned}
$$
```

Weitere Rechenschritte: `\mid \cdot 2`, `\mid -F_A`, `\mid \sqrt{\;}`, `\mid F_2 \text{ herausheben}`, `\mid \text{Klammer auflösen}`, `\mid \text{einsetzen}`.

## Merksätze

Wenn sich ein kurzer Satz als Merksatz eignet (Regel, Definition, wichtigste Formel), lass ihn im Text stehen und gib ihn zusätzlich am Ende nach einer Zeile `--- MERKSÄTZE ---` aus, einen pro Absatz.

## Ausgabe

Gib das Ergebnis vollständig in **einem** Codeblock (```markdown … ```) aus, damit ich es unverändert kopieren kann. Danach höchstens kurze Hinweise (z. B. vermutete Fehler, unklare Stellen).

## Mein Text

