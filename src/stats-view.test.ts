import { describe, expect, it } from "vitest";
import { CONFIG, TASK_MIN_ANSWERS } from "./config";
import type { Domain } from "./config";
import {
  domainState,
  examDomainRates,
  firstTopicOf,
  heatCellLabel,
  heatmapRows,
  focusSummary,
  needsPractice,
  readyCriteria,
  showsAllTimeNote,
  sortDomains,
  trendShape,
  weakestExamDomain,
  WEAKEST_STATEMENTS_LIMIT,
  weakestOf,
  weakestStatements,
} from "./stats-view";
import { tallyCounts } from "./stats";
import type { CatalogStats, DomainStats, StatementStats } from "./stats";
import type { ExamResult } from "./types";

function domainStats(domain: Domain, correct: number, total: number): DomainStats {
  const recent = tallyCounts(correct, total);
  const isWeak = total >= CONFIG.MIN_ANSWERS && (recent.exact ?? 100) < CONFIG.WEAK_THRESHOLD;
  const light =
    total < CONFIG.MIN_ANSWERS
      ? "none"
      : (recent.exact ?? 0) >= CONFIG.READY_TARGET
        ? "green"
        : "red";
  return {
    domain,
    recent,
    allTime: recent,
    light,
    isWeak,
    coverage: { seen: 0, total: 10, percent: 0 },
  };
}

function statsOf(domains: DomainStats[], overrides: Partial<CatalogStats> = {}): CatalogStats {
  const answers = domains.reduce((sum, item) => sum + item.recent.total, 0);
  return {
    overall: { recent: tallyCounts(0, answers), allTime: tallyCounts(0, answers) },
    domains,
    statements: [],
    weakDomains: domains.filter((item) => item.isWeak),
    coverage: { seen: 0, total: 0, percent: 0 },
    ready: { isReady: false, allGreen: false, coverageOk: false, examsOk: false, examsPassed: 0 },
    trend: [],
    rounds: [],
    exams: [],
    ...overrides,
  };
}

describe("readyCriteria", () => {
  it("counts the domains on target, the coverage and the passed exams", () => {
    const stats = statsOf([domainStats("D1", 8, 10), domainStats("D2", 5, 10)], {
      coverage: { seen: 6, total: 10, percent: 60 },
      ready: { isReady: false, allGreen: false, coverageOk: false, examsOk: false, examsPassed: 1 },
    });
    expect(readyCriteria(stats).map((item) => item.figure)).toEqual([
      "1 of 2",
      "60\u00a0%",
      "1 of 2",
    ]);
  });

  it("names the domains that are not on target yet", () => {
    const stats = statsOf([
      domainStats("D1", 8, 10),
      domainStats("D3", 5, 10),
      domainStats("D5", 1, 2),
    ]);
    expect(readyCriteria(stats)[0]?.missing).toBe("D3, D5");
  });

  it("names nothing missing before any domain has a rate", () => {
    const stats = statsOf([domainStats("D1", 0, 0), domainStats("D2", 1, 2)]);
    expect(readyCriteria(stats)[0]?.missing).toBeUndefined();
  });

  it("names nothing missing when every domain is on target", () => {
    expect(readyCriteria(statsOf([domainStats("D1", 8, 10)]))[0]?.missing).toBeUndefined();
  });

  it("carries whether each condition is met", () => {
    const stats = statsOf([], {
      ready: { isReady: false, allGreen: true, coverageOk: false, examsOk: true, examsPassed: 2 },
    });
    expect(readyCriteria(stats).map((item) => item.isMet)).toEqual([true, false, true]);
  });
});

describe("focusSummary", () => {
  it("is empty without any answer", () => {
    expect(focusSummary(statsOf([domainStats("D1", 0, 0)]))).toEqual({ kind: "empty" });
  });

  it("names the weakest domain and how far it is below the target", () => {
    const stats = statsOf([
      domainStats("D1", 8, 10),
      domainStats("D3", 13, 20),
      domainStats("D4", 5, 10),
    ]);
    expect(focusSummary(stats)).toMatchObject({
      kind: "weak",
      domain: "D4",
      rate: 50,
      pointsBelow: 20,
    });
  });

  it("is steady when answers exist but no domain is weak", () => {
    expect(focusSummary(statsOf([domainStats("D1", 9, 10)]))).toEqual({ kind: "steady" });
  });

  it("shows at least one point below target for a rate that rounds up to it", () => {
    // 69.6 % shows as 70 % but is still weak
    const item = domainStats("D2", 696, 1000);
    expect(item.isWeak).toBe(true);
    expect(focusSummary(statsOf([item]))).toMatchObject({ kind: "weak", pointsBelow: 1 });
  });
});

