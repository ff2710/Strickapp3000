import { describe, expect, it } from "vitest";
import example from "../../docs/beispiel-anleitung.json";
import { patternSchema } from "../schema";
import { advance, cursorAt, planSteps, type Cursor } from "./progress";
import { lastActive, summarize } from "./summary";

const pattern = patternSchema.parse(example);
const size = pattern.sizes[0];
const plan = planSteps(pattern, size);

describe("summarize", () => {
  it("nennt am Anfang den ersten Abschnitt mit 0 %", () => {
    const result = summarize(pattern, { size, cursor: cursorAt(plan[0]), done: false });
    expect(result.percent).toBe(0);
    expect(result.section).toBe(pattern.sections[0].timesLabels?.[0] ?? pattern.sections[0].title);
  });

  it("zeigt im Zyklus Zyklus und Runde", () => {
    let cursor: Cursor = cursorAt(plan[0]);
    while (plan.find((p) => p.step.id === cursor.stepId)!.step.kind !== "cycle") cursor = advance(plan, cursor)!;
    expect(summarize(pattern, { size, cursor, done: false }).detail.at(-1)).toMatch(/Zyklus 1 von \d+, (Runde|Reihe) 1 von \d+/);
  });
});

describe("lastActive", () => {
  const now = new Date(2026, 11, 13, 0, 30);
  const at = (...date: [number, number, number, number?]) => new Date(...date).toISOString();

  it("zählt Kalendertage", () => {
    expect(lastActive(at(2026, 11, 13, 0), now)).toBe("Heute");
    expect(lastActive(at(2026, 11, 12, 23), now)).toBe("Gestern");
    expect(lastActive(at(2026, 11, 10), now)).toBe("Vor 3 Tagen");
    expect(lastActive(at(2026, 10, 1), now)).toBe("1. November");
    expect(lastActive(at(2025, 10, 1), now)).toBe("1. November 2025");
  });
});
