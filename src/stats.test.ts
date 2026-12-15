import { beforeEach, describe, expect, it } from "vitest";
import {
  allCatalogIds,
  canDiagnose,
  computeStats,
  domainLight,
  groupStatementsByDomain,
  isNewLearner,
  questionKindStats,
  rateTrend,
  tallyCounts,
  weakestStatement,
} from "./stats";
import type { StatementStats, StatsContext } from "./stats";
import type { HistoryEntry } from "./types";
import { saveExamResults, saveHistory, saveProgress, saveRounds } from "./storage";
import {
  TEST_TASK_STATEMENTS,
  makeCatalog,
  makeFullCatalog,
  makeHistory,
  makeQuestion,
} from "./test-helpers";
import type { Catalog, ExamResult, ProgressEntry } from "./types";

beforeEach(() => localStorage.clear());

function context(catalog: Catalog, ...others: Catalog[]): StatsContext {
  return { allCatalogs: [catalog, ...others], taskStatements: TEST_TASK_STATEMENTS };
}

function entry(right: number, wrong: number, box = 1): ProgressEntry {
  return { box, right, wrong, last: 1, byDevice: { legacy: { right, wrong } } };
}

// History entries that belong to questions of the catalog
function historyFor(catalog: Catalog, domain: "D1" | "D2", flags: boolean[]) {
  const ids = catalog.questions
    .filter((question) => question.domain === domain)
    .map((question) => question.id);
  return flags.map((correct, index) => ({
    t: index + 1,
    catalogId: catalog.id,
    questionId: ids[index % ids.length] as string,
    domain,
    correct,
    mode: "learn" as const,
  }));
}

describe("tallyCounts", () => {
  it("has no rate without answers", () => {
    expect(tallyCounts(0, 0)).toEqual({ correct: 0, total: 0, rate: null, exact: null });
  });

  it("rounds the rate for display but keeps the exact value", () => {
    const result = tallyCounts(2, 3);
    expect(result.rate).toBe(67);
    expect(result.exact).toBeCloseTo(66.67, 1);
  });
});

describe("domainLight", () => {
  it("shows no light below the minimum number of answers", () => {
    expect(domainLight(tallyCounts(9, 9))).toBe("none");
  });

  it("is green from 70, amber from 55 and red below", () => {
    expect(domainLight(tallyCounts(7, 10))).toBe("green");
    expect(domainLight(tallyCounts(6, 10))).toBe("amber");
    expect(domainLight(tallyCounts(11, 20))).toBe("amber");
    expect(domainLight(tallyCounts(5, 10))).toBe("red");
  });

  it("does not round 69.6 percent up to green", () => {
    expect(domainLight(tallyCounts(87, 125))).toBe("amber");
  });
});

describe("allCatalogIds", () => {
  it("includes catalogs that share the progress of this one", () => {
    const core = makeCatalog([], { id: "core" });
    const domain = makeCatalog([], { id: "core-d1", progressId: "core" });
    const other = makeCatalog([], { id: "other" });
    expect(allCatalogIds(core, [core, domain, other]).sort()).toEqual(["core", "core", "core-d1"]);
  });
});

