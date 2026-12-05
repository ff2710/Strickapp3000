import { describe, expect, it } from "vitest";
import exampleText from "../../docs/beispiel-anleitung.json?raw";
import { importPattern } from "./import";
import { firstStep, resolveStep } from "./resolve";
import { checkPattern, WRONG_VERSION } from "./validate";
import { splitSeries, valueForSize, valueProblem } from "./values";

const sizes = ["S", "M", "L"];
// Nur im eigenen Ordner vorhanden, nie im Repo.
const localFiles = import.meta.glob<string>("../../local/frankie-sweater.json", {
  eager: true,
  query: "?raw",
  import: "default",
});
const frankieText = Object.values(localFiles)[0];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function errorsAfter(change: (data: any) => void): string[] {
  const data = JSON.parse(exampleText);
  change(data);
  const result = checkPattern(data);
  return result.ok ? [] : result.errors;
}

function example() {
  const result = importPattern(exampleText);
  if (!result.ok) throw new Error(result.errors.join("\n"));
  return result.pattern;
}

describe("Werte", () => {
  it("liest Zahlenreihen, Tabellen und Einzelwerte", () => {
    expect(splitSeries("84 (88) 88")).toEqual(["84", "88", "88"]);
    expect(valueForSize("22-25 (25-28) 28-31", sizes, "M")).toBe("25-28");
    expect(valueForSize({ S: 56, M: 60, L: 64 }, sizes, "L")).toBe(64);
    expect(valueForSize(8, sizes, "M")).toBe(8);
    expect(valueForSize("8", sizes, "L")).toBe("8");
  });

  it("meldet falsche Anzahl und fehlende Größe", () => {
    expect(valueProblem("1 2", sizes)).toBe("2 Werte gefunden, 3 erwartet");
    expect(valueProblem({ S: 1, M: 2 }, sizes)).toBe("Größe L fehlt");
    expect(valueProblem({ S: 1, M: 2, L: 3, XL: 4 }, sizes)).toBe("unbekannte Größe XL");
  });
});

describe("Einfügen", () => {
  it("nimmt die Beispieldatei an", () => {
    expect(example().id).toBe("beispiel-stulpen");
  });

  it("ignoriert Zäune und Text drumherum", () => {
    const wrapped = `Hier {name} ist sie:\n\`\`\`json\n${exampleText}\n\`\`\`\nKopiere den Block.`;
    expect(importPattern(wrapped).ok).toBe(true);
  });

  it("meldet leeren, abgeschnittenen, beschädigten und fremden Text", () => {
    for (const input of ["", "Hallo", exampleText.slice(0, 500), '{"a": 1,}', '{"a": 1}']) {
      const result = importPattern(input);
      expect(result.ok, input.slice(0, 20)).toBe(false);
      if (!result.ok) expect(result.errors[0]).toMatch(/Claude/);
    }
  });
});

