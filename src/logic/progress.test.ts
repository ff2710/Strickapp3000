import { describe, expect, it } from "vitest";
import exampleText from "../../docs/beispiel-anleitung.json?raw";
import { importPattern } from "./import";
import { advance, cursorAt, locate, percent, planSteps, type Cursor, type PlannedStep } from "./progress";

const localFiles = import.meta.glob<string>("../../local/frankie-sweater.json", {
  eager: true,
  query: "?raw",
  import: "default",
});
const frankieText = Object.values(localFiles)[0];

function plan(text: string, size: string): PlannedStep[] {
  const result = importPattern(text);
  if (!result.ok) throw new Error(result.errors.join("\n"));
  return planSteps(result.pattern, size);
}

/** Tippt so lange, bis der Schritt erreicht ist. */
function tapUntil(steps: PlannedStep[], stepId: string) {
  let cursor: Cursor = cursorAt(steps[0]);
  let taps = 0;
  while (cursor.stepId !== stepId) {
    cursor = advance(steps, cursor)!;
    taps++;
  }
  return { cursor, taps };
}

describe("Weiterklicken", () => {
  const steps = plan(exampleText, "S");

  it("zählt Runden und Zyklen", () => {
    let { cursor } = tapUntil(steps, "c-stripes");
    expect(steps[locate(steps, cursor).index].step.repeat).toBe(4);
    for (let i = 0; i < 4; i++) cursor = advance(steps, cursor)!;
    expect(cursor).toMatchObject({ stepId: "c-stripes", cycleIndex: 1, roundInCycle: 0 });
  });

  it("läuft bis zum Ende, mit beiden Stulpen, und der Fortschritt steigt", () => {
    let cursor: Cursor | null = cursorAt(steps[0]);
    let last = 0;
    const runs = new Set<number>();
    while (cursor) {
      const now = percent(steps, cursor, false);
      expect(now).toBeGreaterThanOrEqual(last);
      expect(now).toBeLessThan(100);
      last = now;
      if (cursor.stepId === "c-cast-on") runs.add(cursor.run);
      cursor = advance(steps, cursor);
    }
    expect([...runs]).toEqual([0, 1]);
  });

  it("behält den Stand, wenn die Anleitung ersetzt wird", () => {
    const old = { ...tapUntil(steps, "c-rib").cursor, roundInStep: 99 };
    expect(locate(steps, old).cursor).toMatchObject({ stepId: "c-rib", roundInStep: 9 });
    const gone = { ...old, stepId: "weg", sectionIndex: 1 };
    expect(locate(steps, gone).cursor.stepId).toBe("f-weave-in");
    const second = { ...gone, sectionIndex: 0, run: 1 };
    expect(locate(steps, second).cursor).toMatchObject({ stepId: "c-cast-on", run: 1 });
    expect(locate(steps, { ...gone, sectionIndex: 9 }).cursor.stepId).toBe("f-weave-in");
  });
});

describe.skipIf(!frankieText)("Echtdaten (nur lokal)", () => {
  it("läuft in XS bis zum Halsausschnitt und zeigt Zyklus 1/30 mit 2 Runden", () => {
    const steps = plan(frankieText, "XS");
    tapUntil(steps, "y-neck-done");
    const { cursor } = tapUntil(steps, "y-raglan");
    const { step } = steps[locate(steps, cursor).index];
    expect([step.rounds!.length, step.repeat]).toEqual([2, 30]);
  });
});