describe("computeStats", () => {
  it("returns empty statistics for a catalog without answers", () => {
    const catalog = makeFullCatalog(3);
    const stats = computeStats(catalog, context(catalog));
    expect(stats.overall.allTime.total).toBe(0);
    expect(stats.overall.recent.rate).toBeNull();
    expect(stats.ready.isReady).toBe(false);
    expect(stats.weakDomains).toEqual([]);
    expect(stats.coverage).toEqual({ seen: 0, total: 15, percent: 0 });
  });

  it("marks a domain as weak only after 10 answers below 70 percent", () => {
    const catalog = makeFullCatalog(3);
    saveHistory(
      historyFor(catalog, "D1", [true, false, false, false, false, false, false, false, false]),
    );
    expect(computeStats(catalog, context(catalog)).weakDomains).toEqual([]);

    saveHistory(
      historyFor(catalog, "D1", [
        true,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
      ]),
    );
    const stats = computeStats(catalog, context(catalog));
    expect(stats.weakDomains.map((item) => item.domain)).toEqual(["D1"]);
    expect(stats.domains.find((item) => item.domain === "D1")?.light).toBe("red");
  });

  it("does not mark a domain at exactly 70 percent as weak", () => {
    const catalog = makeFullCatalog(3);
    saveHistory(
      historyFor(catalog, "D2", [true, true, true, true, true, true, true, false, false, false]),
    );
    expect(computeStats(catalog, context(catalog)).weakDomains).toEqual([]);
  });

  it("uses only the last 100 answers for the recent rate", () => {
    const catalog = makeFullCatalog(3);
    const old = historyFor(catalog, "D1", Array(50).fill(false));
    const recent = historyFor(catalog, "D1", Array(100).fill(true));
    saveHistory([...old, ...recent.map((item) => ({ ...item, t: item.t + 1000 }))]);
    const overall = computeStats(catalog, context(catalog)).overall.recent;
    expect(overall).toMatchObject({ total: 100, rate: 100 });
  });

  it("ignores answers of questions that are no longer in the catalog", () => {
    const catalog = makeCatalog([makeQuestion("a")]);
    saveHistory([
      ...makeHistory("test", "D1", [false, false]).map((item) => ({ ...item, questionId: "gone" })),
      ...makeHistory("test", "D1", [true]).map((item) => ({ ...item, questionId: "a" })),
    ]);
    expect(computeStats(catalog, context(catalog)).overall.recent.total).toBe(1);
  });

  it("takes the all-time rate from the counters, which have no limit", () => {
    const catalog = makeCatalog([makeQuestion("a"), makeQuestion("b")]);
    saveProgress({ "test::a": entry(300, 100), "test::b": entry(0, 0) });
    const stats = computeStats(catalog, context(catalog));
    expect(stats.overall.allTime).toMatchObject({ correct: 300, total: 400, rate: 75 });
    expect(stats.coverage).toEqual({ seen: 1, total: 2, percent: 50 });
  });

  it("shares progress between a derived catalog and its source", () => {
    const derived = makeCatalog([makeQuestion("a")], { id: "core-d1", progressId: "core" });
    saveProgress({ "core::a": entry(2, 0) });
    expect(computeStats(derived, context(derived)).overall.allTime.total).toBe(2);
  });

  describe("task statements", () => {
    const catalog = makeCatalog([
      makeQuestion("a", { taskStatement: "1.1" }),
      makeQuestion("b", { taskStatement: "1.1" }),
      makeQuestion("c", { taskStatement: "9.9" }),
    ]);

    it("lists only known statements that have questions, with the safe count", () => {
      saveProgress({ "test::a": entry(3, 0, 4), "test::b": entry(0, 1, 2) });
      const [statement, ...rest] = computeStats(catalog, context(catalog)).statements;
      expect(rest).toEqual([]);
      expect(statement).toMatchObject({
        id: "1.1",
        title: "First statement",
        questions: 2,
        safe: 1,
      });
    });

    it("counts a question as seen after one answer, a guessed one included", () => {
      saveProgress({ "test::a": entry(0, 1, 1), "test::b": entry(0, 0, 1) });
      expect(computeStats(catalog, context(catalog)).statements[0]?.seen).toBe(1);
    });

    it("has no seen questions without progress", () => {
      expect(computeStats(catalog, context(catalog)).statements[0]?.seen).toBe(0);
    });

    it("needs 3 answers before a statement counts as weak", () => {
      saveProgress({ "test::a": entry(0, 2) });
      expect(computeStats(catalog, context(catalog)).statements[0]).toMatchObject({
        hasData: false,
        isWeak: false,
      });
      saveProgress({ "test::a": entry(0, 3) });
      expect(computeStats(catalog, context(catalog)).statements[0]).toMatchObject({
        hasData: true,
        isWeak: true,
      });
    });
  });

  describe("ready indicator", () => {
    function readySetup(examResults: Partial<ExamResult>[]) {
      const catalog = makeFullCatalog(2);
      const progress: Record<string, ProgressEntry> = {};
      const history = [];
      for (const question of catalog.questions) progress[`test::${question.id}`] = entry(1, 0, 3);
      for (const domain of ["D1", "D2", "D3", "D4", "D5"] as const) {
        const ids = catalog.questions.filter((question) => question.domain === domain);
        for (let i = 0; i < 10; i++) {
          history.push({
            t: i + 1,
            catalogId: "test",
            questionId: (ids[i % ids.length] as { id: string }).id,
            domain,
            correct: true,
            mode: "learn" as const,
          });
        }
      }
      saveProgress(progress);
      saveHistory(history);
      saveExamResults(
        examResults.map((result, index) => ({
          t: index + 1,
          catalogId: "test",
          total: 60,
          correct: 50,
          percent: 83,
          perDomain: {},
          timedOut: false,
          mode: "timed",
          durationSeconds: 100,
          ...result,
        })),
      );
      return catalog;
    }

    it("is ready with all domains green, enough coverage and two passed timed exams", () => {
      const catalog = readySetup([{}, {}]);
      expect(computeStats(catalog, context(catalog)).ready).toEqual({
        isReady: true,
        allGreen: true,
        coverageOk: true,
        examsOk: true,
        examsPassed: 2,
      });
    });

    it("needs two timed exams: untimed ones do not count", () => {
      const catalog = readySetup([{}, { mode: "untimed" }]);
      expect(computeStats(catalog, context(catalog)).ready.examsOk).toBe(false);
    });

    it("counts an older result without a mode as timed", () => {
      const catalog = readySetup([{}, { mode: undefined }]);
      expect(computeStats(catalog, context(catalog)).ready.examsOk).toBe(true);
    });

    it("is not ready when the latest timed exam failed", () => {
      const catalog = readySetup([{}, { correct: 43 }]);
      expect(computeStats(catalog, context(catalog)).ready.examsOk).toBe(false);
    });
  });

  it("lists the newest rounds and exams first, including those of derived catalogs", () => {
    const core = makeCatalog([makeQuestion("a")], { id: "core" });
    const derived = makeCatalog([makeQuestion("a")], { id: "core-d1", progressId: "core" });
    const other = makeCatalog([], { id: "other" });
    saveRounds([
      { t: 1, catalogId: "core", length: 5, correct: 5, percent: 100 },
      { t: 2, catalogId: "core-d1", length: 5, correct: 4, percent: 80 },
      { t: 3, catalogId: "other", length: 5, correct: 1, percent: 20 },
    ]);
    const stats = computeStats(core, context(core, derived, other));
    expect(stats.rounds.map((round) => round.t)).toEqual([2, 1]);
  });

  it("shows at most 10 rounds", () => {
    const catalog = makeCatalog([makeQuestion("a")]);
    saveRounds(
      Array.from({ length: 15 }, (_, index) => ({
        t: index + 1,
        catalogId: "test",
        length: 5,
        correct: 5,
        percent: 100,
      })),
    );
    const rounds = computeStats(catalog, context(catalog)).rounds;
    expect(rounds).toHaveLength(10);
    expect(rounds[0]?.t).toBe(15);
  });
});

