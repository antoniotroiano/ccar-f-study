import { describe, expect, it } from "vitest";
import {
  mainItems,
  MORE_ITEMS,
  PRACTICE_GROUPS,
  PRACTICE_ROUTE,
  practiceEntries,
  practiceEntryOfRoute,
  practiceEntryTag,
  practiceRoute,
} from "./nav";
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
    const tabs = mainItems();
    const names = [...tabs, ...MORE_ITEMS].map((item) => item.name);
    expect(tabs).toHaveLength(4);
    expect(new Set(names).size).toBe(names.length);
  });

  it("leads the Practice tab to the overview and keeps Search, Help and Settings behind More", () => {
    expect(mainItems().find((item) => item.name === "practice")?.route).toEqual(PRACTICE_ROUTE);
    expect(MORE_ITEMS.map((item) => item.name)).toEqual(["search", "help", "settings"]);
  });
});

describe("practiceEntries", () => {
  const entries = practiceEntries([catalog("main")]);

  it("lists the six ways in two groups, Diagnostic first", () => {
    expect(entries.map((entry) => entry.name)).toEqual([
      "diagnostic",
      "questions",
      "exam",
      "browse",
      "cards",
      "glossary",
    ]);
    expect(PRACTICE_GROUPS).toEqual(["Test yourself", "Learn"]);
    expect(entries.slice(0, 3).every((entry) => entry.group === "Test yourself")).toBe(true);
    expect(entries.slice(3).every((entry) => entry.group === "Learn")).toBe(true);
  });

  it("leads Questions and the mock exam to the main catalog", () => {
    expect(entries.find((entry) => entry.name === "questions")?.route).toEqual({
      name: "catalog",
      catalogId: "main",
    });
    expect(entries.find((entry) => entry.name === "exam")?.route).toEqual({
      name: "catalog",
      catalogId: "main",
      view: "exam",
    });
  });

  it("falls back to home without a catalog", () => {
    const none = practiceEntries([]);
    expect(none.find((entry) => entry.name === "exam")?.route).toEqual({ name: "home" });
  });

  it("repeats the hint in the menu only for Diagnostic and Questions", () => {
    expect(entries.filter((entry) => entry.inMenu).map((entry) => entry.name)).toEqual([
      "diagnostic",
      "questions",
    ]);
  });
});

describe("practiceEntryOfRoute", () => {
  it("names the entry of a route", () => {
    expect(practiceEntryOfRoute({ name: "diagnostic" })).toBe("diagnostic");
    expect(practiceEntryOfRoute({ name: "browse" })).toBe("browse");
    expect(practiceEntryOfRoute({ name: "catalog", catalogId: "main" })).toBe("questions");
    expect(practiceEntryOfRoute({ name: "catalog", catalogId: "main", view: "exam" })).toBe("exam");
  });

  it("names none for the overview and for other places", () => {
    expect(practiceEntryOfRoute({ name: "practice" })).toBeNull();
    expect(practiceEntryOfRoute({ name: "stats" })).toBeNull();
  });
});

describe("practiceEntryTag", () => {
  const context = { hasDiagnostic: false, glossarySeen: 3, glossaryTotal: 61 };

  it("says where to start until the diagnostic was done", () => {
    expect(practiceEntryTag("diagnostic", context)).toBe("Start here");
    expect(practiceEntryTag("diagnostic", { ...context, hasDiagnostic: true })).toBeNull();
  });

  it("shows how far the glossary is, and nothing before the first term", () => {
    expect(practiceEntryTag("glossary", context)).toBe("3 of 61");
    expect(practiceEntryTag("glossary", { ...context, glossarySeen: 0 })).toBeNull();
  });

  it("has no mark for the other entries", () => {
    expect(practiceEntryTag("questions", context)).toBeNull();
    expect(practiceEntryTag("browse", context)).toBeNull();
  });
});