describe("domainState", () => {
  it("gives the weakest domain one state with the points below target", () => {
    expect(domainState(domainStats("D1", 5, 10), true)).toEqual({ kind: "weak", pointsBelow: 20 });
  });

  it("calls another domain under the target below target, so red stays with the weakest", () => {
    expect(domainState(domainStats("D2", 67, 100), false)).toEqual({
      kind: "below",
      pointsBelow: 3,
    });
  });

  it("calls a domain at the target on target", () => {
    expect(domainState(domainStats("D1", 7, 10), false)).toEqual({ kind: "onTarget" });
  });

  it("calls a domain with too few answers no data", () => {
    expect(domainState(domainStats("D1", 2, 3), false)).toEqual({ kind: "noData" });
  });

  it("only offers practice below the target", () => {
    expect(needsPractice({ kind: "weak", pointsBelow: 5 })).toBe(true);
    expect(needsPractice({ kind: "below", pointsBelow: 3 })).toBe(true);
    expect(needsPractice({ kind: "onTarget" })).toBe(false);
    expect(needsPractice({ kind: "noData" })).toBe(false);
  });
});

describe("weakestOf", () => {
  it("returns the weak domain with the lowest rate", () => {
    const domains = [domainStats("D1", 8, 10), domainStats("D3", 13, 20), domainStats("D4", 5, 10)];
    expect(weakestOf(domains)).toBe("D4");
  });

  it("returns null when no domain is weak", () => {
    expect(weakestOf([domainStats("D1", 9, 10)])).toBeNull();
  });
});

describe("showsAllTimeNote", () => {
  function withAllTime(correct: number, total: number, recentCorrect: number, recentTotal: number) {
    return {
      ...domainStats("D1", recentCorrect, recentTotal),
      allTime: tallyCounts(correct, total),
    };
  }

  it("stays quiet when the all-time rate matches the recent one", () => {
    expect(showsAllTimeNote(withAllTime(70, 100, 14, 20))).toBe(false);
  });

  it("shows a difference of three points or more", () => {
    expect(showsAllTimeNote(withAllTime(65, 100, 14, 20))).toBe(true);
  });

  it("shows the all-time rate when the recent one is missing", () => {
    expect(showsAllTimeNote(withAllTime(30, 50, 1, 2))).toBe(true);
  });

  it("shows nothing without enough all-time answers", () => {
    expect(showsAllTimeNote(withAllTime(2, 3, 2, 3))).toBe(false);
  });
});

describe("sortDomains", () => {
  const domains = [
    domainStats("D1", 8, 10),
    domainStats("D2", 2, 3),
    domainStats("D3", 5, 10),
    domainStats("D4", 7, 10),
  ];

  it("keeps the order of the exam guide by default", () => {
    expect(sortDomains(domains, "domain").map((item) => item.domain)).toEqual([
      "D1",
      "D2",
      "D3",
      "D4",
    ]);
  });

  it("puts the lowest rate first and a domain without a rate last", () => {
    expect(sortDomains(domains, "weakest").map((item) => item.domain)).toEqual([
      "D3",
      "D4",
      "D1",
      "D2",
    ]);
  });

  it("does not change the list it is given", () => {
    sortDomains(domains, "weakest");
    expect(domains[0]?.domain).toBe("D1");
  });
});

function examOf(perDomain: ExamResult["perDomain"]): ExamResult {
  return {
    t: 1,
    catalogId: "test",
    total: 60,
    correct: 40,
    percent: 67,
    perDomain,
    timedOut: false,
    mode: "timed",
    durationSeconds: 100,
  };
}

