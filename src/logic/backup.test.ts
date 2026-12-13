import { describe, expect, it } from "vitest";
import example from "../../docs/beispiel-anleitung.json";
import { patternSchema } from "../schema";
import { useStore } from "../store";
import { createBackup, readBackup, type Data } from "./backup";

const pattern = patternSchema.parse(example);
const empty: Data = { patterns: [], projects: [], counters: [] };

function filled(): Data {
  useStore.setState({ patterns: [pattern], projects: [], counters: [] });
  const id = useStore.getState().createProject(pattern, pattern.sizes[0]);
  useStore.getState().completeUnit(id);
  useStore.getState().count(useStore.getState().addCounter(), 1);
  const { patterns, projects, counters } = useStore.getState();
  return { patterns, projects, counters };
}

const read = (text: string, current = empty) => {
  const result = readBackup(text, current);
  if (!result.ok) throw new Error(result.error);
  return result;
};

describe("Sicherung", () => {
  it("bringt alles unverändert zurück, auch mit Text drumherum", () => {
    const data = filled();
    expect(read(`Meine Sicherung:\n${createBackup(data)}\n`).merged).toEqual(data);
  });

  it("behält, was nicht in der Sicherung steht, und die neuere Fassung der Anleitung", () => {
    const data = filled();
    const newer = { ...pattern, contentVersion: 2 };
    const current: Data = {
      patterns: [newer],
      projects: [{ ...data.projects[0], id: "anderes" }],
      counters: [{ ...data.counters[0], value: 9 }],
    };
    const { merged } = read(createBackup(data), current);
    expect(merged.patterns).toEqual([newer]);
    expect(merged.projects.map((p) => p.id)).toEqual(["anderes", data.projects[0].id]);
    expect(merged.counters).toEqual(data.counters);
  });

  it("lehnt Unbrauchbares mit einer Meldung ab", () => {
    const text = createBackup(filled());
    for (const bad of ["", "hallo", text.slice(0, -20), JSON.stringify(example)]) {
      expect(readBackup(bad, empty).ok).toBe(false);
    }
    const orphan = createBackup({ ...filled(), patterns: [] });
    expect(readBackup(orphan, empty).ok).toBe(false);
  });
});
