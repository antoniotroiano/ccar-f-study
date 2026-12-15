import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyCompletion,
  availableQuestionCount,
  boxDistribution,
  countMistakes,
  countStarred,
  canPractiseDiagnosticRow,
  diagnosticAdvice,
  diagnosticRows,
  isDiagnosticStale,
  nextBox,
  pickFromPool,
  recordFinishedRound,
  saveDiagnosticResult,
  selectDiagnosticQuestions,
  selectMistakeQuestions,
  selectRoundQuestions,
  selectStarredQuestions,
  selectWeakQuestions,
} from "./learning";
import { buildQuestion, calculateResults, createRound, rateAnswer, submitAnswer } from "./quiz";
import {
  KEY_HISTORY,
  KEY_PROGRESS,
  loadDiagnostics,
  loadHistory,
  loadProgress,
  loadRounds,
  progressEntry,
  saveHistory,
  setBookmark,
  saveProgress,
} from "./storage";
import {
  TEST_TASK_STATEMENTS,
  makeCatalog,
  makeFullCatalog,
  makeHistory,
  makeQuestion,
} from "./test-helpers";
import type { ProgressMap, Round } from "./types";

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

function inBox(box: number): ProgressMap[string] {
  return { box, right: 0, wrong: 0, last: 1, byDevice: {} };
}

describe("nextBox", () => {
  it("sends wrong and guessed answers to box 1", () => {
    expect(nextBox(4, "again")).toBe(1);
    expect(nextBox(4, "guessed")).toBe(1);
  });

  it("keeps the box for Unsure and moves up one for Sure", () => {
    expect(nextBox(3, "unsure")).toBe(3);
    expect(nextBox(3, "sure")).toBe(4);
  });

  it("stops at the highest box", () => {
    expect(nextBox(5, "sure")).toBe(5);
  });

  it("treats a question without box as box 1", () => {
    expect(nextBox(0, "unsure")).toBe(1);
    expect(nextBox(0, "sure")).toBe(2);
  });
});

describe("pickFromPool", () => {
  const catalog = makeCatalog(Array.from({ length: 20 }, (_, index) => makeQuestion(`q${index}`)));

  function progressOf(boxes: Record<string, number>): ProgressMap {
    const progress: ProgressMap = {};
    for (const [id, box] of Object.entries(boxes)) progress[`test::${id}`] = inBox(box);
    return progress;
  }

  it("fills about half the round with new questions when enough exist", () => {
    const seen = Object.fromEntries(catalog.questions.slice(0, 10).map((q) => [q.id, 2]));
    const picked = pickFromPool(catalog, catalog.questions, 10, progressOf(seen));
    const newOnes = picked.filter((question) => !(question.id in seen));
    expect(picked).toHaveLength(10);
    expect(newOnes).toHaveLength(5);
  });

  it.each([
    [0.25, 3],
    [0.5, 5],
    [0.75, 8],
  ])("a share of %s gives %s new questions in a round of 10", (share, expectedNew) => {
    const seen = Object.fromEntries(catalog.questions.slice(0, 10).map((q) => [q.id, 2]));
    const picked = pickFromPool(catalog, catalog.questions, 10, progressOf(seen), share);
    expect(picked).toHaveLength(10);
    expect(picked.filter((question) => !(question.id in seen))).toHaveLength(expectedNew);
  });

  it("fills the round with seen questions when too few new ones exist for a high share", () => {
    const seen = Object.fromEntries(catalog.questions.slice(0, 18).map((q) => [q.id, 2]));
    const picked = pickFromPool(catalog, catalog.questions, 10, progressOf(seen), 0.75);
    expect(picked).toHaveLength(10);
    expect(picked.filter((question) => !(question.id in seen))).toHaveLength(2);
  });

  it("takes only seen questions when no new ones exist, whatever the share", () => {
    const seen = Object.fromEntries(catalog.questions.map((q) => [q.id, 2]));
    const picked = pickFromPool(catalog, catalog.questions, 10, progressOf(seen), 0.75);
    expect(picked).toHaveLength(10);
  });

  it("lets the other group fill the gap when one is too small", () => {
    const seen = Object.fromEntries(catalog.questions.slice(0, 2).map((q) => [q.id, 2]));
    const picked = pickFromPool(catalog, catalog.questions, 10, progressOf(seen));
    expect(picked).toHaveLength(10);
    expect(picked.filter((question) => question.id in seen)).toHaveLength(2);
  });

  it("takes the lowest boxes first among seen questions", () => {
    const boxes = Object.fromEntries(catalog.questions.map((q, index) => [q.id, (index % 5) + 1]));
    const picked = pickFromPool(catalog, catalog.questions, 4, progressOf(boxes));
    expect(picked.map((question) => boxes[question.id])).toEqual([1, 1, 1, 1]);
  });

  it("returns every question when the pool is smaller than the round", () => {
    expect(pickFromPool(catalog, catalog.questions.slice(0, 3), 10, {})).toHaveLength(3);
    expect(pickFromPool(catalog, [], 10, {})).toEqual([]);
  });

  it("does not repeat a question", () => {
    const picked = pickFromPool(catalog, catalog.questions, 20, {});
    expect(new Set(picked.map((question) => question.id)).size).toBe(20);
  });
});

