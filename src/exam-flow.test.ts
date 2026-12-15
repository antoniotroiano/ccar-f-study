import { beforeEach, describe, expect, it, vi } from "vitest";
import { examRemainingMs, isExamAnswered } from "./exam";
import {
  EXAM_SAVE_ERROR_MESSAGE,
  canOpenQuestion,
  checkAnswer,
  chooseOption,
  discardExam,
  enterQuestion,
  isTimeUp,
  moveToQuestion,
  pauseAndSave,
  pausedExamOf,
  resumeExam,
  startNewExam,
  submitExam,
  toggleMark,
} from "./exam-flow";
import {
  KEY_EXAMS,
  KEY_EXAM_RESULTS,
  KEY_HISTORY,
  KEY_PROGRESS,
  loadExam,
  loadExamResults,
  loadHistory,
  loadProgress,
} from "./storage";
import { makeFullCatalog } from "./test-helpers";
import type { Exam } from "./types";

const catalog = makeFullCatalog(16);
const MINUTE = 60_000;
const START = 1_000_000;

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

function newExam(mode: "timed" | "untimed" | "review" = "timed"): Exam {
  return startNewExam(catalog, false, mode, START);
}

// the position of the right option of a question in its shuffled options
function rightPosition(exam: Exam, index: number): number {
  return exam.questions[index]?.options.findIndex((option) => option.isCorrect) ?? -1;
}

function answerRight(exam: Exam, index: number): void {
  exam.currentIndex = index;
  chooseOption(exam, rightPosition(exam, index));
}

function answerWrong(exam: Exam, index: number): void {
  exam.currentIndex = index;
  chooseOption(exam, exam.questions[index]?.options.findIndex((option) => !option.isCorrect) ?? 0);
}

describe("startNewExam", () => {
  it("creates an exam of 60 questions and saves it", () => {
    const exam = newExam();
    expect(exam.questions).toHaveLength(60);
    expect(loadExam(catalog.id)).not.toBeNull();
  });

  it("replaces a running exam of the same catalog", () => {
    const first = newExam();
    const second = newExam();
    expect(pausedExamOf(catalog)?.questions.map((q) => q.id)).toEqual(
      second.questions.map((q) => q.id),
    );
    expect(second.questions.map((q) => q.id)).not.toEqual(first.questions.map((q) => q.id));
  });

  it("has no end time in untimed and review mode", () => {
    expect(newExam("untimed").endTime).toBeNull();
    expect(newExam("review").endTime).toBeNull();
  });
});

describe("answering", () => {
  it("saves the chosen option and counts the question as answered", () => {
    const exam = newExam();
    answerRight(exam, 0);
    expect(isExamAnswered(exam, 0)).toBe(true);
    expect(pausedExamOf(catalog)?.answers[0]).toEqual(exam.answers[0]);
  });

  it("replaces the answer when another option is chosen", () => {
    const exam = newExam();
    answerRight(exam, 0);
    answerWrong(exam, 0);
    expect(exam.answers[0]).toEqual([exam.questions[0]?.options.findIndex((o) => !o.isCorrect)]);
  });

  it("does not record anything in the statistics before the exam is submitted", () => {
    const exam = newExam();
    answerWrong(exam, 0);
    expect(loadHistory()).toEqual([]);
    expect(loadProgress()).toEqual({});
  });

  it("marks and unmarks a question", () => {
    const exam = newExam();
    toggleMark(exam);
    expect(pausedExamOf(catalog)?.marked[0]).toBe(true);
    toggleMark(exam);
    expect(pausedExamOf(catalog)?.marked[0]).toBe(false);
  });
});

describe("review mode", () => {
  it("locks an answer once it is checked", () => {
    const exam = newExam("review");
    answerRight(exam, 0);
    expect(checkAnswer(exam)).toBe(true);
    const before = [...(exam.answers[0] ?? [])];
    chooseOption(exam, (before[0] ?? 0) === 0 ? 1 : 0);
    expect(exam.answers[0]).toEqual(before);
  });

  it("does not check a question that is not answered", () => {
    const exam = newExam("review");
    expect(checkAnswer(exam)).toBeNull();
    expect(exam.checked[0]).toBe(false);
  });
});

