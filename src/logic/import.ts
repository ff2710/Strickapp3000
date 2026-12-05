// Holt die Anleitung aus eingefügtem Text, auch mit Code-Zäunen und Sätzen drumherum.
import { checkPattern, type CheckResult } from "./validate";

const INCOMPLETE = "Der Text ist unvollständig. Kopiere den ganzen Block aus Claude.";

/** Ende der Klammer, die bei start beginnt, oder -1. Klammern in Anführungszeichen zählen nicht. */
function closingBrace(text: string, start: number): number {
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const char = text[i];
    if (inString) {
      if (char === "\\") i++;
      else if (char === '"') inString = false;
    } else if (char === '"') inString = true;
    else if (char === "{") depth++;
    else if (char === "}" && --depth === 0) return i;
  }
  return -1;
}

export function importPattern(input: string): CheckResult {
  const fail = (message: string): CheckResult => ({ ok: false, errors: [message] });
  if (!input.trim()) return fail("Das Feld ist leer. Füge zuerst den Text aus Claude ein.");

  // Nur "{ gefolgt von Anführungszeichen" kann der Anfang der Anleitung sein, nicht "{name}" im Satz.
  const starts = /\{\s*"/g;
  let broken: string | null = null;
  let other: CheckResult | null = null;
  for (let match = starts.exec(input); match; match = starts.exec(input)) {
    const end = closingBrace(input, match.index);
    if (end === -1) return fail(INCOMPLETE);
    try {
      const result = checkPattern(JSON.parse(input.slice(match.index, end + 1)));
      if (result.ok || input.slice(match.index, end).includes('"sections"')) return result;
      other ??= result;
    } catch {
      broken ??=
        "Der Text ist beschädigt und lässt sich nicht lesen. Kopiere den Block in Claude noch einmal.";
    }
    starts.lastIndex = end + 1;
  }
  if (broken) return fail(broken);
  return other ?? fail("Hier ist keine Anleitung zu finden. Kopiere den ganzen Block aus Claude.");
}