describe("selectRoundQuestions", () => {
  const catalog = makeCatalog([
    makeQuestion("a", { domain: "D1", scenario: "s1", taskStatement: "1.1" }),
    makeQuestion("b", { domain: "D2", scenario: "s1", taskStatement: "1.2" }),
    makeQuestion("c", { domain: "D2", scenario: "s2" }),
  ]);
  const ids = (filter: string) =>
    selectRoundQuestions(catalog, filter, 10, {}, TEST_TASK_STATEMENTS)
      .map((question) => question.id)
      .sort();

  it("limits the round to a domain, a scenario or a task statement", () => {
    expect(ids("all")).toEqual(["a", "b", "c"]);
    expect(ids("D2")).toEqual(["b", "c"]);
    expect(ids("scenario:s1")).toEqual(["a", "b"]);
    expect(ids("task:1.2")).toEqual(["b"]);
  });

  it("counts the available questions for a focus", () => {
    expect(availableQuestionCount(catalog, "D2", TEST_TASK_STATEMENTS)).toBe(2);
    expect(availableQuestionCount(catalog, "D5", TEST_TASK_STATEMENTS)).toBe(0);
  });
});

describe("selectDiagnosticQuestions", () => {
  const catalog = makeFullCatalog(10);

  it("picks 20 questions by the domain weights", () => {
    const picked = selectDiagnosticQuestions(catalog, {});
    const count = (domain: string) =>
      picked.filter((question) => question.domain === domain).length;
    expect(picked).toHaveLength(20);
    expect([count("D1"), count("D2"), count("D3"), count("D4"), count("D5")]).toEqual([
      5, 4, 4, 4, 3,
    ]);
  });

  it("prefers questions that were never answered", () => {
    const seen = catalog.questions.filter((q) => q.domain === "D1").slice(0, 5);
    const progress: ProgressMap = {};
    for (const question of seen) progress[`test::${question.id}`] = inBox(3);
    const picked = selectDiagnosticQuestions(catalog, progress);
    expect(picked.filter((question) => seen.includes(question))).toEqual([]);
  });

  it("uses all questions of a small domain", () => {
    expect(selectDiagnosticQuestions(makeFullCatalog(2), {})).toHaveLength(10);
  });
});

describe("diagnosticAdvice", () => {
  it("names the two weakest domains below 100 percent", () => {
    const advice = diagnosticAdvice({
      D1: { correct: 1, wrong: 3 },
      D2: { correct: 4, wrong: 0 },
      D3: { correct: 2, wrong: 2 },
      D4: { correct: 3, wrong: 1 },
    });
    expect(advice.start.map((item) => item.domain)).toEqual(["D1", "D3"]);
    expect(advice.rated).toHaveLength(4);
  });

  it("leaves out domains with too few answers", () => {
    const advice = diagnosticAdvice({ D1: { correct: 0, wrong: 1 }, D2: { correct: 1, wrong: 1 } });
    expect(advice.rated.map((item) => item.domain)).toEqual(["D2"]);
  });

  it("has no recommendation when everything is right", () => {
    expect(diagnosticAdvice({ D1: { correct: 4, wrong: 0 } }).start).toEqual([]);
  });
});

