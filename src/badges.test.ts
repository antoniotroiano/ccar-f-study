import { describe, expect, it } from "vitest";
import {
  badgeCounts,
  badgeLevel,
  badgeSummary,
  computeBadges,
  domainSteps,
  examSteps,
  filterBadges,
  glossarySteps,
  levelLabel,
  syllabusSteps,
  timedExams,
  type Badge,
  type BadgeInput,
} from "./badges";
import { EXAM } from "./config";
import { dataId, progressKey } from "./storage";
import type { StatementStats } from "./stats";
import { makeCatalog, makeQuestion } from "./test-helpers";
import type { ExamResult, ProgressMap } from "./types";

const CATALOG = makeCatalog([
  makeQuestion("a", { domain: "D1" }),
  makeQuestion("b", { domain: "D1" }),
  makeQuestion("c", { domain: "D3" }),
]);
const KEY = dataId(CATALOG);

function entry(box: number, right = 1, wrong = 0) {
  return { box, right, wrong, last: 1, byDevice: { legacy: { right, wrong } } };
}

function progressOf(boxes: Record<string, number>): ProgressMap {
  const map: ProgressMap = {};
  for (const [id, box] of Object.entries(boxes)) map[progressKey(KEY, id)] = entry(box);
  return map;
}

function statement(id: string, questions: number, seen: number): StatementStats {
  return {
    id,
    title: id,
    questions,
    seen,
    safe: 0,
    allTime: { correct: 0, total: 0, rate: null, exact: null },
    hasData: false,
    isWeak: false,
  };
}

function exam(correct: number, mode: ExamResult["mode"] = "timed", total = 60): ExamResult {
  return {
    t: 1,
    catalogId: "test",
    total,
    correct,
    percent: Math.round((correct / total) * 100),
    perDomain: {},
    timedOut: false,
    mode,
    durationSeconds: 100,
  };
}

const NO_GLOSSARY = { total: 0, seen: 0, safe: 0 };

function input(overrides: Partial<BadgeInput> = {}): BadgeInput {
  return {
    catalog: CATALOG,
    progress: {},
    statements: [],
    exams: [],
    hasDiagnostic: false,
    glossary: NO_GLOSSARY,
    ...overrides,
  };
}

function badgeOf(badges: Badge[], id: string): Badge {
  const found = badges.find((badge) => badge.id === id);
  if (!found) throw new Error(`no badge ${id}`);
  return found;
}

describe("badgeLevel", () => {
  const step = (value: number, target: number) => ({ condition: "", value, target });

  it("is 0 when the first step is open", () => {
    expect(badgeLevel([step(2, 3), step(0, 3)])).toBe(0);
  });

  it("counts the steps done from the start", () => {
    expect(badgeLevel([step(3, 3), step(1, 3), step(0, 3)])).toBe(1);
  });

  it("does not skip an open step even when a later one is done", () => {
    expect(badgeLevel([step(1, 3), step(3, 3)])).toBe(0);
  });

  it("reaches the top when every step is done", () => {
    expect(badgeLevel([step(3, 3), step(3, 3)])).toBe(2);
  });
});

describe("domainSteps", () => {
  const questions = CATALOG.questions.filter((question) => question.domain === "D1");

  it("level 1 needs every question answered once, one short does not count", () => {
    const one = domainSteps("D1", questions, progressOf({ a: 1 }), KEY);
    expect(badgeLevel(one)).toBe(0);
    const both = domainSteps("D1", questions, progressOf({ a: 1, b: 1 }), KEY);
    expect(badgeLevel(both)).toBe(1);
  });

  it("level 2 needs box 4 for every question: box 3 does not count", () => {
    expect(badgeLevel(domainSteps("D1", questions, progressOf({ a: 4, b: 3 }), KEY))).toBe(1);
    expect(badgeLevel(domainSteps("D1", questions, progressOf({ a: 4, b: 4 }), KEY))).toBe(2);
  });

  it("level 3 needs box 5 for every question", () => {
    expect(badgeLevel(domainSteps("D1", questions, progressOf({ a: 5, b: 4 }), KEY))).toBe(2);
    expect(badgeLevel(domainSteps("D1", questions, progressOf({ a: 5, b: 5 }), KEY))).toBe(3);
  });

  it("does not count a question that was never answered", () => {
    expect(badgeLevel(domainSteps("D1", questions, {}, KEY))).toBe(0);
  });

  it("counts a guessed answer as answered but not as safe (box 1)", () => {
    const progress: ProgressMap = {
      [progressKey(KEY, "a")]: entry(1, 0, 1),
      [progressKey(KEY, "b")]: entry(1, 0, 1),
    };
    expect(badgeLevel(domainSteps("D1", questions, progress, KEY))).toBe(1);
  });
});

describe("syllabusSteps", () => {
  it("level 1 needs every statement practised once", () => {
    expect(badgeLevel(syllabusSteps([statement("1.1", 3, 1), statement("1.2", 3, 0)]))).toBe(0);
    expect(badgeLevel(syllabusSteps([statement("1.1", 3, 1), statement("1.2", 3, 1)]))).toBe(1);
  });

  it("level 2 needs every question of every statement answered", () => {
    expect(badgeLevel(syllabusSteps([statement("1.1", 3, 3), statement("1.2", 3, 2)]))).toBe(1);
    expect(badgeLevel(syllabusSteps([statement("1.1", 3, 3), statement("1.2", 3, 3)]))).toBe(2);
  });
});

