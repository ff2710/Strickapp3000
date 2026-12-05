# CLAUDE.md – Strickapp3000

Mobile Web-App (iPhone, Homescreen-App), die Strickanleitungen interaktiv durchführt: Überblick, Größenwahl, dann Schritt für Schritt mit Zählern. Bauplan, Screens und Phasen: `PLAN.md`. Format der Anleitungen: `docs/claude-projekt-anweisung.md`, Beispiel: `docs/beispiel-anleitung.json`.

## Wer was nutzt

- **Nutzerin ist Caro.** Sie strickt mit dem Handy in der Hand und hat keine technischen Vorkenntnisse. Texte in der App: Deutsch, „du“, kurz, ohne Fachwort für die Software.
- **Besitzer ist Fidel**, kein Berufsentwickler. Er ist nur für Code und Pflege des Formats zuständig. Entscheidungen und Fehler einfach erklären. Klarheit vor Cleverness.

## Architektur in einem Absatz

Die App enthält **keine** Anleitungen. Caro wandelt PDFs in ihrem eigenen Claude-Projekt in Text um und fügt ihn in der App ein. Anleitungen und Projektstände liegen nur im Gerätespeicher. Das Repo ist öffentlich, die App läuft kostenlos auf GitHub Pages. Es gibt keinen Server, keine Datenbank und keine Konten.

## Leitplanken

- **Das Repo ist öffentlich.** Niemals committen: echte Anleitungen, PDFs, Anleitungstexte (auch nicht als Testdaten), Namen, Adressen, Schlüssel. Echte Anleitungen zum Testen liegen nur in `local/` (steht in `.gitignore`). Tests, die `local/` brauchen, überspringen sich, wenn die Dateien fehlen. Im Repo selbst testet nur die erfundene `docs/beispiel-anleitung.json`.
- **Übersichtlichkeit geht vor Umfang.** Neue Funktionen nur, wenn sie in `PLAN.md` stehen. Nicht ungefragt Timer, Notizen, Dark Mode, Accounts oder Cloud-Sync nachrüsten.
- **Eine Hauptaktion pro Bildschirm**, Bedienelemente mindestens 56 px hoch, Anweisungstext mindestens 22 px. Getestet wird bei 390 px Breite.
- **Alles offline-fähig.** Schriften und Bilder lokal einbinden, keine CDN-Aufrufe zur Laufzeit.
- **Nichts erfinden, nichts umformulieren.** Die App zeigt den Anleitungstext so, wie er im Datensatz steht. Zahlen kommen nur aus den Werten der gewählten Größe.

## Das Format ist ein Vertrag

`docs/claude-projekt-anweisung.md` beschreibt das Format. `src/schema.ts` setzt es um. Ändert sich eines, ändern sich beide und `docs/beispiel-anleitung.json` zusammen, im selben Commit. Bei brechenden Änderungen `schemaVersion` erhöhen (in Schema, Anweisung und Beispiel). Schritt-IDs werden nie umbenannt, weil Projektstände auf sie zeigen. **Nach jeder Formatänderung Fidel ausdrücklich sagen, dass die Anweisung in Caros Claude-Projekt ersetzt werden muss.**

Fehlermeldungen der App beim Einfügen sind für Caro bestimmt: deutsch, mit Ort (Schritt, Feld), kurz, kopierbar.

## Befehle

- `npm run dev` Entwicklung (mit `-- --host` für den Test auf dem iPhone im selben WLAN)
- `npm run validate` prüft `docs/beispiel-anleitung.json` und alle Dateien in `local/`
- `npm test` Tests der Logik
- `npm run build` Produktionsbuild

Vor jedem Commit müssen `validate`, `test` und `build` grün sein.

## Git

- Pro Feature-Häppchen lokal committen. **Kein Push und kein Deploy ohne ausdrückliche Ansage.**
- Vor dem ersten Push und danach bei Zweifeln: `git ls-files` auf `local/`, `.pdf` und echte Anleitungstexte durchsehen.
