import { describe, expect, it } from "vitest";
import {
  historyMethod,
  isSameRoute,
  routeFromHash,
  routeToHash,
  showsTabBar,
  navOfRoute,
  tabOfRoute,
  type Route,
} from "./router";

const IDS = ["core-ccar-f", "my catalog/x"];

describe("routeToHash", () => {
  it("writes one address per screen", () => {
    expect(routeToHash({ name: "home" })).toBe("#home");
    expect(routeToHash({ name: "run" })).toBe("#run");
    expect(routeToHash({ name: "help" })).toBe("#help");
    expect(routeToHash({ name: "settings" })).toBe("#settings");
    expect(routeToHash({ name: "stats" })).toBe("#stats");
    expect(routeToHash({ name: "diagnostic" })).toBe("#diagnostic");
    expect(routeToHash({ name: "cards" })).toBe("#cards");
    expect(routeToHash({ name: "browse" })).toBe("#browse");
    expect(routeToHash({ name: "glossary" })).toBe("#glossary");
    expect(routeToHash({ name: "badges" })).toBe("#badges");
  });

  it("adds the task statement to the study notes address", () => {
    expect(routeToHash({ name: "learn", taskId: null })).toBe("#learn");
    expect(routeToHash({ name: "learn", taskId: "1.2" })).toBe("#learn/1.2");
  });

  it("includes the catalog id and escapes special characters", () => {
    expect(routeToHash({ name: "catalog", catalogId: "core-ccar-f" })).toBe("#catalog/core-ccar-f");
    expect(routeToHash({ name: "catalog", catalogId: "a b" })).toBe("#catalog/a%20b");
  });
});

describe("routeFromHash", () => {
  it("reads the screens that can be rebuilt", () => {
    expect(routeFromHash("#search", IDS)).toEqual({ name: "search" });
    expect(routeFromHash("#help", IDS)).toEqual({ name: "help" });
    expect(routeFromHash("#settings", IDS)).toEqual({ name: "settings" });
    expect(routeFromHash("#catalog/core-ccar-f", IDS)).toEqual({
      name: "catalog",
      catalogId: "core-ccar-f",
    });
  });

  it("reads statistics, diagnostic and study notes", () => {
    expect(routeFromHash("#stats", IDS)).toEqual({ name: "stats" });
    expect(routeFromHash("#diagnostic", IDS)).toEqual({ name: "diagnostic" });
    expect(routeFromHash("#learn", IDS)).toEqual({ name: "learn", taskId: null });
    expect(routeFromHash("#learn/1.2", IDS)).toEqual({ name: "learn", taskId: "1.2" });
    expect(routeFromHash("#learn/%E0%A4%A", IDS)).toEqual({ name: "learn", taskId: null });
  });

  it("reads the flashcards and round-trips them", () => {
    expect(routeFromHash("#cards", IDS)).toEqual({ name: "cards" });
    expect(routeFromHash("#browse", IDS)).toEqual({ name: "browse" });
    expect(routeFromHash("#glossary", IDS)).toEqual({ name: "glossary" });
    expect(routeFromHash("#badges", IDS)).toEqual({ name: "badges" });
    expect(routeFromHash(routeToHash({ name: "cards" }), IDS)).toEqual({ name: "cards" });
  });

  it("round-trips a catalog id with special characters", () => {
    const route: Route = { name: "catalog", catalogId: "my catalog/x" };
    expect(routeFromHash(routeToHash(route), IDS)).toEqual(route);
  });

  it("reads the Practice overview and the mock exam view of a catalog", () => {
    expect(routeFromHash("#practice", IDS)).toEqual({ name: "practice" });
    expect(routeToHash({ name: "practice" })).toBe("#practice");
    const exam: Route = { name: "catalog", catalogId: "core-ccar-f", view: "exam" };
    expect(routeToHash(exam)).toBe("#catalog/core-ccar-f/exam");
    expect(routeFromHash("#catalog/core-ccar-f/exam", IDS)).toEqual(exam);
    expect(routeFromHash("#catalog/core-ccar-f", IDS)).toEqual({
      name: "catalog",
      catalogId: "core-ccar-f",
    });
  });

  it("round-trips the exam view of a catalog id with special characters", () => {
    const route: Route = { name: "catalog", catalogId: "my catalog/x", view: "exam" };
    expect(routeFromHash(routeToHash(route), IDS)).toEqual(route);
  });

  it("leads home for the exam view of a catalog that does not exist", () => {
    expect(routeFromHash("#catalog/missing/exam", IDS)).toEqual({ name: "home" });
  });

  it("leads home for an empty, unknown or broken address", () => {
    for (const hash of ["", "#", "#nothing", "#catalog", "#catalog/", "#/", "#%E0%A4%A"]) {
      expect(routeFromHash(hash, IDS)).toEqual({ name: "home" });
    }
  });

  it("leads home for a catalog address with a broken escape", () => {
    expect(routeFromHash("#catalog/%E0%A4%A", IDS)).toEqual({ name: "home" });
  });

  it("leads home for a catalog that does not exist", () => {
    expect(routeFromHash("#catalog/gone", IDS)).toEqual({ name: "home" });
  });

  it("leads home for a round or result, which cannot be rebuilt", () => {
    expect(routeFromHash("#run", IDS)).toEqual({ name: "home" });
    expect(routeFromHash("#end", IDS)).toEqual({ name: "home" });
  });
});