describe("diagnosticRows", () => {
  it("puts the domains to start with first, then the others weakest first, then the unrated", () => {
    const rows = diagnosticRows({
      D1: { correct: 3, wrong: 1 },
      D2: { correct: 4, wrong: 0 },
      D3: { correct: 1, wrong: 3 },
      D4: { correct: 0, wrong: 1 },
      D5: { correct: 2, wrong: 2 },
    });
    expect(rows.map((row) => row.domain)).toEqual(["D3", "D5", "D1", "D2", "D4"]);
    expect(rows.filter((row) => row.isStart).map((row) => row.domain)).toEqual(["D3", "D5"]);
    expect(rows.find((row) => row.domain === "D4")).toMatchObject({ isRated: false, total: 1 });
  });

  it("keeps the order of the domains for equal rates", () => {
    const rows = diagnosticRows({ D2: { correct: 2, wrong: 2 }, D1: { correct: 2, wrong: 2 } });
    expect(rows.map((row) => row.domain)).toEqual(["D1", "D2"]);
  });

  it("marks nothing to start with when everything was right", () => {
    const rows = diagnosticRows({ D1: { correct: 4, wrong: 0 }, D2: { correct: 3, wrong: 0 } });
    expect(rows.some((row) => row.isStart)).toBe(false);
  });

  it("has no row for a domain without answers and none at all for an empty result", () => {
    expect(diagnosticRows({ D1: { correct: 1, wrong: 1 } }).map((row) => row.domain)).toEqual([
      "D1",
    ]);
    expect(diagnosticRows({})).toEqual([]);
  });
});

describe("isDiagnosticStale", () => {
  const now = new Date(2026, 11, 15, 12).getTime();
  const daysBefore = (days: number) => new Date(2026, 11, 15 - days, 12).getTime();

  it("is fresh up to 30 days and out of date after", () => {
    expect(isDiagnosticStale(daysBefore(30), now)).toBe(false);
    expect(isDiagnosticStale(daysBefore(31), now)).toBe(true);
  });

  it("is fresh for a result from today or from the future, and for an invalid time", () => {
    expect(isDiagnosticStale(daysBefore(0), now)).toBe(false);
    expect(isDiagnosticStale(daysBefore(-5), now)).toBe(false);
    expect(isDiagnosticStale(Number.NaN, now)).toBe(false);
  });
});

describe("canPractiseDiagnosticRow", () => {
  const base = {
    domain: "D1",
    correct: 4,
    total: 4,
    rate: 100,
    isRated: true,
    isStart: false,
  } as const;

  it("is false for a domain answered right throughout", () => {
    expect(canPractiseDiagnosticRow(base)).toBe(false);
  });

  it("is true below 100 percent and for a domain with too few answers", () => {
    expect(canPractiseDiagnosticRow({ ...base, correct: 3, rate: 75 })).toBe(true);
    expect(canPractiseDiagnosticRow({ ...base, correct: 1, total: 1, isRated: false })).toBe(true);
  });
});

describe("mistakes", () => {
  const catalog = makeCatalog([
    makeQuestion("a", { domain: "D1" }),
    makeQuestion("b", { domain: "D2" }),
    makeQuestion("c", { domain: "D2" }),
    makeQuestion("d", { domain: "D2" }),
  ]);
  const progress: ProgressMap = {
    "test::a": inBox(1),
    "test::b": inBox(1),
    "test::c": inBox(2),
  };

  it("holds only the questions in box 1", () => {
    expect(countMistakes(catalog, "all", progress, TEST_TASK_STATEMENTS)).toBe(2);
    expect(countMistakes(catalog, "D2", progress, TEST_TASK_STATEMENTS)).toBe(1);
  });

  it("selects up to the round length", () => {
    expect(selectMistakeQuestions(catalog, "all", 1, progress, TEST_TASK_STATEMENTS)).toHaveLength(
      1,
    );
    expect(selectMistakeQuestions(catalog, "all", 10, progress, TEST_TASK_STATEMENTS)).toHaveLength(
      2,
    );
  });
});

describe("selectWeakQuestions", () => {
  it("picks only from domains the statistics mark as weak", () => {
    const catalog = makeFullCatalog(4);
    const history = makeHistory("test", "D3", Array(10).fill(false)).map((item, index) => ({
      ...item,
      questionId: `d3-${index % 4}`,
    }));
    saveHistory(history);
    const context = { allCatalogs: [catalog], taskStatements: TEST_TASK_STATEMENTS };
    const picked = selectWeakQuestions(catalog, 10, {}, context);
    expect(picked).toHaveLength(4);
    expect(picked.every((question) => question.domain === "D3")).toBe(true);
  });

  it("returns nothing when no domain is weak", () => {
    const catalog = makeFullCatalog(4);
    const context = { allCatalogs: [catalog], taskStatements: TEST_TASK_STATEMENTS };
    expect(selectWeakQuestions(catalog, 10, {}, context)).toEqual([]);
  });
});

