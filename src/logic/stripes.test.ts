import { describe, expect, it } from "vitest";
import example from "../../docs/beispiel-anleitung.json";
import { patternSchema } from "../schema";
import { useStore } from "../store";
import { planSteps } from "./progress";
import { stripeAt } from "./stripes";

// Die Beispielanleitung hat keine Streifen-Anzeige, hier bekommt sie eine.
const pattern = patternSchema.parse({
  ...example,
  stripe: { pattern: [{ color: "main", rounds: 3 }, { color: "contrast", rounds: 1 }] },
  sections: [
    {
      id: "a",
      title: "Ärmel",
      times: 2,
      stripe: "restart",
      steps: [
        { id: "open", kind: "openEnded", text: "bis 5 cm", untilCm: 5 },
        { id: "one", kind: "instruction", text: "eine Reihe", countsAsRound: true },
        { id: "rest", kind: "rounds", count: 8, text: "weiter" },
      ],
    },
  ],
});
const size = pattern.sizes[0];
const plan = planSteps(pattern, size);

const project = () => useStore.getState().projects[0];
const stripe = () =>
  stripeAt(pattern, plan, project().cursor, project().openRounds, project().stripeOffsets);
const start = () => {
  useStore.setState({ patterns: [pattern], projects: [] });
  return useStore.getState().createProject(pattern, size);
};

describe("Streifen", () => {
  it("zählt über Schritte hinweg, auch die Runden bis X cm, und beginnt je Ärmel neu", () => {
    const id = start();
    const { completeUnit, finishStep } = useStore.getState();
    expect(stripe()).toEqual({ color: "Hauptfarbe", round: 1, rounds: 3 });
    completeUnit(id);
    completeUnit(id);
    completeUnit(id);
    expect(stripe()).toEqual({ color: "Streifenfarbe", round: 1, rounds: 1 });
    finishStep(id);
    expect(stripe()?.color).toBe("Streifenfarbe"); // nur der Schrittwechsel, keine Runde
    completeUnit(id);
    expect(stripe()).toEqual({ color: "Hauptfarbe", round: 1, rounds: 3 });
    for (let i = 0; i < 8; i++) completeUnit(id);
    expect(project().cursor.run).toBe(1);
    expect(stripe()).toEqual({ color: "Hauptfarbe", round: 1, rounds: 3 });
  });

  it("merkt Runden auch, wenn der nächste Durchgang mit demselben Schritt beginnt", () => {
    const only = { ...pattern, sections: [{ ...pattern.sections[0], steps: [pattern.sections[0].steps[0]] }] };
    useStore.setState({ patterns: [only], projects: [] });
    const id = useStore.getState().createProject(only, size);
    useStore.getState().completeUnit(id);
    useStore.getState().completeUnit(id);
    useStore.getState().finishStep(id);
    expect(project().openRounds).toEqual({ "open:0": 2 });
  });

  it("lässt sich von Hand verschieben, auch rückwärts", () => {
    const id = start();
    useStore.getState().shiftStripe(id, 0, 0, -1);
    expect(stripe()?.color).toBe("Streifenfarbe");
    useStore.getState().shiftStripe(id, 0, 0, 2);
    expect(stripe()).toEqual({ color: "Hauptfarbe", round: 2, rounds: 3 });
  });
});
