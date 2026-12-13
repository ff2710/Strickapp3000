import { describe, expect, it } from "vitest";
import { useStore } from "../store";
import { nextName } from "./counter";

const state = () => useStore.getState();
const only = () => state().counters[0];

describe("Zähler", () => {
  it("zählt, geht nicht unter 0 und lässt sich auch nach dem Zurücksetzen rückgängig machen", () => {
    useStore.setState({ counters: [] });
    const id = state().addCounter();
    state().count(id, -1);
    expect(only()).toMatchObject({ value: 0, history: [] });
    state().count(id, 1);
    state().count(id, 1);
    state().resetCounter(id);
    expect(only().value).toBe(0);
    state().undoCounter(id);
    expect(only().value).toBe(2);
    state().undoCounter(id);
    expect(only().value).toBe(1);
  });

  it("merkt sich Name und Ziel und zählt nur den gemeinten Zähler", () => {
    useStore.setState({ counters: [] });
    const a = state().addCounter();
    const b = state().addCounter();
    state().editCounter(a, { name: "Ärmel", goal: 40 });
    state().count(a, 1);
    expect(state().counters).toMatchObject([
      { name: "Ärmel", goal: 40, value: 1 },
      { id: b, name: "Zähler 2", value: 0 },
    ]);
    state().removeCounter(a);
    expect(state().counters.map((c) => c.id)).toEqual([b]);
  });

  it("vergibt die erste freie Nummer", () => {
    expect(nextName([{ name: "Zähler 2" }])).toBe("Zähler 1");
  });
});
