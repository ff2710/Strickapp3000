import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { card, primary, Screen, secondary } from "../components/ui";
import { importPattern } from "../logic/import";
import type { CheckResult } from "../logic/validate";
import type { Pattern } from "../schema";
import { trySave, useStore } from "../store";

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Zwischenablage mit Ersatzweg, weil sie über http (Test im WLAN) fehlt. */
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

export default function NeueAnleitungScreen() {
  const navigate = useNavigate();
  const openedDirectly = useLocation().key === "default";
  const patterns = useStore((s) => s.patterns);
  const projects = useStore((s) => s.projects);
  const savePattern = useStore((s) => s.savePattern);
  const [text, setText] = useState("");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const change = (next: string) => {
    setText(next);
    setResult(null);
    setCopied(false);
    setSaveError(false);
  };

  const paste = async () => {
    try {
      change(await navigator.clipboard.readText());
    } catch {
      // Abgelehnt: dann bleibt das Einfügen von Hand ins Feld.
    }
  };

  const pattern: Pattern | null = result?.ok ? result.pattern : null;
  const exists = patterns.some((p) => p.id === pattern?.id);
  // Eine neue Fassung darf keine Größe verlieren, in der schon gestrickt wird.
  const lostSizes = pattern
    ? [
        ...new Set(
          projects
            .filter((p) => p.patternId === pattern.id && !pattern.sizes.includes(p.size))
            .map((p) => p.size),
        ),
      ]
    : [];

  const save = () => {
    if (!trySave(() => savePattern(pattern!))) return setSaveError(true);
    // Zurück dorthin, wo Caro herkam, damit "Zurück" nicht im Kreis führt.
    if (openedDirectly) navigate("/anleitungen", { replace: true });
    else navigate(-1);
  };

  const errorText =
    result && !result.ok
      ? `Die App meldet beim Einfügen:\n${result.errors.join("\n")}`
      : lostSizes.length > 0
        ? `Die App meldet beim Einfügen:\nGröße ${lostSizes.join(", ")} fehlt, dazu gibt es aber ein Projekt.`
        : null;

  return (
    <Screen title="Neue Anleitung" back>
      {navigator.clipboard?.readText !== undefined && (
        <button className={secondary} onClick={paste}>
          Einfügen
        </button>
      )}
      <textarea
        className="h-56 w-full rounded-2xl border-2 border-tanne/30 bg-white p-3 text-base"
        placeholder="Hier den Text aus Claude einfügen"
        aria-label="Text der Anleitung"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        value={text}
        onChange={(event) => change(event.target.value)}
      />

      {!result && (
        <button className={primary} onClick={() => setResult(importPattern(text))}>
          Prüfen und speichern
        </button>
      )}

      {errorText && (
        <>
          <div className={`${card} border-2 border-red-700/40`} role="alert">
            <h2 className="mb-2 text-lg font-semibold">Das klappt noch nicht</h2>
            <ul className="space-y-1 text-lg break-words">
              {errorText
                .split("\n")
                .slice(1, 7)
                .map((line) => (
                  <li key={line}>{line}</li>
                ))}
            </ul>
            {errorText.split("\n").length > 7 && <p className="text-tinte/60">und weitere</p>}
            <p className="mt-2 text-tinte/60">Kopiere die Meldung und schicke sie Claude.</p>
          </div>
          <button className={primary} onClick={async () => setCopied(await copy(errorText))}>
            {copied ? "Kopiert" : "Meldung kopieren"}
          </button>
        </>
      )}

      {pattern && lostSizes.length === 0 && (
        <>
          <div className={card} role="status">
            <p className="text-xl font-semibold">{pattern.title}</p>
            <p className="text-lg">
              {plural(pattern.sizes.length, "Größe", "Größen")},{" "}
              {plural(pattern.sections.length, "Abschnitt", "Abschnitte")}
            </p>
            {exists && <p className="mt-2 text-lg">Diese Anleitung hast du schon. Ersetzen?</p>}
          </div>
          {saveError && (
            <p className="text-lg text-red-800" role="alert">
              Speichern hat nicht geklappt. Vielleicht ist der Speicher voll.
            </p>
          )}
          <button className={primary} onClick={save}>
            {exists ? "Ersetzen" : "Speichern"}
          </button>
        </>
      )}
    </Screen>
  );
}
