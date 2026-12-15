import { requiredSelections } from "./quiz";
import { beforeEach, describe, expect, it } from "vitest";
import {
  applyExamTracking,
  countExamAnswered,
  createExam,
  examAvailability,
  examPace,
  reachedAnnouncements,
  examPlanDelayMs,
  examQuotas,
  examRemainingMs,
  isPaceKnown,
  isExamAnswered,
  isExamPassed,
  pauseExam,
  recordExamResult,
  restoreExam,
  resumePausedExam,
  scenarioExamAvailability,
  scoreExam,
  selectExamOption,
  selectExamQuestions,
  selectScenarioExamQuestions,
  serializeExam,
  noteExamLeave,
} from "./exam";
import { loadExamResults, loadHistory, loadProgress, progressEntry, saveProgress } from "./storage";
import { makeCatalog, makeFullCatalog, makeQuestion } from "./test-helpers";
import type { Exam } from "./types";

beforeEach(() => localStorage.clear());

const MINUTE = 60_000;

function sumOf(quotas: Record<string, number>): number {
  return Object.values(quotas).reduce((sum, value) => sum + value, 0);
}

describe("examQuotas", () => {
  it("splits 60 questions by the domain weights", () => {
    expect(examQuotas()).toEqual({ D1: 16, D2: 11, D3: 12, D4: 12, D5: 9 });
  });

  it("always adds up to the requested total", () => {
    for (const total of [20, 37, 60, 101]) expect(sumOf(examQuotas(total))).toBe(total);
    expect(examQuotas(20)).toEqual({ D1: 5, D2: 4, D3: 4, D4: 4, D5: 3 });
  });
});

describe("exam availability", () => {
  it("is available when every domain has enough questions", () => {
    expect(examAvailability(makeFullCatalog(22)).isAvailable).toBe(true);
  });

  it("names the domains that have too few questions", () => {
    const result = examAvailability(makeFullCatalog(10));
    expect(result.isAvailable).toBe(false);
    expect(result.shortages).toContain("D1 needs 16, has 10");
  });

  it("needs at least four scenarios with 60 questions together", () => {
    expect(scenarioExamAvailability(makeFullCatalog(22)).isAvailable).toBe(true);
    expect(
      scenarioExamAvailability(makeCatalog([makeQuestion("a", { scenario: "s1" })])).isAvailable,
    ).toBe(false);
  });
});

describe("question selection", () => {
  it("picks 60 questions that follow the domain quotas", () => {
    const picked = selectExamQuestions(makeFullCatalog(22));
    expect(picked).toHaveLength(60);
    expect(picked.filter((question) => question.domain === "D1")).toHaveLength(16);
    expect(picked.filter((question) => question.domain === "D5")).toHaveLength(9);
  });

  it("keeps questions of one scenario together", () => {
    const picked = selectExamQuestions(makeFullCatalog(22));
    const seen: string[] = [];
    for (const question of picked) {
      const scenario = question.scenario ?? "";
      if (seen[seen.length - 1] !== scenario) {
        expect(seen).not.toContain(scenario);
        seen.push(scenario);
      }
    }
  });

  it("takes 60 questions from at most four scenarios for the scenario exam", () => {
    const picked = selectScenarioExamQuestions(makeFullCatalog(22));
    expect(picked).toHaveLength(60);
    expect(new Set(picked.map((question) => question.scenario)).size).toBeLessThanOrEqual(4);
  });
});

describe("createExam", () => {
  const catalog = makeFullCatalog(22);

  it("sets an end time of 120 minutes for a timed exam", () => {
    const exam = createExam(catalog, 1000, false, "timed");
    expect(exam.endTime).toBe(1000 + 120 * MINUTE);
    expect(exam.questions).toHaveLength(60);
    expect(exam.answers.every((answer) => answer === null)).toBe(true);
  });

  it("has no end time without a time limit and in review mode", () => {
    expect(createExam(catalog, 0, false, "untimed").endTime).toBeNull();
    expect(createExam(catalog, 0, false, "review").endTime).toBeNull();
  });

  it("falls back to a timed exam for an unknown mode", () => {
    expect(createExam(catalog, 0, false, "x" as never).mode).toBe("timed");
  });
});

function smallExam(mode: "timed" | "untimed" | "review" = "timed", now = 0): Exam {
  const questions = [
    makeQuestion("single", { domain: "D1", correct: [0] }),
    makeQuestion("multi", { domain: "D2", correct: [1, 2] }),
    makeQuestion("third", { domain: "D1", correct: [3] }),
  ];
  const exam = createExam(makeCatalog(questions), now, false, mode);
  // use a fixed order of questions and options
  exam.questions = questions.map((question) => ({
    ...exam.questions.find((item) => item.id === question.id)!,
    options: exam.questions
      .find((item) => item.id === question.id)!
      .options.slice()
      .sort((a, b) => a.originalIndex - b.originalIndex),
  }));
  return exam;
}