describe("examSteps", () => {
  it("is open without an exam", () => {
    expect(badgeLevel(examSteps([]))).toBe(0);
  });

  it("level 1 for a first timed exam, whatever the score", () => {
    expect(badgeLevel(examSteps([exam(10)]))).toBe(1);
  });

  it("level 2 passes at 72 percent and not at 71", () => {
    // 60 questions: 43 is 71.7 %, 44 is 73.3 %
    expect(badgeLevel(examSteps([exam(43)]))).toBe(1);
    expect(badgeLevel(examSteps([exam(44)]))).toBe(2);
  });

  it("level 3 needs the latest exams all above the pass line", () => {
    expect(badgeLevel(examSteps([exam(50), exam(30)]))).toBe(2);
    expect(badgeLevel(examSteps([exam(30), exam(50), exam(50)]))).toBe(3);
  });

  it("level 3 needs the full count of exams", () => {
    expect(EXAM.READY_EXAM_COUNT).toBe(2);
    expect(badgeLevel(examSteps([exam(55)]))).toBe(2);
  });

  it("ignores untimed and review exams", () => {
    expect(badgeLevel(examSteps([exam(60, "untimed"), exam(60, "review")]))).toBe(0);
    expect(timedExams([exam(60, "untimed"), exam(5)])).toHaveLength(1);
  });

  it("treats a result without a mode as timed", () => {
    const old = { ...exam(50) } as Partial<ExamResult>;
    delete old.mode;
    expect(badgeLevel(examSteps([old as ExamResult]))).toBe(2);
  });
});

describe("glossarySteps", () => {
  it("level 1 needs every term seen, level 2 every term safe", () => {
    expect(badgeLevel(glossarySteps({ total: 4, seen: 3, safe: 0 }))).toBe(0);
    expect(badgeLevel(glossarySteps({ total: 4, seen: 4, safe: 3 }))).toBe(1);
    expect(badgeLevel(glossarySteps({ total: 4, seen: 4, safe: 4 }))).toBe(2);
  });
});

describe("computeBadges", () => {
  it("lists only domains that have questions, then the exam badges, in a stable order", () => {
    const ids = computeBadges(input()).map((badge) => badge.id);
    expect(ids).toEqual(["domain-D1", "domain-D3", "first-diagnostic", "exam-rehearsal"]);
  });

  it("leaves out Whole Syllabus without task statements and Glossary without terms", () => {
    const ids = computeBadges(input()).map((badge) => badge.id);
    expect(ids).not.toContain("whole-syllabus");
    expect(ids).not.toContain("glossary");
  });

  it("adds Whole Syllabus and Glossary when there is data for them", () => {
    const badges = computeBadges(
      input({
        statements: [statement("1.1", 2, 2)],
        glossary: { total: 5, seen: 5, safe: 0 },
      }),
    );
    expect(badgeOf(badges, "whole-syllabus").level).toBe(2);
    expect(badgeOf(badges, "glossary").level).toBe(1);
  });

  it("starts with every badge locked and shows the first condition", () => {
    const badges = computeBadges(input());
    expect(badges.every((badge) => !badge.isEarned)).toBe(true);
    expect(badgeOf(badges, "domain-D1")).toMatchObject({
      level: 0,
      maxLevel: 3,
      condition: "Answer every D1 question once",
      value: 0,
      target: 2,
    });
  });

  it("shows progress toward the next level", () => {
    const badges = computeBadges(input({ progress: progressOf({ a: 4, b: 2 }) }));
    expect(badgeOf(badges, "domain-D1")).toMatchObject({
      level: 1,
      isEarned: true,
      isComplete: false,
      condition: "Get every D1 question into box 4 or higher",
      value: 1,
      target: 2,
    });
  });

  it("marks a badge complete at its top level and shows its last step as full", () => {
    const badges = computeBadges(input({ progress: progressOf({ a: 5, b: 5 }) }));
    expect(badgeOf(badges, "domain-D1")).toMatchObject({
      level: 3,
      isComplete: true,
      condition: "Get every D1 question into box 5",
      value: 2,
      target: 2,
    });
    expect(badgeOf(badges, "domain-D3").level).toBe(0);
  });

  it("earns the diagnostic badge with a stored diagnostic", () => {
    const badges = computeBadges(input({ hasDiagnostic: true }));
    expect(badgeOf(badges, "first-diagnostic")).toMatchObject({ level: 1, isComplete: true });
  });

  it("does not make a badge for a domain without questions", () => {
    const empty = computeBadges(input({ catalog: makeCatalog([]) }));
    expect(empty.map((badge) => badge.id)).toEqual(["first-diagnostic", "exam-rehearsal"]);
  });
});

describe("filterBadges, badgeCounts, badgeSummary", () => {
  const badges = computeBadges(input({ hasDiagnostic: true }));

  it("filters earned and locked", () => {
    expect(filterBadges(badges, "earned").map((badge) => badge.id)).toEqual(["first-diagnostic"]);
    expect(filterBadges(badges, "locked")).toHaveLength(3);
    expect(filterBadges(badges, "all")).toHaveLength(4);
  });

  it("counts them", () => {
    expect(badgeCounts(badges)).toEqual({ all: 4, earned: 1, locked: 3 });
    expect(badgeSummary(badges)).toBe("1 of 4");
  });

  it("counts nothing for an empty list", () => {
    expect(badgeCounts([])).toEqual({ all: 0, earned: 0, locked: 0 });
  });
});

describe("levelLabel", () => {
  const base = computeBadges(input({ hasDiagnostic: true, progress: progressOf({ a: 1, b: 1 }) }));

  it("says Locked, Earned and Level n of m", () => {
    expect(levelLabel(badgeOf(base, "domain-D3"))).toBe("Locked");
    expect(levelLabel(badgeOf(base, "first-diagnostic"))).toBe("Earned");
    expect(levelLabel(badgeOf(base, "domain-D1"))).toBe("Level 1 of 3");
  });
});
