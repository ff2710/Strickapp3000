import { describe, expect, it } from "vitest";
import example from "../../docs/beispiel-anleitung.json";
import { patternSchema } from "../schema";
import { useStore } from "../store";
import { chain, isUnstarted, reusable } from "./navigation";

const project = (history: unknown[], done = false) => ({ id: "p1", patternId: "muster", history, done });

describe("chain", () => {
  it("hat für jede Seite die Seiten darüber", () => {
    expect(chain("/", [])).toEqual(["/"]);
    expect(chain("/zaehler", [])).toEqual(["/zaehler"]);
    expect(chain("/zaehler/a/aendern", [])).toEqual(["/zaehler", "/zaehler/a", "/zaehler/a/aendern"]);
    expect(chain("/anleitungen/neu", [])).toEqual(["/", "/anleitungen", "/anleitungen/neu"]);
    expect(chain("/neu/muster/groesse/", [])).toEqual(["/", "/neu", "/neu/muster", "/neu/muster/groesse"]);
  });

  it("hängt ein Projekt ohne Gestricktes hinter die Größenwahl", () => {
    const below = ["/", "/neu", "/neu/muster", "/neu/muster/groesse", "/projekt/p1"];
    expect(chain("/projekt/p1", [project([])])).toEqual(below);
    expect(chain("/projekt/p1/ueberblick", [project([])])).toEqual([...below, "/projekt/p1/ueberblick"]);
  });

  it("führt von einem gestrickten oder fertigen Projekt zu den Projekten", () => {
    expect(chain("/projekt/p1", [project([{}])])).toEqual(["/", "/projekt/p1"]);
    expect(chain("/projekt/p1", [project([], true)])).toEqual(["/", "/projekt/p1"]);
    expect(chain("/projekt/fehlt", [])).toEqual(["/", "/projekt/fehlt"]);
  });
});

describe("reusable", () => {
  const list = [project([])];

  it("ändert das geöffnete Projekt nur bei derselben Anleitung", () => {
    const draft = { projectId: "p1", createdId: null };
    expect(reusable(list, draft, "muster")?.id).toBe("p1");
    expect(reusable(list, draft, "anderes")).toBeUndefined();
  });

  it("lässt im selben Durchgang auch die Anleitung wechseln", () => {
    expect(reusable(list, { projectId: "p1", createdId: "p1" }, "anderes")?.id).toBe("p1");
  });

  it("fasst Gestricktes nie an", () => {
    expect(reusable([project([{}])], { projectId: "p1", createdId: "p1" }, "muster")).toBeUndefined();
  });
});

describe("configureProject", () => {
  const pattern = patternSchema.parse(example);
  const [first, second] = pattern.sizes;

  it("ändert die Größe desselben Projekts, solange nichts gestrickt ist", () => {
    useStore.setState({ patterns: [pattern], projects: [] });
    const id = useStore.getState().createProject(pattern, first);
    useStore.getState().configureProject(id, pattern, second);
    expect(useStore.getState().projects).toHaveLength(1);
    expect(useStore.getState().projects[0].size).toBe(second);
  });

  it("lässt die Größe fest, sobald gestrickt wurde", () => {
    useStore.setState({ patterns: [pattern], projects: [] });
    const id = useStore.getState().createProject(pattern, first);
    useStore.getState().completeUnit(id);
    useStore.getState().configureProject(id, pattern, second);
    expect(useStore.getState().projects[0].size).toBe(first);
    expect(isUnstarted(useStore.getState().projects[0])).toBe(false);
  });
});
