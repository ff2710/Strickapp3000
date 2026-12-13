# Strickapp3000 – Bauplan

Stand: 05.12.2026 · Plan-Version 2 · Projektordner: `Coding/Strickapp3000/`

## 1. Worum es geht

Eine mobile Web-App (iPhone, als Homescreen-App), die Strickanleitungen interaktiv durchführt: kurzer Überblick am Anfang, Größe wählen, dann Schritt für Schritt mit großen Buttons und Zählern. Vorbild ist die App LooseLoop. Übernommen wird deren Grundidee, nicht ihr Umfang und nicht ihr Aussehen.

**Nutzerin:** Caro, strickt mit dem Handy in der Hand, keine technischen Vorkenntnisse. Alles muss einhändig und ohne Nachdenken gehen.
**Besitzer:** Fidel. Zuständig nur für den Code der App und für die Pflege der Anweisung fürs Claude-Projekt. Er sieht keine Anleitungen und keine Projektstände von Caro.

**Leitsatz:** Übersichtlichkeit geht vor Umfang. Im Zweifel eine Funktion weglassen.

## 2. Architektur (kostenlos, nichts Zentrales)

```
 Caro: PDF ──► Claude (eigenes Konto, eigenes Projekt) ──► Text (JSON) ──kopieren──► App auf Caros Handy
                                                                                       │
                                                  Anleitungen + Projektstände liegen nur hier
 Fidel: Code ──► öffentliches GitHub-Repo ──► GitHub Pages (kostenlos) ──► liefert nur die App
```

- **Die App enthält keine Anleitungen.** Sie ist ein reiner Anzeiger. Deshalb darf das Repo öffentlich sein und auf GitHub Pages kostenlos laufen (Pages gibt es im Free-Tarif nur für öffentliche Repos). Es gibt keinen Server, keine Datenbank, kein Konto, keinen Zugangsschutz.
- **Anleitungen** kommen als Text in die App („Einfügen“) und liegen im Speicher des Geräts. Die App prüft den Text beim Einfügen und meldet Fehler verständlich.
- **Umwandlung PDF zu Text** macht Claude in Caros eigenem Claude-Konto (Projekt mit der Anweisung aus `docs/claude-projekt-anweisung.md`). Ein kostenloses Konto genügt zum Ausprobieren, Projekte gibt es dort bis zu fünf. Nutzungsgrenzen des Tarifs gelten. Es ist bewusst **nicht** Fidels Konto, damit Caro nichts von seinen Chats sieht und umgekehrt.
- **Urheberrecht:** Die Anleitungstexte (Beispiel Frankie, Seite 7: nur privater Gebrauch) gelangen nie in das öffentliche Repo, nie auf einen Server und nie in einen Pull Request. Sie liegen nur im Claude-Chat und im Speicher von Caros Gerät.

**Kosten:** 0 €. GitHub Pages und GitHub Actions sind für öffentliche Repos kostenlos, die App hat keine Laufzeitkosten. Optional kostet nur ein bezahlter Claude-Tarif für Caro, falls das kostenlose Kontingent nicht reicht.

## 3. Umfang