describe("applyCompletion", () => {
  function roundWith(selected: number[], rating: "sure" | "unsure" | "guessed" | null): Round {
    const catalog = makeCatalog([makeQuestion("a", { correct: [0] })]);
    const round = createRound(catalog, catalog.questions, "all", 1, false, "mixed");
    submitAnswer(
      round,
      0,
      selected.map((index) =>
        round.questions[0]!.options.findIndex((o) => o.originalIndex === index),
      ),
    );
    if (rating) rateAnswer(round, 0, rating);
    return round;
  }

  it("moves a Sure answer up one box and counts it as right", () => {
    saveProgress({ "test::a": inBox(2) });
    expect(applyCompletion(roundWith([0], "sure"), 0, 500)).toBe(true);
    const entry = progressEntry(loadProgress(), "test", "a");
    expect(entry).toMatchObject({ box: 3, right: 1, wrong: 0, last: 500 });
    expect(loadHistory()[0]).toMatchObject({ correct: true, mode: "learn", t: 500 });
  });

  it("keeps the box for Unsure and counts it as right", () => {
    saveProgress({ "test::a": inBox(3) });
    applyCompletion(roundWith([0], "unsure"), 0);
    expect(progressEntry(loadProgress(), "test", "a")).toMatchObject({ box: 3, right: 1 });
  });

  it("sends a guessed answer to box 1 and counts it as wrong", () => {
    saveProgress({ "test::a": inBox(4) });
    applyCompletion(roundWith([0], "guessed"), 0);
    expect(progressEntry(loadProgress(), "test", "a")).toMatchObject({
      box: 1,
      right: 0,
      wrong: 1,
    });
    expect(loadHistory()[0]?.correct).toBe(false);
  });

  it("sends a wrong answer to box 1", () => {
    saveProgress({ "test::a": inBox(4) });
    applyCompletion(roundWith([1], null), 0);
    expect(progressEntry(loadProgress(), "test", "a")).toMatchObject({ box: 1, wrong: 1 });
  });

  it("does nothing for a right answer that is not rated yet", () => {
    expect(applyCompletion(roundWith([0], null), 0)).toBe(false);
    expect(loadProgress()).toEqual({});
  });

  it("moves the box of a repeat but does not count it as an answer", () => {
    saveProgress({ "test::a": inBox(1) });
    const round = roundWith([0], "sure");
    round.questions[0] = buildQuestion(round.catalog.questions[0]!, [0, 1, 2, 3], 1);
    applyCompletion(round, 0);
    expect(progressEntry(loadProgress(), "test", "a")).toMatchObject({
      box: 2,
      right: 0,
      wrong: 0,
    });
    expect(loadHistory()).toEqual([]);
  });

  it("stores under the shared progress id of a derived catalog", () => {
    const catalog = makeCatalog([makeQuestion("a")], { id: "core-d1", progressId: "core" });
    const round = createRound(catalog, catalog.questions, "all", 1, false, "mixed");
    submitAnswer(round, 0, [round.questions[0]!.options.findIndex((o) => o.originalIndex === 1)]);
    applyCompletion(round, 0);
    expect(Object.keys(loadProgress())).toEqual(["core::a"]);
  });

  it("puts both keys back when storing fails, so box and statistics stay consistent", () => {
    saveProgress({ "test::a": inBox(2) });
    saveHistory([]);
    const before = [localStorage.getItem(KEY_PROGRESS), localStorage.getItem(KEY_HISTORY)];
    const original = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
      if (key === KEY_PROGRESS) throw new Error("quota");
      return original.call(this, key, value);
    });
    expect(applyCompletion(roundWith([0], "sure"), 0)).toBe(false);
    expect([localStorage.getItem(KEY_PROGRESS), localStorage.getItem(KEY_HISTORY)]).toEqual(before);
  });
});