describe("canDiagnose", () => {
  it("is possible for a source catalog with several domains", () => {
    const catalog = makeFullCatalog(4);
    expect(canDiagnose(catalog, computeStats(catalog, context(catalog)))).toBe(true);
  });

  it("is not possible for a catalog made from another one", () => {
    const catalog = makeFullCatalog(4, { progressId: "other" });
    expect(canDiagnose(catalog, computeStats(catalog, context(catalog)))).toBe(false);
  });

  it("is not possible for a fixed round", () => {
    const catalog = makeFullCatalog(4, { fixedRound: true });
    expect(canDiagnose(catalog, computeStats(catalog, context(catalog)))).toBe(false);
  });

  it("is not possible with a single domain", () => {
    const catalog = makeCatalog([makeQuestion("q1"), makeQuestion("q2")]);
    expect(canDiagnose(catalog, computeStats(catalog, context(catalog)))).toBe(false);
  });
});

describe("isNewLearner", () => {
  it("is true before anything was answered", () => {
    const catalog = makeFullCatalog(4);
    expect(isNewLearner(computeStats(catalog, context(catalog)))).toBe(true);
  });

  it("is false after an answer", () => {
    const catalog = makeFullCatalog(4);
    saveProgress({
      "test::d1-0": {
        box: 2,
        right: 1,
        wrong: 0,
        last: 5,
        byDevice: { legacy: { right: 1, wrong: 0 } },
      },
    });
    expect(isNewLearner(computeStats(catalog, context(catalog)))).toBe(false);
  });
});

describe("groupStatementsByDomain", () => {
  function statement(id: string, isWeak = false): StatementStats {
    return {
      id,
      title: `Task ${id}`,
      questions: 3,
      seen: 0,
      safe: 0,
      allTime: { correct: 0, total: 0, rate: null, exact: null },
      hasData: isWeak,
      isWeak,
    };
  }

  it("groups by the first number and keeps the order of the exam", () => {
    const groups = groupStatementsByDomain([
      statement("2.1"),
      statement("1.2"),
      statement("1.1"),
      statement("5.3"),
    ]);
    expect(groups.map((group) => group.domain)).toEqual(["D1", "D2", "D5"]);
    expect(groups[0]?.statements.map((item) => item.id)).toEqual(["1.2", "1.1"]);
  });

  it("counts the weak statements of each group", () => {
    const [first, second] = groupStatementsByDomain([
      statement("1.1", true),
      statement("1.2", true),
      statement("1.3"),
      statement("2.1"),
    ]);
    expect(first?.weakCount).toBe(2);
    expect(second?.weakCount).toBe(0);
  });

  it("returns no group for no statements", () => {
    expect(groupStatementsByDomain([])).toEqual([]);
  });

  it("leaves out an id of an unknown domain", () => {
    expect(groupStatementsByDomain([statement("9.1"), statement("0.2")])).toEqual([]);
  });
});