**Muss (v1)**
1. Anleitung hinzufügen: Text einfügen, prüfen, speichern. Fehlermeldungen kopierbar, damit Caro sie an Claude zurückgeben kann.
2. Anleitungs-Überblick: Maße, Material, Maschenprobe, Nadeln, Vorab-Hinweise, eingeklappt „Hinweise zur Umsetzung“ (aus `open`).
3. Größenwahl pro Projekt. Keine Standardgröße, keine globale Größe. Der Weiter-Button ist erst nach einer Auswahl aktiv. Jede Größenkarte zeigt das fertige Hauptmaß und die passende Körpergröße (`overview.fit`).
4. Alle Zahlen (Maschen, Reihen, cm) erscheinen automatisch für die gewählte Größe.
5. Schrittansicht: aktuelle Anweisung groß im Fokus, Fortschrittsbalken mit Prozent, große Buttons (zurück / weiter / plus).
6. Zähler für Wiederholungen: „Runde im Zyklus x/y“ und „Zyklus a/b“ nebeneinander.
7. „Stricke bis X cm“-Schritte mit Rundenzähler und Erinnerung („Abnahme in Runde 32“).
8. Prüfpunkte nach Abschnitten („= 340 M“), damit Caro nachzählen kann.
9. Mehrfach vorkommende Abschnitte (zwei Ärmel) erscheinen entsprechend oft.
10. Mehrere Projekte parallel, jedes mit eigenem Stand. Dieselbe Anleitung kann in zwei Größen laufen.
11. Manueller Zähler ohne Anleitung (Reihen und Runden), siehe Abschnitt 4.
12. Bildschirm bleibt an (Wake Lock), als kleiner Schalter.
13. Alles offline nutzbar.
14. **Sicherung:** Alle Anleitungen und Projekte als Text exportieren und wieder importieren (Phase 5). Weil alles nur auf dem Gerät liegt, ist das Pflicht.

**Soll (Phase 5):** Streifen-Anzeige als Hinweis (manuell korrigierbar).

**Zurückgestellt:** Bilder an Schritten. Das Format hat dafür kein Feld, und Claude kann Bilder aus einem PDF nicht zuverlässig als Text mitliefern. Vorher muss entschieden werden, woher die Bilder kommen.

**Bewusst nicht dabei:** Stoppuhr/Zeiterfassung, Notizen, +5-Taste, Antippen-zum-Erklären von Abkürzungen, Dark Mode, Accounts, Cloud-Sync, Garnverwaltung, Community. Nicht ungefragt nachrüsten.

## 4. Technik

| Thema | Entscheidung |
|---|---|
| Grundlage | Vite + React + TypeScript |
| Styling | Tailwind CSS |
| Animation | Reines CSS, kurz (150–250 ms), `prefers-reduced-motion` respektieren. Die Wischgeste animiert Safari selbst |
| Anleitungen | JSON-Text nach `docs/claude-projekt-anweisung.md`, gespeichert im Gerätespeicher (`localStorage` reicht, einige MB) |
| Prüfung | Zod-Schema `src/schema.ts`, Wert-Parser für Zahlenreihen wie `84 (88) 88 (96)` |
| Nutzerstand | Store mit Persistenz (zum Beispiel zustand persist), Schlüssel mit Versionsnummer |
| Offline/Homescreen | PWA (vite-plugin-pwa), Schriften lokal einbinden, keine CDN-Aufrufe zur Laufzeit |
| Tests | Vitest für die reine Logik (Werte auflösen, Cursor, Fortschritt, Import) |
| Hosting | GitHub Pages, öffentliches Repo, Deployment per GitHub Actions. Vite-`base` auf den Repo-Namen setzen |
| Backend/Datenbank | keine |

**Struktur**
```
Strickapp3000/
  CLAUDE.md                          Regeln für jede Claude-Code-Session im Projekt
  PLAN.md                            dieses Dokument
  docs/claude-projekt-anweisung.md   Format der Anleitungen + Anweisung für Caros Claude-Projekt
  docs/beispiel-anleitung.json       erfundene Beispiel-Anleitung (Testdatei und Beispiel fürs Claude-Projekt)
  local/                             privat, NICHT im Repo (gitignored): echte Anleitungen zum Testen
  src/                               App
```

Die Datei `docs/claude-projekt-anweisung.md` ist die **einzige** Beschreibung des Formats. Das Schema in `src/schema.ts` setzt sie um. Ändert sich eines, ändern sich beide und `docs/beispiel-anleitung.json` zusammen. Brechende Änderung heißt `schemaVersion` erhöhen. Die App lehnt Anleitungen mit unbekannter Version mit einem klaren Satz ab („Diese Anleitung passt nicht zur App-Version, bitte Fidel Bescheid geben“). Nach jeder Formatänderung sagt Claude Code Fidel ausdrücklich, dass die Anweisung im Claude-Projekt ersetzt werden muss.

## 5. Screens

