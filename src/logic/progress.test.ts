import { describe, expect, it } from "vitest";
import exampleText from "../../docs/beispiel-anleitung.json?raw";
import { importPattern } from "./import";
import { useStore } from "../store";
import {
  advance,
  checkBefore,
  cursorAt,
  leaveStep,
  locate,
  percent,
  planSteps,
  reminders,
  sectionStart,
  type Cursor,
  type PlannedStep,
} from "./progress";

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
    const step = steps[locate(steps, cursor).index].step;
    cursor = (step.kind === "openEnded" ? leaveStep(steps, cursor) : advance(steps, cursor))!;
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
      // Bei „bis X cm“ geht es erst mit „Länge erreicht“ weiter.
      cursor = cursor.stepId === "c-length" ? leaveStep(steps, cursor) : advance(steps, cursor);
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

describe("„Stricke bis X cm“", () => {
  const steps = plan(exampleText, "S");

  it("zählt Runden mit dem Hauptknopf und geht nur mit leaveStep weiter", () => {
    let { cursor } = tapUntil(steps, "c-length");
    const before = percent(steps, cursor, false);
    for (let i = 0; i < 40; i++) cursor = advance(steps, cursor)!;
    expect(cursor).toMatchObject({ stepId: "c-length", roundInStep: 40 });
    expect(locate(steps, cursor).cursor.roundInStep).toBe(40);
    expect(percent(steps, cursor, false)).toBe(before);
    expect(leaveStep(steps, cursor)).toMatchObject({ stepId: "c-top-rib", roundInStep: 0 });
  });

  it("meldet Erinnerungen in Runde 32, 64, 96 und danach keine mehr", () => {
    const step = { reminders: [{ label: "Abnahme", everyRounds: 32, times: 3 }] } as never;
    expect(reminders(step, 1)).toEqual([{ text: "Abnahme in Runde 32 (1/3)", due: false }]);
    expect(reminders(step, 32)).toEqual([{ text: "Abnahme in Runde 32 (1/3)", due: true }]);
    expect(reminders(step, 33)).toEqual([{ text: "Abnahme in Runde 64 (2/3)", due: false }]);
    expect(reminders(step, 96)).toEqual([{ text: "Abnahme in Runde 96 (3/3)", due: true }]);
    expect(reminders(step, 97)).toEqual([]);
  });

  it("zeigt den Prüfpunkt des Schritts davor nur am Anfang des nächsten", () => {
    const index = steps.findIndex((p) => p.step.id === "c-top-rib");
    const start = cursorAt(steps[index]);
    const last = cursorAt(steps[index - 1]);
    expect(checkBefore(steps, index, start, last)).toBe(steps[index - 1].step.check);
    expect(checkBefore(steps, index, { ...start, roundInStep: 1 }, last)).toBeUndefined();
    // Nach einem Sprung im Menü war Caro nicht im Schritt davor.
    expect(checkBefore(steps, index, start, cursorAt(steps[0]))).toBeUndefined();
  });

  it("springt zu Abschnitten, auch zum zweiten Durchgang", () => {
    expect(sectionStart(steps, 0, 1)).toMatchObject({ stepId: "c-cast-on", run: 1 });
    expect(sectionStart(steps, 1, 0)).toMatchObject({ stepId: "f-weave-in" });
    expect(sectionStart(steps, 1, 1)).toBeNull();
  });

  it("Rückgängig nimmt Runden und „Länge erreicht“ zurück", () => {
    const result = importPattern(exampleText);
    if (!result.ok) throw new Error("Beispiel ungültig");
    const state = useStore.getState();
    state.savePattern(result.pattern);
    const id = state.createProject(result.pattern, "S");
    const get = () => useStore.getState().projects.find((p) => p.id === id)!;
    const all = planSteps(result.pattern, "S");
    useStore.setState((s) => ({
      projects: s.projects.map((p) =>
        p.id === id ? { ...p, cursor: tapUntil(all, "c-length").cursor } : p,
      ),
    }));
    const { completeUnit, finishStep, undo } = useStore.getState();
    completeUnit(id);
    completeUnit(id);
    expect(get().cursor).toMatchObject({ stepId: "c-length", roundInStep: 2 });
    finishStep(id);
    expect(get().cursor.stepId).toBe("c-top-rib");
    undo(id);
    expect(get().cursor).toMatchObject({ stepId: "c-length", roundInStep: 2 });
    undo(id);
    expect(get().cursor).toMatchObject({ stepId: "c-length", roundInStep: 1 });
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

  it("Ärmel kommen zweimal, XXS zeigt „Abnahme in Runde 32 (1/3)“ in Runde 32", () => {
    const steps = plan(frankieText, "XXS");
    expect(steps.filter((p) => p.step.id === "s-pick-up").map((p) => p.run)).toEqual([0, 1]);
    const { step } = steps.find((p) => p.step.id === "s-length")!;
    expect(reminders(step, 32).map((r) => r.text)).toEqual(["Abnahme in Runde 32 (1/3)"]);
  });

  it("ist in jeder Größe bis zum Ende durchlaufbar", () => {
    for (const size of ["XXS", "XL", "5XL"]) {
      const steps = plan(frankieText, size);
      let cursor: Cursor | null = cursorAt(steps[0]);
      let guard = 0;
      while (cursor && guard++ < 5000) {
        cursor = steps[locate(steps, cursor).index].step.kind === "openEnded"
          ? leaveStep(steps, cursor)
          : advance(steps, cursor);
      }
      expect(cursor).toBeNull();
    }
  });
});
