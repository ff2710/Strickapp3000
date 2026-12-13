// „Neustart ohne Datenverlust“: Der Store liest beim Laden, was auf dem Gerät liegt.
import { afterAll, describe, expect, it, vi } from "vitest";

const saved = new Map<string, string>();
let full = false;
const storage = {
  getItem: (key: string) => saved.get(key) ?? null,
  setItem: (key: string, value: string) => {
    if (full) throw new Error("QuotaExceededError");
    saved.set(key, value);
  },
  removeItem: (key: string) => saved.delete(key),
};
vi.stubGlobal("window", { localStorage: storage });
vi.stubGlobal("localStorage", storage);
afterAll(() => vi.unstubAllGlobals());

const KEY = "strickapp3000-v1";
const restart = async () => {
  vi.resetModules();
  return import("../store");
};

describe("Neustart", () => {
  it("lädt auch einen Stand von vor den Zählern und behält neue Zähler", async () => {
    saved.set(KEY, JSON.stringify({ state: { patterns: [], projects: [{ id: "alt" }] }, version: 1 }));
    let { useStore } = await restart();
    expect(useStore.getState().counters).toEqual([]);

    const id = useStore.getState().addCounter();
    useStore.getState().count(id, 1);
    ({ useStore } = await restart());
    expect(useStore.getState().projects).toMatchObject([{ id: "alt" }]);
    expect(useStore.getState().counters).toMatchObject([{ id, value: 1, history: [0] }]);
  });

  it("nimmt eine Änderung zurück, die nicht in den Speicher passt", async () => {
    saved.clear();
    const { useStore, trySave } = await restart();
    const id = useStore.getState().addCounter();
    full = true;
    expect(trySave(() => useStore.getState().count(id, 1))).toBe(false);
    full = false;
    expect(useStore.getState().counters[0].value).toBe(0);
  });
});