Navigation unten, zwei Reiter: **Projekte** und **Zähler**.

1. **Projekte:** Ziel: in einem Blick sehen, wo Caro steht, und mit einem Tipp weiterstricken.
   - Oben groß das zuletzt benutzte Projekt: Titel, Größe, „zuletzt gestrickt“, aktuelle Stelle (Abschnitt, Runde/Zyklus), Fortschrittsbalken mit Prozent, „Weiterstricken“.
   - Darunter „Weitere Projekte“ (nach letzter Benutzung sortiert) und „Fertig“, kompakter.
   - **Löschen:** Projekt nach links wischen, „Löschen“ antippen, dann Rückfrage mit „Achtung“: Projekt und gesamter Fortschritt sind unwiderruflich weg, die Anleitung bleibt. Ein kurzer Satz unter der Liste erklärt die Geste.
   - Knopf „Neues Projekt“, Zugang zu „Anleitungen“.
   - Bewusst nicht: Fotos, Statistiken, Suche, Filter, Umbenennen.
2. **Anleitungen:** Liste der gespeicherten Anleitungen, Knopf „Neue Anleitung“ (Einfügen), pro Anleitung „Entfernen“ (mit Rückfrage).
3. **Neue Anleitung:** großes Textfeld, Knopf „Prüfen und speichern“. Toleranter Import: umgebende Code-Zäune (```) sowie Text vor und nach dem JSON werden ignoriert. Erfolg: „Frankie Sweater, 10 Größen, 4 Abschnitte“ mit Knopf „Speichern“. Fehler: kurze deutsche Meldung mit Ort („Schritt y-raglan, Feld repeat: 9 Werte gefunden, 10 erwartet“) und Knopf „Meldung kopieren“. Gibt es die Anleitung schon (gleiche `id`), fragt die App „Ersetzen?“. Projekte dazu behalten ihren Stand über die Schritt-IDs.
4. **Neues Projekt:** Anleitung wählen, Überblick, Größenwahl (Karten mit Auswahlkreis), Start.
5. **Überblick:** Titel, Kurzbeschreibung, Maße der gewählten Größe, Material in Gramm, Maschenprobe, Nadeln, Vorab-Hinweise (aufklappbar).
6. **Schrittansicht** (Herzstück):
   - Oben: zurück, Anleitungstitel, Menü (Überblick, zu Abschnitt springen, Projekt zurücksetzen).
   - Abschnittsname, Fortschrittsbalken mit Prozent. Der Schalter „Bildschirm anlassen“ steht im Menü, damit auf kleinen iPhones Platz für die Anweisung bleibt.
   - Bei Streifen: eine Zeile „Farbe: Hauptfarbe · 1/3“ mit „Ändern“ (eine Runde vor/zurück).
   - Falls Zyklus: zwei Kacheln „Runde im Zyklus“ und „Zyklus“, dazu der Hinweis Hin-/Rückreihe, wenn vorhanden.
   - Große Anweisungskarte, Text mindestens 22 px, scrollbar mit sichtbarem Verlauf am unteren Rand (lange Reihen dürfen nie einfach unter der Leiste verschwinden).
   - Prüfpunkt als dezente Zeile („Prüfpunkt: 112 M“).
   - Feste Leiste unten: `−` (rückgängig), Hauptbutton, `+` (nur bei Schritten mit Zähler). Hauptbutton heißt „Runde geschafft“, „Reihe geschafft“ oder „Weiter“, je nach Schritt.
   Die **Sicherung** (eigene Seite, Zugang unten bei den Projekten) enthält Anleitungen, Projekte und Zähler: teilen oder kopieren, zum Wiederherstellen einfügen und prüfen. Wiederherstellen ergänzt und überschreibt Gleiches (Rückfrage mit „Achtung“), es löscht nichts. Von Anleitungen bleibt die neuere Fassung.
7. **Zähler:** Liste von Zählern mit Namen und Stand. Knopf „Neuer Zähler“ legt sofort einen an („Zähler 1“) und öffnet ihn. Mehrere laufen parallel, alles lokal, kein Bezug zu Anleitungen.
   - Zählerseite (eine pro Zähler, ohne Reiterleiste): große Zahl, großes `+1`, kleines `−1`, „Rückgängig“ (auch nach dem Zurücksetzen), „Zurücksetzen“. Mit Ziel: „von 40“, Balken und „Ziel erreicht“.
   - „Ändern“ oben rechts: eigene Seite für Name und optionales Ziel, wird beim Tippen gespeichert.
   - Löschen wie bei Projekten: in der Liste nach links wischen, Rückfrage mit „Achtung“.

**Gestaltung:** Ruhig, warm, viel Platz, eine Akzentfarbe für die Hauptaktion. Vorschlag: warmes Cremeweiß, dunkle Tintenfarbe, Tannengrün als Akzent, die beiden Zyklus-Kacheln in zwei sanften Pastelltönen. Ausdrücklich nicht das Burgund/Orange von LooseLoop übernehmen, die App soll kein Klon sein. Rundliche Überschriftenschrift, gut lesbare Textschrift, beide lokal eingebunden. Bedienelemente mindestens 56 px hoch. Mobile first, getestet bei 390 px Breite. Vor dem Gestalten die Skill `frontend-design` lesen, falls verfügbar.

## 5a. App-Gefühl (gilt für alle Phasen)

Die App soll sich wie eine iPhone-App anfühlen, nicht wie eine Webseite. Jede neue Seite und jedes neue Bedienelement hält sich daran.

**Zurück**
- Eine gemeinsame Komponente (`TopBar`), auf jeder Unterseite an derselben Stelle, gleich groß, gleich beschriftet („Zurück“). Die zwei Reiter-Startseiten haben keinen Zurück-Knopf.
- Zurück folgt der Seitenstruktur (`src/logic/navigation.ts`), nicht dem zufälligen Weg. Die Wischgeste vom Rand führt zum selben Ziel wie der Knopf, ohne Schleifen. Eine neue Seite wird dort eingeordnet.
- Neues Projekt: Anleitung → Überblick → Größe → Schrittansicht. Jeder Schritt lässt sich zurückgehen, die Auswahl bleibt erhalten.
- Ist im Projekt noch nichts gestrickt, führt Zurück aus der Schrittansicht zur Größenwahl (Größe vorausgewählt). Erneutes Bestätigen ändert dieses Projekt, es entsteht kein zweites.
- Sobald gestrickt wurde, führt Zurück zu den Projekten und die Größe bleibt fest. „Gestrickt“ heißt: Es gibt etwas rückgängig zu machen (auch ein Sprung im Menü).

**Berührung**
- Nichts ist markierbar außer in Textfeldern. Textfelder bleiben normal bedienbar (markieren, einsetzen).
- Kein Zoom durch Doppeltipp, kein grauer Tipp-Schatten, dafür ein sichtbarer gedrückter Zustand.

**iPhone-Verhalten**
- Menüs und Rückfragen kommen als Blatt von unten (`Sheet`), Löschen in Rot, „Abbrechen“ getrennt darunter. Keine Browser-Dialoge (`alert`, `confirm`, `prompt`).
- Safe Areas beachten. Die Seite selbst federt und scrollt nicht, gescrollt wird nur der Inhalt. Beim Zurückgehen steht die Liste wieder an derselben Stelle.

## 6. Schrittarten und Format

Siehe `docs/claude-projekt-anweisung.md`: Schrittarten (`instruction`, `rounds`, `cycle`, `openEnded`), Werteformate (ein Wert, Zahlenreihe aus dem PDF, Tabelle nach Größe), Platzhalter, `check`, Abschnitte mit `times`, `stripe`, `open`. Bei Widerspruch gilt die Beispieldatei `docs/beispiel-anleitung.json`, außer es ist ein Fehler in der Datei.

Zur Anzeige:
- Ein Schritt mit `count` oder `repeat` 0 oder null ist für diese Größe unsichtbar.
- `openEnded` zeigt einen offenen Rundenzähler. Eine Erinnerung `everyRounds: 32, times: 3` meldet in Runde 32, 64 und 96 „Abnahme 1/3“ usw. Die Annahme „erste Abnahme in Runde 32“ steht im Hinweis zur Umsetzung. Der Text der Anleitung gilt immer.
- `check.stitches` erscheint nach Abschluss des Schritts als Prüfpunkt.
- **Streifen (Phase 5):** Die App zählt jede geschaffte Runde mit (Schritte `rounds`, `cycle`, `openEnded` und `instruction` mit `countsAsRound`) und zeigt die laufende Farbe als Hinweis. Ein `color` am Schritt überschreibt die Anzeige. Abschnitt `restart` beginnt neu, `continue` läuft weiter. Die Anzeige lässt sich von Hand korrigieren. Sie ist nur ein Hinweis.

## 7. Nutzerstand

Eine Anleitung ist fest, ein **Projekt** ist Caros Stand dazu:

```
Project { id, patternId, patternContentVersion, size, name?, createdAt, updatedAt,
          cursor, history[], stripeOffset?, done }
Cursor  { sectionIndex, run, stepId, roundInStep, cycleIndex, roundInCycle }
Counter { id, name, value, goal?, history[] }   (manuelle Zähler, eigener Bereich)
```

- `size` wird beim Anlegen gesetzt. Sie lässt sich nur ändern, solange nichts gestrickt ist (Abschnitt 5a). Danach ändert sie sich nie, wer eine andere Größe will, legt ein neues Projekt an.
- `history` ist der Rückgängig-Speicher (die letzten etwa 200 Cursor-Stände).
- Wird eine Anleitung ersetzt, behält das Projekt den Cursor über die `stepId`. Existiert sie nicht mehr, springt es an den Anfang des Abschnitts.
- Fortschritt in Prozent: erledigte Einheiten durch alle Einheiten der gewählten Größe. Eine Einheit ist eine Instruktion, eine Runde einer `rounds`/`cycle`-Gruppe oder ein `openEnded`-Schritt (zählt als 1). Ausgeblendete Schritte zählen nicht.
- Der Gerätespeicher kann gelöscht werden (zum Beispiel beim Entfernen der Homescreen-App). Deshalb die Sicherung (Abschnitt 3, Punkt 14). Die Anleitungen selbst liegen außerdem weiter in Caros Claude-Chats.

## 8. Phasen

Jede Phase ist ein Review-Häppchen. Danach jeweils: `npm run validate && npm test && npm run build`, Bildschirm bei 390 px prüfen, lokal committen, kurz zusammenfassen und anhalten. Wenn ein Reviewer-Subagent (`code-reviewer`) verfügbar ist, nach jeder Phase einsetzen. Kein Push und kein Deploy ohne ausdrückliche Ansage von Fidel.

**Phase 0: Grundgerüst.** Vite/React/TS/Tailwind, Router, zwei Reiter (leer), PWA-Manifest und Icon-Platzhalter, `.gitignore` (enthält `local/`), `npm run dev|build|test|validate` laufen. Fertig, wenn die App im Browser startet und sich auf dem iPhone (`npm run dev -- --host`, gleiches WLAN) zum Homescreen hinzufügen lässt.

**Phase 1: Anleitung einlesen.** `src/schema.ts` (Zod) passend zu `docs/claude-projekt-anweisung.md`, Wert-Parser (Zahlenreihe, Tabelle, Einzelwert), Funktion „Schritt für Größe auflösen“ (Platzhalter ersetzen, `{count}` und `{repeat}`, 0 ausblenden), Tests. `npm run validate` prüft `docs/beispiel-anleitung.json` und, falls vorhanden, alle Dateien in `local/`. Screens Neue Anleitung (mit tolerantem Import und Fehlermeldungen), Anleitungen, Neues Projekt, Überblick, Größenwahl, Projekt anlegen, Platzhalter-Schrittansicht. Fertig, wenn die Beispieldatei einfügbar ist und fehlerhafte Eingaben (fehlende Größe, falsche Wertanzahl, unbekannter Platzhalter, andere `schemaVersion`) verständliche Meldungen ergeben. Für die Echtdaten-Tests liegt `local/frankie-sweater.json` bereit. Tests dazu mit `skipIf` überspringen, wenn die Datei fehlt (im öffentlichen Repo fehlt sie). Erwartete Werte aus dem PDF: Anschlag XS = 88, S = 88, M = 96; Raglan-Wiederholungen XS = 30, S = 31, 5XL = 33; Zunahmen am Rumpf XXS = 0 (ausgeblendet), XL = 3, 5XL = 14.

**Phase 2: Schrittansicht.** `instruction`, `rounds`, `cycle`, Fortschrittsbalken, Rückgängig, Speichern und Fortsetzen nach App-Neustart. Fertig, wenn Frankie in Größe XS von „Anschlag“ bis „Halsausschnitt fertig“ durchklickbar ist und der Raglan-Zyklus „1/2“ und „1/30“ anzeigt (Beispielanleitung entsprechend: „Streifen“ in Größe S zeigt Zyklus 1/4).

**Phase 3: Rest der Schrittarten.** `openEnded` mit Erinnerungen, Prüfpunkte, Abschnitte mit `times`, Abschnittsmenü (springen), Abschluss-Bildschirm. Fertig, wenn Frankie komplett durchlaufbar ist, die Ärmel zweimal erscheinen und in Größe XXS am Ärmel „Abnahme in Runde 32 (1/3)“ angezeigt wird.

**Zwischenrunde „App-Gefühl“ (vor Phase 4).** Die Regeln aus Abschnitt 5a umsetzen, ohne neue Funktionen. Fertig, wenn sie auf dem iPhone in Safari und als Homescreen-App stimmen.

**Phase 4: Manuelle Zähler.** Reiter „Zähler“. Fertig, wenn Anlegen, Zählen, Rückgängig, Zurücksetzen und Neustart ohne Datenverlust funktionieren.

**Phase 5: Feinschliff.** Sicherung (Export/Import als Text), Streifen-Anzeige, Wake-Lock-Schalter (auf dem iPhone testen, Verhalten kann je nach iOS-Version abweichen), Übergangsanimationen, Leerzustände, Fehlerseite. Fertig, wenn Caro die App eine Stunde echt benutzt hat und die Rückmeldung eingearbeitet ist.

**Phase 6: Veröffentlichen.** GitHub-Repo anlegen (öffentlich), vor dem ersten Push prüfen, dass nichts aus `local/`, keine PDFs und keine echten Anleitungstexte im Repo sind (`git ls-files` durchsehen). Deployment auf GitHub Pages per Actions-Workflow, Vite-`base` und PWA-Pfade passend. Jeden manuellen Schritt für Fidel nummeriert und in einfachen Worten erklären. Danach Installation auf Caros Handy (Adresse in Safari öffnen, Teilen, „Zum Home-Bildschirm“, im Flugmodus testen). Außerdem Caros Claude-Projekt einrichten lassen: eigenes Konto, Projekt anlegen, Anweisung einfügen, `beispiel-anleitung.json` hochladen. Fertig, wenn eine echte PDF von Caros Handy aus bis in die App gelangt ist.

## 9. Offene Annahmen

- Die App ist deutschsprachig und für iPhone gebaut, Stricken zuerst. Das Format lässt Häkeln später ohne Umbau zu (`craft`).
- Ärmel-Abnahmen: „in jeder 32. Runde“ wird als erste Abnahme in Runde 32 gelesen.
- Streifen am Ärmel beginnen laut Annahme am Ärmelanfang mit der Hauptfarbe (die Anleitung sagt nur „wie am Rumpf“).
- Wake Lock im installierten Homescreen-Modus und Verhalten des Gerätespeichers: auf dem Gerät prüfen.
- Ob das kostenlose Claude-Kontingent für längere Anleitungen reicht, zeigt der erste echte Versuch.
- Name der App ist vorläufig „Strickapp3000“, Icon und Farben sind Platzhalter bis Phase 5.
