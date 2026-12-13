# Veröffentlichen und einrichten

Deine Schritte, in dieser Reihenfolge. Teil A geht schon heute.

## A. Caros Claude-Projekt anlegen

Das Projekt gehört in **Caros eigenes Claude-Konto**. Projekte teilen geht nur in den Tarifen Team und Enterprise, und dein Passwort solltest du nicht weitergeben. Setzt euch also zusammen hin, Caro ist angemeldet. Ein kostenloses Konto reicht zum Ausprobieren.

1. Am Rechner ist es am einfachsten: claude.ai öffnen, Caro meldet sich an (oder legt ein Konto an).
2. Links auf **Projekte** (Projects), dann **Neues Projekt** (New project).
3. Name: **Anleitungen für Strickapp3000**. Genau so steht er auch in der App unter „So geht’s“.
4. Im Projekt bei **Anweisungen** (Instructions) den Text aus `claude-projekt-anweisung.md` einfügen, aber nur den Teil **unter der waagrechten Linie**. Am Mac legt dieser Befehl im Projektordner genau den Teil in die Zwischenablage:

```bash
sed '1,/^---$/d' docs/claude-projekt-anweisung.md | pbcopy
```

   Sitzt ihr an Caros Gerät, schick den Text vorher rüber (er ist nicht geheim).
5. Bei den **Dateien** des Projekts (Project knowledge / Files) die Datei `beispiel-anleitung.json` hochladen.
6. Test: neuer Chat im Projekt, eine PDF hochladen. Kommt am Ende ein Textblock, den man kopieren kann, passt alles.

**Später:** Ändert sich das Format der Anleitungen, muss der Text bei „Anweisungen“ und die Beispieldatei dort ersetzt werden.

## B. Vor dem ersten Hochladen entscheiden

Das Repo wird öffentlich, samt der ganzen bisherigen Versionsgeschichte. Darin stehen:

- die Vornamen **Caro** und **Fidel** (Pläne, Kommentare, vier Fehlermeldungen der App),
- deine E-Mail-Adresse als Autor jedes Commits (lässt sich vor dem ersten Push durch die `noreply`-Adresse von GitHub ersetzen),
- der Name deines GitHub-Kontos, auch als Teil der App-Adresse,
- der Name der echten Testanleitung, einige Zahlen daraus und eine Zahlenreihe (kein Anleitungstext).

Ist das nicht in Ordnung, sag es **vor** dem ersten Push. Danach lässt es sich nicht zuverlässig zurückholen.

## C. Auf GitHub veröffentlichen

Auf diesem Mac sind zwei GitHub-Konten angemeldet. Entscheide vorher, welches die App bekommen soll, und melde dich im Browser mit genau diesem an. Am besten eines ohne andere eigene Webseiten auf `github.io`, denn die könnten den Speicher der App mitlesen.

1. Auf github.com ein neues Repository **Strickapp3000** anlegen: **Public**, ohne README, ohne .gitignore, ohne Lizenz.
2. Im neuen Repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Sag Claude Code „jetzt pushen“ und gib die Adresse des Repositorys an. Erst dann wird etwas hochgeladen.
4. Im Reiter **Actions** warten, bis „Veröffentlichen“ grün ist (wenige Minuten). Die Adresse der App steht danach unter Settings → Pages.

Ab dann gilt: **Jeder Push auf `main` veröffentlicht die neue Fassung.** Caro muss danach die App ganz schließen und neu öffnen, manchmal zweimal.

Konto und Repository danach **nicht umbenennen**: Die installierte App zeigt sonst ins Leere. Geht es nicht anders, vorher eine Sicherung machen.

## D. Auf Caros iPhone

1. Die Adresse in **Safari** öffnen.
2. **Teilen → Zum Home-Bildschirm**.
3. App vom Home-Bildschirm öffnen, dann Flugmodus an, App schließen und neu öffnen: Sie muss trotzdem starten.
4. Testen, was nur mit der echten Adresse geht: „Bildschirm anlassen“ (Menü beim Stricken) und „Sicherung teilen“.
5. Eine echte PDF im Claude-Projekt umwandeln und in die App einfügen. Danach ist Phase 6 fertig.

Die Homescreen-App und Safari haben getrennte Speicher. Caro sollte immer die App vom Home-Bildschirm benutzen.
