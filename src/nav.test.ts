import { describe, expect, it } from "vitest";
import { mainItems, MORE_ITEMS, practiceRoute } from "./nav";
import { makeCatalog, makeQuestion } from "./test-helpers";

const catalog = (id: string, progressId?: string) =>
  makeCatalog([makeQuestion("q1")], { id, ...(progressId ? { progressId } : {}) });

describe("practiceRoute", () => {
  it("leads to the first source catalog", () => {
    expect(practiceRoute([catalog("main"), catalog("other")])).toEqual({
      name: "catalog",
      catalogId: "main",
    });
  });

  it("skips a catalog made from another one", () => {
    expect(practiceRoute([catalog("part", "main"), catalog("main")])).toEqual({
      name: "catalog",
      catalogId: "main",
    });
  });

  it("leads home when there is no source catalog", () => {
    expect(practiceRoute([])).toEqual({ name: "home" });
    expect(practiceRoute([catalog("part", "main")])).toEqual({ name: "home" });
  });
});

describe("navigation items", () => {
  it("has four tabs and names every place once", () => {
    const tabs = mainItems([catalog("main")]);
    const names = [...tabs, ...MORE_ITEMS].map((item) => item.name);
    expect(tabs).toHaveLength(4);
    expect(new Set(names).size).toBe(names.length);
  });
});