describe("historyMethod", () => {
  const home: Route = { name: "home" };
  const catalog: Route = { name: "catalog", catalogId: "core-ccar-f" };

  it("replaces the first entry", () => {
    expect(historyMethod(null, home)).toBe("replace");
  });

  it("adds an entry for a new screen", () => {
    expect(historyMethod(home, catalog)).toBe("push");
    expect(historyMethod(catalog, { name: "run" })).toBe("push");
    expect(historyMethod(home, { name: "settings" })).toBe("push");
  });

  it("replaces the entry when the screen stays the same", () => {
    expect(historyMethod(catalog, catalog)).toBe("replace");
  });

  it("replaces a run entry instead of piling up behind it", () => {
    expect(historyMethod({ name: "run" }, { name: "end" })).toBe("replace");
    expect(historyMethod({ name: "run" }, home)).toBe("replace");
  });
});

describe("isSameRoute", () => {
  it("compares the catalog id too", () => {
    expect(
      isSameRoute({ name: "catalog", catalogId: "a" }, { name: "catalog", catalogId: "b" }),
    ).toBe(false);
    expect(isSameRoute({ name: "home" }, { name: "home" })).toBe(true);
  });
});

describe("tabOfRoute", () => {
  it("maps the home page to Home", () => {
    expect(tabOfRoute({ name: "home" })).toBe("home");
  });

  it("maps the catalog page and the diagnostic to Practice", () => {
    expect(tabOfRoute({ name: "catalog", catalogId: "core-ccar-f" })).toBe("practice");
    expect(tabOfRoute({ name: "diagnostic" })).toBe("practice");
  });

  it("maps the study notes to Notes, with or without a task statement", () => {
    expect(tabOfRoute({ name: "learn", taskId: null })).toBe("learn");
    expect(tabOfRoute({ name: "learn", taskId: "1.2" })).toBe("learn");
  });

  it("maps statistics and badges to the Stats tab", () => {
    expect(tabOfRoute({ name: "stats" })).toBe("stats");
    expect(tabOfRoute({ name: "badges" })).toBe("stats");
  });

  it("maps search, help and settings to More", () => {
    for (const route of [{ name: "search" }, { name: "help" }, { name: "settings" }] as Route[]) {
      expect(tabOfRoute(route)).toBe("more");
    }
  });

  it("keeps the overview and every way to practise on the Practice tab", () => {
    for (const route of [
      { name: "practice" },
      { name: "catalog", catalogId: "core-ccar-f" },
      { name: "catalog", catalogId: "core-ccar-f", view: "exam" },
      { name: "diagnostic" },
      { name: "browse" },
      { name: "cards" },
      { name: "glossary" },
    ] as Route[]) {
      expect(tabOfRoute(route)).toBe("practice");
    }
  });

  it("gives no tab for run and end", () => {
    for (const route of [{ name: "run" }, { name: "end" }] as Route[]) {
      expect(tabOfRoute(route)).toBeNull();
    }
  });
});

describe("navOfRoute", () => {
  it("names every place of the navigation", () => {
    expect(navOfRoute({ name: "help" })).toBe("help");
    expect(navOfRoute({ name: "settings" })).toBe("settings");
    expect(navOfRoute({ name: "search" })).toBe("search");
    expect(navOfRoute({ name: "practice" })).toBe("practice");
    expect(navOfRoute({ name: "glossary" })).toBe("practice");
    expect(navOfRoute({ name: "learn", taskId: "1.2" })).toBe("learn");
  });

  it("gives no place for run and end", () => {
    expect(navOfRoute({ name: "run" })).toBeNull();
    expect(navOfRoute({ name: "end" })).toBeNull();
  });
});

describe("showsTabBar", () => {
  it("hides the bar in a run and on the result", () => {
    expect(showsTabBar({ name: "run" })).toBe(false);
    expect(showsTabBar({ name: "end" })).toBe(false);
  });

  it("shows the bar on every other screen, also on Help, Settings and Diagnostic", () => {
    const routes: Route[] = [
      { name: "home" },
      { name: "catalog", catalogId: "core-ccar-f" },
      { name: "learn", taskId: null },
      { name: "cards" },
      { name: "browse" },
      { name: "glossary" },
      { name: "badges" },
      { name: "stats" },
      { name: "search" },
      { name: "help" },
      { name: "settings" },
      { name: "diagnostic" },
    ];
    for (const route of routes) expect(showsTabBar(route)).toBe(true);
  });
});