describe("recordFinishedRound", () => {
  it("stores length, correct count and percent", () => {
    const catalog = makeCatalog([makeQuestion("a"), makeQuestion("b")]);
    const round = createRound(catalog, catalog.questions, "all", 2, false, "mixed");
    round.questions.forEach((question, index) => {
      const right = question.options.findIndex((option) => option.isCorrect);
      submitAnswer(round, index, [index === 0 ? right : (right + 1) % 4]);
      if (index === 0) rateAnswer(round, 0, "sure");
    });
    expect(recordFinishedRound(round, calculateResults(round), 42)).toBe(true);
    expect(loadRounds()).toEqual([
      { t: 42, catalogId: "test", length: 2, correct: 1, percent: 50 },
    ]);
  });
});

describe("saveDiagnosticResult", () => {
  it("keeps only the latest result per catalog", () => {
    const base = {
      total: 4,
      correct: 0,
      wrong: 0,
      guessed: 0,
      percent: 0,
      wrongQuestions: [],
      ratingCounts: { again: 0, guessed: 0, unsure: 0, sure: 0 },
      questionIds: [],
    };
    saveDiagnosticResult("core", { ...base, perDomain: { D1: { correct: 1, wrong: 1 } } }, 10);
    saveDiagnosticResult("core", { ...base, perDomain: { D2: { correct: 2, wrong: 0 } } }, 20);
    expect(loadDiagnostics()).toEqual({
      core: { t: 20, perDomain: { D2: { correct: 2, wrong: 0 } } },
    });
  });

  it("stores nothing when the round had no answers", () => {
    const empty = {
      total: 0,
      correct: 0,
      wrong: 0,
      guessed: 0,
      percent: 0,
      perDomain: {},
      wrongQuestions: [],
      ratingCounts: { again: 0, guessed: 0, unsure: 0, sure: 0 },
      questionIds: [],
    };
    expect(saveDiagnosticResult("core", empty, 5)).toBe(true);
    expect(loadDiagnostics()).toEqual({});
  });
});

describe("boxDistribution", () => {
  it("counts questions per box and skips unanswered ones", () => {
    saveProgress({ "core::a": inBox(1), "core::b": inBox(1), "core::c": inBox(5) });
    expect(boxDistribution("core", ["a", "b", "c", "d"])).toEqual({ 1: 2, 2: 0, 3: 0, 4: 0, 5: 1 });
  });
});

describe("starred questions", () => {
  const catalog = makeFullCatalog();
  const [first, second] = catalog.questions;
  const third = catalog.questions[22]; // first question of D2

  function starred(...questions: (typeof first)[]): ProgressMap {
    const progress: ProgressMap = {};
    for (const question of questions) {
      setBookmark(progress, catalog.id, question!.id, true, 10);
    }
    return progress;
  }

  it("counts only starred questions, in any box", () => {
    const progress = starred(first!, second!);
    progress[`${catalog.id}::${first!.id}`] = {
      ...progress[`${catalog.id}::${first!.id}`]!,
      box: 5,
    };
    expect(countStarred(catalog, "all", progress, TEST_TASK_STATEMENTS)).toBe(2);
  });

  it("does not count a question whose star was removed", () => {
    const progress = starred(first!, third!);
    setBookmark(progress, catalog.id, first!.id, false, 20);
    expect(countStarred(catalog, "all", progress, TEST_TASK_STATEMENTS)).toBe(1);
  });

  it("is empty without stars", () => {
    expect(countStarred(catalog, "all", {}, TEST_TASK_STATEMENTS)).toBe(0);
    expect(selectStarredQuestions(catalog, "all", 10, {}, TEST_TASK_STATEMENTS)).toEqual([]);
  });

  it("cuts to the round length and takes only starred questions", () => {
    const progress = starred(first!, second!, third!);
    const picked = selectStarredQuestions(catalog, "all", 2, progress, TEST_TASK_STATEMENTS);
    expect(picked).toHaveLength(2);
    expect(new Set(picked.map((question) => question.id)).size).toBe(2);
    const all = selectStarredQuestions(catalog, "all", 10, progress, TEST_TASK_STATEMENTS);
    expect(all).toHaveLength(3);
  });

  it("respects the focus", () => {
    const progress = starred(first!, second!, third!);
    const inDomain = selectStarredQuestions(catalog, "D2", 10, progress, TEST_TASK_STATEMENTS);
    expect(inDomain.map((question) => question.id)).toEqual([third!.id]);
    expect(countStarred(catalog, "D1", progress, TEST_TASK_STATEMENTS)).toBe(2);
  });
});
