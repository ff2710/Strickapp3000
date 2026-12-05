import { describe, expect, it } from "vitest";
import { TABS } from "./BottomNav";

describe("BottomNav", () => {
  it("hat genau die zwei Reiter Projekte und Zähler", () => {
    expect(TABS.map((tab) => tab.label)).toEqual(["Projekte", "Zähler"]);
  });
});
