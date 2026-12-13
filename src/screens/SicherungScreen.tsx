import { useState } from "react";
import { card, primary, Screen, secondary, Sheet, SheetGroup, sheetRow } from "../components/ui";
import { createBackup, readBackup, type ReadResult } from "../logic/backup";
import { copy } from "../logic/clipboard";
import { trySave, useStore } from "../store";

const counts = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function SicherungScreen() {
  const restore = useStore((s) => s.restore);
  const [text, setText] = useState("");
  const [result, setResult] = useState<ReadResult | null>(null);
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState("");

  const backup = () => createBackup(useStore.getState());

  const share = async () => {
    try {
      await navigator.share({ text: backup() });
      setMessage("");
    } catch (error) {
      // Abgebrochen ist kein Fehler.
      if ((error as Error).name !== "AbortError") setMessage("Teilen ging nicht. Nimm „Sicherung kopieren“.");
    }
  };
  const copyBackup = async () =>
    setMessage(
      (await copy(backup())) ? "Kopiert. Füge den Text jetzt in eine Notiz ein." : "Kopieren ging nicht.",
    );

  const change = (next: string) => {
    setText(next);
    setResult(null);
    setMessage("");
  };
  const paste = async () => {
    try {
      change(await navigator.clipboard.readText());
    } catch {
      // Abgelehnt: dann bleibt das Einfügen von Hand ins Feld.
    }
  };

  const confirm = () => {
    setAsking(false);
    // Frisch mit dem aktuellen Stand zusammenführen.
    const fresh = readBackup(text, useStore.getState());
    if (!fresh.ok) return setResult(fresh);
    if (!trySave(() => restore(fresh.merged))) {
      return setMessage("Speichern hat nicht geklappt. Vielleicht ist der Speicher voll.");
    }
    change("");
    setMessage("Wiederhergestellt.");
  };

  const canShare = typeof navigator.share === "function";

  return (
    <Screen title="Sicherung" back>
      <p className="text-lg">Alles liegt nur auf diesem Handy. Sichere ab und zu und leg den Text in deine Notizen.</p>
      {canShare && (
        <button className={primary} onClick={share}>
          Sicherung teilen
        </button>
      )}
      <button className={canShare ? secondary : primary} onClick={copyBackup}>
        Sicherung kopieren
      </button>
      {message && (
        <p className="text-lg font-semibold" role="status">
          {message}
        </p>
      )}

      <h2 className="pt-4 text-xl font-semibold">Wiederherstellen</h2>
      {navigator.clipboard?.readText !== undefined && (
        <button className={secondary} onClick={paste}>
          Einfügen
        </button>
      )}
      <textarea
        className="h-32 w-full rounded-2xl border-2 border-tanne/30 bg-white p-3 text-base"
        placeholder="Hier deine Sicherung einfügen"
        aria-label="Text der Sicherung"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        value={text}
        onChange={(event) => change(event.target.value)}
      />
      {!result && (
        <button className={secondary} disabled={!text.trim()} onClick={() => setResult(readBackup(text, useStore.getState()))}>
          Sicherung prüfen
        </button>
      )}
      {result && !result.ok && (
        <p className={`${card} text-lg`} role="alert">
          {result.error}
        </p>
      )}
      {result?.ok && (
        <>
          <div className={`${card} text-lg`} role="status">
            <p className="font-semibold">
              Sicherung vom {new Date(result.createdAt).toLocaleDateString("de-DE", { dateStyle: "long" })}
            </p>
            <p>
              {counts(result.data.patterns.length, "Anleitung", "Anleitungen")},{" "}
              {counts(result.data.projects.length, "Projekt", "Projekte")},{" "}
              {counts(result.data.counters.length, "Zähler", "Zähler")}
            </p>
          </div>
          <button className={primary} onClick={() => setAsking(true)}>
            Wiederherstellen
          </button>
        </>
      )}

      {asking && (
        <Sheet label="Wiederherstellen" onClose={() => setAsking(false)}>
          <SheetGroup>
            <div className="space-y-2 p-4 text-center text-lg">
              <p className="font-semibold">Achtung</p>
              <p>Was es schon gibt, bekommt den Stand aus der Sicherung. Neueres geht dabei verloren.</p>
              <p className="text-tinte/60">Alles andere bleibt.</p>
            </div>
            <button className={`${sheetRow} text-red-700`} onClick={confirm}>
              Wiederherstellen
            </button>
          </SheetGroup>
        </Sheet>
      )}
    </Screen>
  );
}