describe("exam domains", () => {
  it("lists the rate of each domain that has questions, in domain order", () => {
    const entry = examOf({ D3: { correct: 6, total: 8 }, D1: { correct: 12, total: 16 } });
    expect(examDomainRates(entry)).toEqual([
      { domain: "D1", rate: 75 },
      { domain: "D3", rate: 75 },
    ]);
  });

  it("skips a domain without questions", () => {
    expect(examDomainRates(examOf({ D2: { correct: 0, total: 0 } }))).toEqual([]);
  });

  it("names the lowest domain when it is under the pass line", () => {
    const entry = examOf({ D1: { correct: 14, total: 16 }, D4: { correct: 9, total: 16 } });
    expect(weakestExamDomain(entry)).toBe("D4");
  });

  it("names none when every domain passed", () => {
    const entry = examOf({ D1: { correct: 14, total: 16 }, D4: { correct: 13, total: 16 } });
    expect(weakestExamDomain(entry)).toBeNull();
  });

  it("names none for an exam without domain results", () => {
    expect(weakestExamDomain(examOf({}))).toBeNull();
  });
});

describe("firstTopicOf", () => {
  it("returns the first task statement of a domain", () => {
    expect(firstTopicOf("D3")).toBe("3.1");
  });
});

describe("trendShape", () => {
  it("runs from the left edge to the right edge", () => {
    const shape = trendShape(
      [
        { t: 1, rate: 60 },
        { t: 2, rate: 65 },
        { t: 3, rate: 75 },
      ],
      70,
    );
    expect(shape.points.map((point) => point.x)).toEqual([0, 50, 100]);
  });

  it("puts a higher rate higher up and keeps the target between", () => {
    const shape = trendShape(
      [
        { t: 1, rate: 60 },
        { t: 2, rate: 80 },
      ],
      70,
    );
    expect(shape.points[1]?.y).toBeLessThan(shape.points[0]?.y ?? 0);
    expect(shape.targetY).toBeGreaterThan(shape.points[1]?.y ?? 100);
    expect(shape.targetY).toBeLessThan(shape.points[0]?.y ?? 0);
  });

  it("stays inside the box for rates at the edges", () => {
    const shape = trendShape(
      [
        { t: 1, rate: 0 },
        { t: 2, rate: 100 },
      ],
      70,
    );
    for (const point of shape.points) {
      expect(point.y).toBeGreaterThanOrEqual(0);
      expect(point.y).toBeLessThanOrEqual(100);
    }
  });

  it("does not divide by zero for a flat line on the target", () => {
    const shape = trendShape(
      [
        { t: 1, rate: 70 },
        { t: 2, rate: 70 },
      ],
      70,
    );
    expect(Number.isFinite(shape.targetY)).toBe(true);
  });

  it("covers at least the minimum span so a small move stays small", () => {
    const shape = trendShape(
      [
        { t: 1, rate: 66 },
        { t: 2, rate: 68 },
      ],
      70,
    );
    expect(shape.high - shape.low).toBeGreaterThanOrEqual(CONFIG.TREND_MIN_SPAN);
    expect(shape.low).toBeLessThanOrEqual(66);
    expect(shape.high).toBeGreaterThanOrEqual(70);
  });

  it("stays between 0 and 100 when the span is widened at the edge", () => {
    const shape = trendShape(
      [
        { t: 1, rate: 96 },
        { t: 2, rate: 98 },
      ],
      70,
    );
    expect(shape.high).toBeLessThanOrEqual(100);
    expect(shape.low).toBeGreaterThanOrEqual(0);
  });
});