describe("timer", () => {
  it("counts the remaining time and has none for an untimed exam", () => {
    const exam = smallExam("timed", 0);
    expect(examRemainingMs(exam, 30 * MINUTE)).toBe(90 * MINUTE);
    expect(examRemainingMs(smallExam("untimed"), 5)).toBe(Infinity);
  });

  it("keeps the time left the same while paused", () => {
    const exam = smallExam("timed", 0);
    pauseExam(exam, 10 * MINUTE);
    expect(examRemainingMs(exam, 50 * MINUTE)).toBe(110 * MINUTE);
    resumePausedExam(exam, 50 * MINUTE);
    expect(exam.pausedAt).toBeNull();
    expect(examRemainingMs(exam, 50 * MINUTE)).toBe(110 * MINUTE);
    expect(exam.wasPaused).toBe(true);
  });

  it("does not mark an untimed exam as paused", () => {
    const exam = smallExam("untimed");
    pauseExam(exam, 100);
    expect(exam.wasPaused).toBe(false);
  });

  it("adds the time spent on a question when leaving it", () => {
    const exam = smallExam();
    exam.visitStart = 1000;
    noteExamLeave(exam, 4000);
    expect(exam.spent[0]).toBe(3000);
    expect(exam.visitStart).toBeNull();
  });
});

describe("answering", () => {
  it("replaces the choice for single choice and clears it when the last option is removed", () => {
    const exam = smallExam();
    selectExamOption(exam, 1);
    selectExamOption(exam, 2);
    expect(exam.answers[0]).toEqual([2]);
    expect(isExamAnswered(exam, 0)).toBe(true);
  });

  it("counts a Select 2 question as answered only with both options", () => {
    const exam = smallExam();
    exam.currentIndex = 1;
    selectExamOption(exam, 1);
    expect(isExamAnswered(exam, 1)).toBe(false);
    selectExamOption(exam, 2);
    expect(isExamAnswered(exam, 1)).toBe(true);
    expect(countExamAnswered(exam)).toBe(1);
  });

  it("locks a checked answer in review mode", () => {
    const exam = smallExam("review");
    selectExamOption(exam, 0);
    exam.checked[0] = true;
    selectExamOption(exam, 1);
    expect(exam.answers[0]).toEqual([0]);
  });
});

describe("isExamPassed", () => {
  it("passes with 44 of 60 and fails with 43", () => {
    expect(isExamPassed(44, 60)).toBe(true);
    expect(isExamPassed(43, 60)).toBe(false);
  });

  it("does not pass an empty exam", () => {
    expect(isExamPassed(0, 0)).toBe(false);
  });
});

describe("scoreExam", () => {
  function answeredExam(): Exam {
    const exam = smallExam();
    exam.answers[0] = [0]; // right
    exam.answers[1] = [1, 0]; // wrong Select 2
    exam.answers[2] = null; // unanswered
    return exam;
  }

  it("counts unanswered and wrong questions as wrong", () => {
    const score = scoreExam(answeredExam(), false, 10 * MINUTE);
    expect(score).toMatchObject({ total: 3, correct: 1, wrong: 2, unanswered: 1, percent: 33 });
    expect(score.perDomain.D1).toEqual({ correct: 1, total: 2 });
    expect(score.wrongQuestions.map((item) => item.question.id)).toEqual(["multi", "third"]);
  });

  it("limits the duration of a timed exam to its end time", () => {
    const score = scoreExam(answeredExam(), true, 500 * MINUTE);
    expect(score.durationSeconds).toBe(120 * 60);
    expect(score.timedOut).toBe(true);
  });

  it("measures the real duration of an untimed exam", () => {
    const exam = smallExam("untimed", 0);
    expect(scoreExam(exam, false, 5 * MINUTE).durationSeconds).toBe(300);
  });
});

describe("pace", () => {
  it("averages only opened questions and lists the slowest", () => {
    const exam = smallExam();
    exam.spent = [1000, 3000, 0];
    exam.marked = [false, true, false];
    const pace = examPace(exam);
    expect(pace.averageMs).toBe(2000);
    expect(pace.slowest[0]).toEqual({ number: 2, ms: 3000, marked: true });
    expect(pace).toMatchObject({ markedMs: 3000, markedCount: 1 });
  });

  it("is ahead of the plan when answers come faster than two minutes each", () => {
    const exam = smallExam();
    exam.answers[0] = [0];
    exam.answers[2] = [3];
    expect(examPlanDelayMs(exam, 2 * MINUTE)).toBeLessThan(0);
    expect(examPlanDelayMs(exam, 20 * MINUTE)).toBeGreaterThan(0);
  });
});