describe("moving between questions", () => {
  it("adds the time on the question and saves the new position", () => {
    const exam = newExam();
    enterQuestion(exam, START);
    moveToQuestion(exam, 1, START + 30_000);
    expect(exam.spent[0]).toBe(30_000);
    expect(exam.currentIndex).toBe(1);
    expect(pausedExamOf(catalog)?.currentIndex).toBe(1);
  });

  it("keeps the first visit time when a question is entered twice", () => {
    const exam = newExam();
    enterQuestion(exam, START);
    enterQuestion(exam, START + 5000);
    expect(exam.visitStart).toBe(START);
  });

  it("lets any question of the exam be opened, answered or not", () => {
    const exam = newExam();
    expect(canOpenQuestion(exam, 0)).toBe(true);
    expect(canOpenQuestion(exam, 17)).toBe(true);
    expect(canOpenQuestion(exam, exam.questions.length - 1)).toBe(true);
  });

  it("does not open a question outside the exam", () => {
    const exam = newExam();
    expect(canOpenQuestion(exam, exam.questions.length)).toBe(false);
    expect(canOpenQuestion(exam, -1)).toBe(false);
  });
});

describe("pause and resume", () => {
  it("stops the clock and keeps the time that was left", () => {
    const exam = newExam();
    const { message } = pauseAndSave(exam, START + 10 * MINUTE);
    expect(message).toBe("Exam paused. The timer is stopped until you resume.");
    const result = resumeExam(catalog, START + 50 * MINUTE);
    if (!("exam" in result)) throw new Error(result.message);
    expect(examRemainingMs(result.exam, START + 50 * MINUTE)).toBe(110 * MINUTE);
    expect(result.exam.wasPaused).toBe(true);
  });

  it("says the exam is saved when there is no clock", () => {
    const exam = newExam("untimed");
    expect(pauseAndSave(exam, START).message).toBe("Exam saved. Resume it from the start page.");
  });

  it("discards an exam that no longer matches the catalog", () => {
    newExam();
    const other = makeFullCatalog(16, { id: "test" });
    const changed = { ...other, questions: other.questions.slice(1) };
    expect(resumeExam(changed, START)).toEqual({
      message: "The running exam no longer matches the catalog and was discarded.",
    });
    expect(loadExam(catalog.id)).toBeNull();
  });

  it("removes a discarded exam", () => {
    newExam();
    discardExam(catalog);
    expect(pausedExamOf(catalog)).toBeNull();
  });

  it("reports an empty clock", () => {
    const exam = newExam();
    expect(isTimeUp(exam, START + 119 * MINUTE)).toBe(false);
    expect(isTimeUp(exam, START + 120 * MINUTE)).toBe(true);
    expect(isTimeUp(newExam("untimed"), START + 999 * MINUTE)).toBe(false);
  });
});

describe("submitExam", () => {
  it("scores, records answers and the result, and removes the saved exam", () => {
    const exam = newExam();
    answerRight(exam, 0);
    answerWrong(exam, 1);
    const result = submitExam(exam, false, START + 5 * MINUTE);
    if (!("score" in result)) throw new Error(result.message);
    expect(result.score.correct).toBe(1);
    expect(result.score.unanswered).toBe(58);
    expect(loadHistory()).toHaveLength(2);
    expect(loadExamResults()).toHaveLength(1);
    expect(loadExam(catalog.id)).toBeNull();
  });

  it("puts a wrong answer into box 1", () => {
    const exam = newExam();
    answerWrong(exam, 0);
    submitExam(exam, false, START);
    const boxes = Object.values(loadProgress()).map((entry) => entry.box);
    expect(boxes).toEqual([1]);
  });

  it("marks a result of a timed-out exam", () => {
    const exam = newExam();
    const result = submitExam(exam, true, START + 130 * MINUTE);
    if (!("score" in result)) throw new Error(result.message);
    expect(result.score.timedOut).toBe(true);
    expect(result.score.durationSeconds).toBe(120 * 60);
  });

  it("keeps the exam and the old data when the result cannot be stored", () => {
    const exam = newExam();
    answerRight(exam, 0);
    const realSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
      this: Storage,
      key: string,
      value: string,
    ) {
      if (key === KEY_EXAM_RESULTS) throw new Error("full");
      realSetItem.call(this, key, value);
    });
    const result = submitExam(exam, false, START);
    expect(result).toEqual({ message: EXAM_SAVE_ERROR_MESSAGE });
    expect(localStorage.getItem(KEY_PROGRESS)).toBeNull();
    expect(localStorage.getItem(KEY_HISTORY)).toBeNull();
    expect(localStorage.getItem(KEY_EXAMS)).not.toBeNull();
    expect(pausedExamOf(catalog)).not.toBeNull();
  });
});