describe("weakestStatements", () => {
  const statement = (
    id: string,
    exact: number | null,
    total: number,
    isWeak = exact !== null && exact < CONFIG.WEAK_THRESHOLD,
  ): StatementStats => ({
    id,
    title: `Statement ${id}`,
    questions: 5,
    seen: 5,
    safe: 0,
    allTime: { correct: 0, total, rate: exact === null ? null : Math.round(exact), exact },
    hasData: total >= TASK_MIN_ANSWERS,
    isWeak,
  });

  it("puts the lowest rate first and leaves out statements that are not weak", () => {
    const list = [statement("1.1", 60, 5), statement("2.1", 30, 4), statement("3.1", 90, 6)];
    expect(weakestStatements(list).map((item) => item.id)).toEqual(["2.1", "1.1"]);
  });

  it("breaks a tie by the number of answers, then by id", () => {
    const list = [statement("1.2", 50, 4), statement("1.1", 50, 4), statement("1.3", 50, 9)];
    expect(weakestStatements(list).map((item) => item.id)).toEqual(["1.3", "1.1", "1.2"]);
  });

  it("sorts ids as numbers, so 2.10 does not come before 2.9", () => {
    const list = [statement("2.10", 50, 4), statement("2.9", 50, 4)];
    expect(weakestStatements(list).map((item) => item.id)).toEqual(["2.9", "2.10"]);
  });

  it("keeps a statement at 0 % and ends at the limit", () => {
    const list = ["1.1", "1.2", "1.3", "1.4", "1.5", "1.6"].map((id, index) =>
      statement(id, index * 10, 5),
    );
    const weakest = weakestStatements(list);
    expect(weakest).toHaveLength(WEAKEST_STATEMENTS_LIMIT);
    expect(weakest[0]?.allTime.exact).toBe(0);
    expect(weakestStatements(list, 2)).toHaveLength(2);
    expect(weakestStatements(list, 0)).toEqual([]);
  });

  it("is empty for no statements and for statements without a rate", () => {
    expect(weakestStatements([])).toEqual([]);
    expect(weakestStatements([statement("1.1", null, 1, true)])).toEqual([]);
  });

  it("does not change the list it is given", () => {
    const list = [statement("2.1", 60, 5), statement("1.1", 20, 5)];
    weakestStatements(list);
    expect(list.map((item) => item.id)).toEqual(["2.1", "1.1"]);
  });
});

describe("heatmapRows", () => {
  function item(id: string, correct: number, total: number): StatementStats {
    const allTime = tallyCounts(correct, total);
    const hasData = total >= TASK_MIN_ANSWERS;
    return {
      id,
      title: `Task ${id}`,
      questions: 10,
      seen: 0,
      safe: 0,
      allTime,
      hasData,
      isWeak: hasData && (allTime.exact ?? 100) < CONFIG.WEAK_THRESHOLD,
    };
  }

  it("makes one row per domain with its task statements in numeric order", () => {
    const rows = heatmapRows([item("2.1", 5, 10), item("1.10", 5, 10), item("1.2", 5, 10)]);
    expect(rows.map((row) => row.domain)).toEqual(["D1", "D2"]);
    expect(rows[0]?.cells.map((cell) => cell.id)).toEqual(["1.2", "1.10"]);
  });

  it("leaves out a domain without task statements", () => {
    expect(heatmapRows([])).toEqual([]);
    expect(heatmapRows([item("3.1", 1, 1)]).map((row) => row.domain)).toEqual(["D3"]);
  });

  it("marks too few answers as none, without a rate", () => {
    const [row] = heatmapRows([item("1.1", 2, 2)]);
    expect(row?.cells[0]).toMatchObject({ state: "none", rate: null, strength: 0, answers: 2 });
  });

  it("marks a rate under the threshold as below and one on it as ok", () => {
    const [row] = heatmapRows([item("1.1", 69, 100), item("1.2", 70, 100), item("1.3", 10, 10)]);
    expect(row?.cells.map((cell) => cell.state)).toEqual(["below", "ok", "ok"]);
    expect(row?.cells[2]).toMatchObject({ rate: 100, strength: 1 });
  });

  it("shows a task statement with exactly the minimum of answers", () => {
    const [row] = heatmapRows([item("1.1", 1, TASK_MIN_ANSWERS)]);
    expect(row?.cells[0]?.state).toBe("below");
  });
});

describe("heatCellLabel", () => {
  const base = { id: "1.3", title: "T", strength: 0.5, answers: 14 } as const;

  it("names rate and answers", () => {
    expect(heatCellLabel({ ...base, state: "ok", rate: 82 })).toBe(
      "Task 1.3, 82 percent over 14 answers",
    );
  });

  it("adds that the target is missed", () => {
    expect(heatCellLabel({ ...base, state: "below", rate: 55 })).toBe(
      "Task 1.3, 55 percent over 14 answers, below the target of 70 percent",
    );
  });

  it("says too few answers without a rate", () => {
    expect(heatCellLabel({ ...base, state: "none", rate: null })).toBe("Task 1.3, too few answers");
  });
});