describe("Fehlermeldungen", () => {
  it("fehlende Größe in einer Tabelle", () => {
    expect(errorsAfter((d) => (d.sections[0].steps[0].values.castOn = { S: 56, M: 60 }))).toEqual([
      "Schritt c-cast-on, Feld castOn: Größe L fehlt",
    ]);
  });

  it("falsche Wertanzahl", () => {
    expect(errorsAfter((d) => (d.sections[0].steps[3].repeat = "4 5"))).toEqual([
      "Schritt c-stripes, Feld repeat: 2 Werte gefunden, 3 erwartet",
    ]);
  });

  it("unbekannter Platzhalter", () => {
    expect(errorsAfter((d) => (d.sections[1].steps[0].text = "Stricke {foo} M."))).toEqual([
      "Schritt f-weave-in: unbekannter Platzhalter {foo}",
    ]);
  });

  it("andere schemaVersion", () => {
    expect(errorsAfter((d) => (d.schemaVersion = 2))).toEqual([WRONG_VERSION]);
  });

  it("fehlendes Feld und unbekannte Schrittart mit Ort", () => {
    expect(errorsAfter((d) => delete d.sections[0].steps[1].text)).toEqual([
      "Schritt c-rib, Feld text: fehlt",
    ]);
    expect(errorsAfter((d) => (d.sections[0].steps[1].kind = "x"))).toEqual([
      "Schritt c-rib, Feld kind: unbekannte Schrittart",
    ]);
  });

  it("falsches Trennzeichen", () => {
    for (const series of ["56/60/64", "56, 60, 64", "56,60,64"]) {
      expect(errorsAfter((d) => (d.sections[0].steps[0].values.castOn = series))[0]).toContain(
        "Leerzeichen",
      );
    }
    expect(valueProblem("3,5", sizes)).toBeNull();
    expect(valueProblem("22-25", sizes)).toBeNull();
  });

  it("unbekanntes Feld und fehlende Liste", () => {
    expect(errorsAfter((d) => (d.sections[0].steps[4].reminder = []))).toEqual([
      "Schritt c-length: unbekanntes Feld reminder",
    ]);
    expect(errorsAfter((d) => delete d.sections[0].steps)).toEqual([
      "Abschnitt cuff, Feld steps: fehlt",
    ]);
  });

  it("offene Schritte ohne Länge oder mit Abstand 0", () => {
    expect(errorsAfter((d) => (d.sections[0].steps[4].untilCm = null))).toHaveLength(1);
    expect(errorsAfter((d) => (d.sections[0].steps[4].reminders[0].everyRounds = 0))).toHaveLength(1);
  });

  it("Größe ohne einen einzigen Schritt", () => {
    expect(
      errorsAfter((d) => {
        d.sections = [d.sections[1]];
        d.sections[0].steps = [{ id: "x", kind: "rounds", count: "0 1 1", text: "re" }];
      }),
    ).toEqual(["Für Größe S gibt es keinen Schritt"]);
  });

  it("doppelte Kennung und unbekannte Farbe", () => {
    expect(errorsAfter((d) => (d.sections[1].steps[0].id = "c-rib"))).toEqual([
      "Schritt c-rib: Kennung doppelt vergeben",
    ]);
    expect(errorsAfter((d) => (d.sections[0].steps[1].color = "pink"))).toEqual([
      "Schritt c-rib: unbekannte Farbe „pink“",
    ]);
  });
});

describe("Schritt für Größe auflösen", () => {
  it("ersetzt Platzhalter, count und repeat", () => {
    const [castOn, rib, , stripes] = example().sections[0].steps;
    expect(resolveStep(castOn, sizes, "M")?.text).toContain("Schlage 60 M");
    expect(resolveStep(castOn, sizes, "M")?.check?.stitches).toBe("60");
    expect(resolveStep(rib, sizes, "S")?.text).toContain("Stricke 10 Runden");
    expect(resolveStep(stripes, sizes, "S")?.repeat).toBe(4);
  });

  it("blendet Schritte mit 0 oder null aus", () => {
    const step = { id: "x", kind: "rounds" as const, text: "{count}", count: "0 2 2" };
    expect(resolveStep(step, sizes, "S")).toBeNull();
    expect(resolveStep({ ...step, count: null }, sizes, "M")).toBeNull();
    expect(resolveStep(step, sizes, "M")?.text).toBe("2");
  });

  it("findet den ersten Schritt", () => {
    expect(firstStep(example(), "S")?.step.id).toBe("c-cast-on");
  });
});

describe.skipIf(!frankieText)("Echtdaten (nur lokal)", () => {
  const load = () => {
    const result = importPattern(frankieText);
    if (!result.ok) throw new Error(result.errors.join("\n"));
    return result.pattern;
  };
  const resolve = (id: string, size: string) => {
    const pattern = load();
    const step = pattern.sections.flatMap((s) => s.steps).find((s) => s.id === id)!;
    return resolveStep(step, pattern.sizes, size);
  };

  it("hat die Werte aus dem PDF", () => {
    expect(["XS", "S", "M"].map((s) => resolve("y-cast-on", s)?.check?.stitches)).toEqual([
      "88",
      "88",
      "96",
    ]);
    expect(["XS", "S", "5XL"].map((s) => resolve("y-raglan", s)?.repeat)).toEqual([30, 31, 33]);
    expect(resolve("y-raglan-trunk", "XXS")).toBeNull();
    expect(resolve("y-raglan-trunk", "XL")?.repeat).toBe(3);
    expect(resolve("y-raglan-trunk", "5XL")?.repeat).toBe(14);
  });

  it("lässt in keiner Größe Platzhalter übrig", () => {
    const pattern = load();
    for (const size of pattern.sizes) {
      for (const step of pattern.sections.flatMap((s) => s.steps)) {
        expect(JSON.stringify(resolveStep(step, pattern.sizes, size))).not.toMatch(/\{[a-zA-Z]+\}/);
      }
    }
  });
});
