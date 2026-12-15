import { describe, expect, it } from "vitest";
import {
  browseCatalogOf,
  browseCounts,
  browseItems,
  browseStatus,
  filterBrowse,
  groupBrowse,
  type BrowseItem,
} from "./browse";
import { cleanProgressEntry, setBookmark } from "./storage";
import { TEST_TASK_STATEMENTS, makeCatalog, makeQuestion } from "./test-helpers";
import type { ProgressMap } from "./types";

const catalog = makeCatalog(
  [
    makeQuestion("a", {
      domain: "D1",
      taskStatement: "1.2",
      question: "How to end an agentic loop?",
    }),
    makeQuestion("b", {
      domain: "D1",
      taskStatement: "1.1",
      question: "Which tool schema is best?",
    }),
    makeQuestion("c", { domain: "D1", question: "No task statement here" }),
    makeQuestion("d", { domain: "D3", question: "Where does the project config go?" }),
  ],
  { id: "cat" },
);

function progress(): ProgressMap {
  const map: ProgressMap = {
    "cat::a": cleanProgressEntry({ box: 1, wrong: 1, last: 1 }),
    "cat::b": cleanProgressEntry({ box: 3, right: 2, last: 1 }),
  };
  setBookmark(map, "cat", "b", true, 5);
  setBookmark(map, "cat", "d", true, 5);
  return map;
}

const items = () => browseItems(catalog, progress(), TEST_TASK_STATEMENTS);
const ids = (list: BrowseItem[]) => list.map((item) => item.question.id);

describe("browseCatalogOf", () => {
  it("takes the first catalog with its own questions", () => {
    const derived = makeCatalog([], { id: "part", progressId: "cat" });
    const fixed = makeCatalog([], { id: "samples", fixedRound: true });
    expect(browseCatalogOf([derived, fixed, catalog])?.id).toBe("cat");
  });

  it("is null when no catalog qualifies", () => {
    expect(browseCatalogOf([])).toBeNull();
    expect(browseCatalogOf([makeCatalog([], { fixedRound: true })])).toBeNull();
  });
});

describe("browseItems and browseStatus", () => {
  it("reads box, star and task statement of every question", () => {
    const [a, b, c, d] = items();
    expect(a).toMatchObject({ box: 1, isStarred: false, taskId: "1.2" });
    expect(b).toMatchObject({ box: 3, isStarred: true, taskId: "1.1" });
    expect(c).toMatchObject({ box: 0, taskId: null });
    expect(d).toMatchObject({ box: 0, isStarred: true });
  });

  it("names a mistake, a box and a new question", () => {
    const [a, b, c] = items();
    expect(browseStatus(a!)).toEqual({ kind: "mistake" });
    expect(browseStatus(b!)).toEqual({ kind: "box", box: 3 });
    expect(browseStatus(c!)).toEqual({ kind: "new" });
  });
});

describe("filterBrowse", () => {
  it("keeps everything for all and an empty text", () => {
    expect(ids(filterBrowse(items(), "all", ""))).toEqual(["a", "b", "c", "d"]);
  });

  it("filters mistakes, starred questions and a domain", () => {
    expect(ids(filterBrowse(items(), "mistakes", ""))).toEqual(["a"]);
    expect(ids(filterBrowse(items(), "starred", ""))).toEqual(["b", "d"]);
    expect(ids(filterBrowse(items(), "D1", ""))).toEqual(["a", "b", "c"]);
  });

  it("searches the question text, every word, any case", () => {
    expect(ids(filterBrowse(items(), "all", "AGENTIC loop"))).toEqual(["a"]);
    expect(ids(filterBrowse(items(), "all", "loop schema"))).toEqual([]);
  });

  it("combines a filter with a search text", () => {
    expect(ids(filterBrowse(items(), "starred", "config"))).toEqual(["d"]);
    expect(ids(filterBrowse(items(), "mistakes", "config"))).toEqual([]);
  });

  it("does not filter on a single letter", () => {
    expect(ids(filterBrowse(items(), "all", "x"))).toHaveLength(4);
  });

  it("finds a word that only the explanation holds", () => {
    const withExplanation = makeCatalog([
      makeQuestion("e", { explanation: "uses prompt caching" }),
    ]);
    const found = filterBrowse(
      browseItems(withExplanation, {}, TEST_TASK_STATEMENTS),
      "all",
      "caching",
    );
    expect(found).toHaveLength(1);
  });

  it("returns an empty list for an empty catalog", () => {
    expect(filterBrowse([], "all", "loop")).toEqual([]);
  });
});

describe("browseCounts", () => {
  it("counts every chip over all questions", () => {
    expect(browseCounts(items())).toMatchObject({
      all: 4,
      mistakes: 1,
      starred: 2,
      D1: 3,
      D2: 0,
      D3: 1,
    });
  });
});

describe("groupBrowse", () => {
  it("groups by domain in exam order and by task statement in order, unknown last", () => {
    const groups = groupBrowse(items());
    expect(groups.map((group) => group.domain)).toEqual(["D1", "D3"]);
    expect(groups[0]?.tasks.map((task) => task.taskId)).toEqual(["1.1", "1.2", null]);
    expect(groups[0]?.count).toBe(3);
  });

  it("numbers the rows through the whole list in the order shown", () => {
    const rows = groupBrowse(items()).flatMap((group) => group.tasks.flatMap((task) => task.rows));
    expect(rows.map((row) => [row.item.question.id, row.position])).toEqual([
      ["b", 1],
      ["a", 2],
      ["c", 3],
      ["d", 4],
    ]);
  });

  it("is empty without questions", () => {
    expect(groupBrowse([])).toEqual([]);
  });
});