describe("weakestStatement", () => {
  const statement = (id: string, exact: number | null, isWeak: boolean): StatementStats => ({
    id,
    title: `Task ${id}`,
    questions: 3,
    seen: 3,
    safe: 0,
    allTime: { correct: 0, total: 5, rate: exact === null ? null : Math.round(exact), exact },
    hasData: true,
    isWeak,
  });

  it("returns the statement with the lowest rate among those below the threshold", () => {
    const weakest = weakestStatement([
      statement("1.1", 60, true),
      statement("2.3", 20, true),
      statement("3.1", 10, false),
    ]);
    expect(weakest?.id).toBe("2.3");
  });

  it("takes the first statement on a tie", () => {
    expect(weakestStatement([statement("1.1", 40, true), statement("1.2", 40, true)])?.id).toBe(
      "1.1",
    );
  });

  it("returns null when no statement is below the threshold", () => {
    expect(weakestStatement([statement("1.1", 90, false)])).toBeNull();
    expect(weakestStatement([])).toBeNull();
  });
});

describe("rateTrend", () => {
  // answers in time order; the first `wrong` ones are wrong, all others right
  function answers(count: number, wrong = 0): HistoryEntry[] {
    return Array.from({ length: count }, (_, index) => ({
      t: index + 1,
      catalogId: "test",
      questionId: "q",
      domain: "D1" as const,
      correct: index >= wrong,
      mode: "learn" as const,
    }));
  }

  it("is empty below the minimum number of answers", () => {
    expect(rateTrend(answers(49))).toEqual([]);
  });

  it("gives one point from the minimum on", () => {
    expect(rateTrend(answers(50))).toEqual([{ t: 50, rate: 100 }]);
  });

  it("gives a point after every step, oldest first, ending with the newest answer", () => {
    const trend = rateTrend(answers(100));
    expect(trend.map((point) => point.t)).toEqual([50, 75, 100]);
  });

  it("rates every point by the window that ended there", () => {
    // 40 wrong answers first, then right ones: the rate rises as the wrong ones leave the window
    const trend = rateTrend(answers(200, 40));
    expect(trend.map((point) => point.rate)).toEqual([20, 47, 60, 85, 100, 100, 100]);
  });

  it("keeps at most the configured number of points", () => {
    expect(rateTrend(answers(1000)).length).toBeLessThanOrEqual(12);
  });

  it("is empty without history", () => {
    expect(rateTrend([])).toEqual([]);
  });
});

describe("computeStats trend and exams passed", () => {
  it("carries the trend of the catalog's answers", () => {
    const catalog = makeFullCatalog(3);
    const flags = Array.from({ length: 60 }, () => true);
    saveHistory(historyFor(catalog, "D1", flags));
    expect(computeStats(catalog, context(catalog)).trend).toEqual([{ t: 60, rate: 100 }]);
  });

  it("counts the passed ones among the latest timed exams", () => {
    const catalog = makeFullCatalog(2);
    const result = (t: number, correct: number): ExamResult => ({
      t,
      catalogId: "test",
      total: 60,
      correct,
      percent: Math.round((correct / 60) * 100),
      perDomain: {},
      timedOut: false,
      mode: "timed",
      durationSeconds: 100,
    });
    saveExamResults([result(1, 30), result(2, 50)]);
    expect(computeStats(catalog, context(catalog)).ready.examsPassed).toBe(1);
  });
});

describe("questionKindStats", () => {
  const catalog = makeCatalog([
    makeQuestion("one-a", { correct: [0] }),
    makeQuestion("one-b", { correct: [1] }),
    makeQuestion("two-a", { correct: [0, 2] }),
  ]);
  const key = "test";

  it("splits the questions by the number of right answers", () => {
    const kinds = questionKindStats(catalog, {});
    expect(kinds.map((item) => [item.kind, item.questions])).toEqual([
      ["single", 2],
      ["multi", 1],
    ]);
  });

  it("has no rate for a kind that was never answered", () => {
    const [single] = questionKindStats(catalog, {});
    expect(single?.allTime).toMatchObject({ total: 0, rate: null });
  });

  it("sums the answers of each kind, a wrong or guessed answer is not correct", () => {
    const progress = {
      [`${key}::one-a`]: entry(3, 1),
      [`${key}::one-b`]: entry(1, 1),
      [`${key}::two-a`]: entry(0, 2),
    };
    const [single, multi] = questionKindStats(catalog, progress);
    expect(single?.allTime).toMatchObject({ correct: 4, total: 6, rate: 67 });
    expect(multi?.allTime).toMatchObject({ correct: 0, total: 2, rate: 0 });
  });

  it("leaves out a kind that has no question", () => {
    const onlySingle = makeCatalog([makeQuestion("a", { correct: [0] })]);
    expect(questionKindStats(onlySingle, {}).map((item) => item.kind)).toEqual(["single"]);
    expect(questionKindStats(makeCatalog([]), {})).toEqual([]);
  });
});