describe("serializeExam and restoreExam", () => {
  it("restores answers, marks, time and pause state", () => {
    const exam = smallExam("timed", 1000);
    exam.answers[0] = [0];
    exam.marked[1] = true;
    exam.spent[2] = 500;
    exam.currentIndex = 2;
    pauseExam(exam, 5000);
    const saved = JSON.parse(JSON.stringify(serializeExam(exam)));
    const restored = restoreExam(exam.catalog, saved);
    expect(restored).toMatchObject({
      currentIndex: 2,
      pausedAt: 5000,
      wasPaused: true,
      endTime: exam.endTime,
    });
    expect(restored?.answers[0]).toEqual([0]);
    expect(restored?.marked[1]).toBe(true);
    expect(restored?.spent[2]).toBe(500);
  });

  it("only keeps the checked flag in review mode", () => {
    const exam = smallExam("review");
    exam.checked[0] = true;
    expect(restoreExam(exam.catalog, serializeExam(exam))?.checked[0]).toBe(true);
    const saved = serializeExam(exam);
    saved.mode = "untimed";
    expect(restoreExam(exam.catalog, saved)?.checked[0]).toBe(false);
  });

  it("rejects damaged data", () => {
    const exam = smallExam("timed", 0);
    const good = () => JSON.parse(JSON.stringify(serializeExam(exam)));
    expect(restoreExam(exam.catalog, null)).toBeNull();
    expect(restoreExam(exam.catalog, { ...good(), questions: [] })).toBeNull();
    expect(restoreExam(exam.catalog, { ...good(), startedAt: "x" })).toBeNull();
    expect(restoreExam(exam.catalog, { ...good(), endTime: null })).toBeNull();
    expect(restoreExam(makeCatalog([makeQuestion("other")]), good())).toBeNull();
    const badOrder = good();
    badOrder.questions[0].optionOrder = [0, 0, 1, 2];
    expect(restoreExam(exam.catalog, badOrder)).toBeNull();
    const tooMany = good();
    tooMany.questions[0].answer = [0, 1];
    expect(restoreExam(exam.catalog, tooMany)).toBeNull();
  });

  it("rejects an untimed exam that has an end time", () => {
    const exam = smallExam("untimed");
    const saved = { ...serializeExam(exam), endTime: 5 };
    expect(restoreExam(exam.catalog, saved)).toBeNull();
  });
});

describe("applyExamTracking", () => {
  it("puts wrong answers into box 1, keeps the box of right ones and skips unanswered questions", () => {
    const exam = smallExam();
    saveProgress({
      "test::single": { box: 4, right: 0, wrong: 0, last: 0, byDevice: {} },
      "test::multi": { box: 3, right: 0, wrong: 0, last: 0, byDevice: {} },
    });
    exam.answers[0] = [0]; // right
    exam.answers[1] = [0, 1]; // wrong
    exam.answers[2] = null; // not tracked
    expect(applyExamTracking(exam, 777)).toBe(true);

    const progress = loadProgress();
    expect(progressEntry(progress, "test", "single")).toMatchObject({
      box: 4,
      right: 1,
      last: 777,
    });
    expect(progressEntry(progress, "test", "multi")).toMatchObject({ box: 1, wrong: 1 });
    expect(progress["test::third"]).toBeUndefined();
    expect(loadHistory().map((entry) => [entry.questionId, entry.correct, entry.mode])).toEqual([
      ["single", true, "exam"],
      ["multi", false, "exam"],
    ]);
  });
});

describe("recordExamResult", () => {
  it("stores the score of a finished exam", () => {
    const exam = smallExam();
    exam.answers[0] = [0];
    const score = scoreExam(exam, false, 60_000);
    expect(recordExamResult(exam, score, 99)).toBe(true);
    expect(loadExamResults()).toEqual([
      {
        t: 99,
        catalogId: "test",
        total: 3,
        correct: 1,
        percent: 33,
        perDomain: { D1: { correct: 1, total: 2 }, D2: { correct: 0, total: 1 } },
        timedOut: false,
        mode: "timed",
        durationSeconds: 60,
      },
    ]);
  });
});

describe("pace line", () => {
  it("is not known before the first answers", () => {
    expect(isPaceKnown(smallExam())).toBe(false);
  });

  it("is known from five answered questions", () => {
    const exam = smallExam();
    exam.questions = [...exam.questions, ...exam.questions]; // six single-answer slots are enough here
    const singles = exam.questions.map((question) => requiredSelections(question) === 1);
    exam.answers = exam.questions.map((_, index) => (singles[index] ? [0] : null));
    expect(countExamAnswered(exam)).toBe(4);
    expect(isPaceKnown(exam)).toBe(false);
    exam.answers[1] = [1, 2];
    expect(countExamAnswered(exam)).toBe(5);
    expect(isPaceKnown(exam)).toBe(true);
  });
});

describe("time announcements", () => {
  const MINUTE = 60_000;

  it("has none while plenty of time is left", () => {
    expect(reachedAnnouncements(30 * MINUTE)).toEqual([]);
  });

  it("reaches the ten minute point at ten minutes", () => {
    expect(reachedAnnouncements(10 * MINUTE)).toEqual([10]);
  });

  it("reaches both points in the last minute", () => {
    expect(reachedAnnouncements(59_000)).toEqual([10, 1]);
  });

  it("has none without a time limit or when time is up", () => {
    expect(reachedAnnouncements(Infinity)).toEqual([]);
    expect(reachedAnnouncements(0)).toEqual([]);
  });
});
