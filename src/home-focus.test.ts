import { beforeEach, describe, expect, it } from "vitest";
import {
  READY_CRITERIA_TOTAL,
  nextStep,
  readyCriteriaMet,
  shouldStartWithDiagnostic,
  stepHint,
  stepLabel,
} from "./home-focus";
import { computeStats } from "./stats";
import { saveHistory, saveProgress } from "./storage";
import { TEST_TASK_STATEMENTS, makeCatalog, makeFullCatalog, makeQuestion } from "./test-helpers";
import type { Catalog, HistoryEntry, ProgressEntry } from "./types";

beforeEach(() => localStorage.clear());

function statsOf(catalog: Catalog) {
  return computeStats(catalog, { allCatalogs: [catalog], taskStatements: TEST_TASK_STATEMENTS });
}

function seenEntry(): ProgressEntry {
  return { box: 2, right: 1, wrong: 0, last: 1, byDevice: { legacy: { right: 1, wrong: 0 } } };
}

// Marks every question of the given domains as answered once
function seeDomains(catalog: Catalog, domains: string[]) {
  const progress: Record<string, ProgressEntry> = {};
  for (const question of catalog.questions) {
    if (domains.includes(question.domain)) progress[`${catalog.id}::${question.id}`] = seenEntry();
  }
  saveProgress(progress);
}

function answers(catalog: Catalog, domain: string, correctCount: number, total: number) {
  const ids = catalog.questions.filter((q) => q.domain === domain).map((q) => q.id);
  const history: HistoryEntry[] = Array.from({ length: total }, (_, index) => ({
    t: index + 1,
    catalogId: catalog.id,
    questionId: ids[index % ids.length] as string,
    domain: domain as HistoryEntry["domain"],
    correct: index < correctCount,
    mode: "learn",
  }));
  saveHistory(history);
}

describe("domain coverage", () => {
  it("counts the questions of a domain answered at least once", () => {
    const catalog = makeFullCatalog(4);
    seeDomains(catalog, ["D2"]);
    const stats = statsOf(catalog);
    expect(stats.domains.find((item) => item.domain === "D2")?.coverage).toEqual({
      seen: 4,
      total: 4,
      percent: 100,
    });
    expect(stats.domains.find((item) => item.domain === "D1")?.coverage.percent).toBe(0);
  });
});

describe("nextStep", () => {
  it("recommends the diagnostic to a learner who has not started", () => {
    const catalog = makeFullCatalog(4);
    expect(nextStep(statsOf(catalog), true)).toEqual({ kind: "diagnostic", hasResult: false });
    expect(nextStep(statsOf(catalog), true, true)).toEqual({ kind: "diagnostic", hasResult: true });
  });

  it("recommends the weakest domain once a domain counts as weak", () => {
    const catalog = makeFullCatalog(4);
    seeDomains(catalog, ["D1", "D2", "D3", "D4", "D5"]);
    answers(catalog, "D3", 2, 12); // 17 % over 12 answers: weak
    const step = nextStep(statsOf(catalog), false);
    expect(step).toMatchObject({ kind: "domain", domain: "D3" });
    expect(step.kind === "domain" && step.reason).toContain("17 % correct");
  });

  it("falls back to the least seen domain when nothing is weak", () => {
    const catalog = makeFullCatalog(4);
    seeDomains(catalog, ["D1", "D2", "D3", "D4"]);
    expect(nextStep(statsOf(catalog), false)).toMatchObject({ kind: "domain", domain: "D5" });
  });

  it("gives a plain practice step when every domain is fully seen and none is weak", () => {
    const catalog = makeFullCatalog(4);
    seeDomains(catalog, ["D1", "D2", "D3", "D4", "D5"]);
    expect(nextStep(statsOf(catalog), false)).toEqual({ kind: "practice" });
  });

  it("does not call a domain weak below the minimum number of answers", () => {
    const catalog = makeFullCatalog(4);
    seeDomains(catalog, ["D1", "D2", "D3", "D4", "D5"]);
    answers(catalog, "D3", 0, 3);
    expect(nextStep(statsOf(catalog), false)).toEqual({ kind: "practice" });
  });
});

describe("readyCriteriaMet", () => {
  it("is 0 for a learner who has not started", () => {
    expect(readyCriteriaMet(statsOf(makeFullCatalog(4)))).toBe(0);
  });

  it("counts the covered share as one criterion", () => {
    const catalog = makeFullCatalog(4);
    seeDomains(catalog, ["D1", "D2", "D3", "D4", "D5"]); // 100 % covered, but no answers for the lights or exams
    expect(readyCriteriaMet(statsOf(catalog))).toBe(1);
  });

  it("never exceeds the total", () => {
    expect(readyCriteriaMet(statsOf(makeFullCatalog(4)))).toBeLessThanOrEqual(READY_CRITERIA_TOTAL);
  });
});

describe("shouldStartWithDiagnostic", () => {
  it("is true for a new learner with nothing in progress", () => {
    const catalog = makeFullCatalog(4);
    expect(shouldStartWithDiagnostic(catalog, statsOf(catalog), false)).toBe(true);
  });

  it("is false when a round or an exam is paused", () => {
    const catalog = makeFullCatalog(4);
    expect(shouldStartWithDiagnostic(catalog, statsOf(catalog), true)).toBe(false);
  });

  it("is false once a question has been answered", () => {
    const catalog = makeFullCatalog(4);
    seeDomains(catalog, ["D1"]);
    expect(shouldStartWithDiagnostic(catalog, statsOf(catalog), false)).toBe(false);
  });

  it("is false for a catalog with one domain", () => {
    const catalog = makeCatalog([makeQuestion("q1"), makeQuestion("q2")]);
    expect(shouldStartWithDiagnostic(catalog, statsOf(catalog), false)).toBe(false);
  });

  it("is false for a fixed-round catalog", () => {
    const catalog = makeFullCatalog(4, { fixedRound: true });
    expect(shouldStartWithDiagnostic(catalog, statsOf(catalog), false)).toBe(false);
  });
});

describe("stepLabel and stepHint", () => {
  it("name the diagnostic for a learner who has not started", () => {
    expect(stepLabel({ kind: "diagnostic", hasResult: false })).toBe("Start with a Diagnostic");
    expect(stepHint({ kind: "diagnostic", hasResult: false })).toMatch(/Not sure where to begin\?/);
    expect(stepLabel({ kind: "diagnostic", hasResult: true })).toBe("See your diagnostic");
    expect(stepHint({ kind: "diagnostic", hasResult: true })).toMatch(/result is saved/);
  });

  it("name the domain and give the reason", () => {
    const step = { kind: "domain", domain: "D3", name: "Name", reason: "Because." } as const;
    expect(stepLabel(step)).toBe("Start a D3 round");
    expect(stepHint(step)).toBe("Because.");
  });

  it("fall back to a plain practice step", () => {
    expect(stepLabel({ kind: "practice" })).toBe("Practice");
    expect(stepHint({ kind: "practice" })).toMatch(/Every domain has been seen/);
  });
});
