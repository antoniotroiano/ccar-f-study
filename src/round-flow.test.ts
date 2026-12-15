import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  SAVE_ERROR_MESSAGE,
  answerQuestion,
  finishRound,
  mistakeCountFor,
  openQuestion,
  pausedDiagnosticOf,
  pausedRoundOf,
  rateQuestion,
  saveRound,
  startNewRound,
  starredCountFor,
  toggleBookmark,
  type FlowContext,
} from "./round-flow";
import {
  KEY_RUNS,
  isBookmarked,
  loadHistory,
  loadProgress,
  loadRounds,
  loadRun,
  progressKey,
} from "./storage";
import { makeCatalog, makeFullCatalog, makeQuestion, TEST_TASK_STATEMENTS } from "./test-helpers";
import type { Round, Settings } from "./types";

const SETTINGS: Settings = {
  length: 5,
  domain: "all",
  checkFirst: false,
  examMode: "timed",
  shortcuts: true,
  repeat: {},
  examDate: null,
  repeatDefault: false,
  newQuestionShare: "balanced",
  fontSize: "normal",
  reduceMotion: "device",
  backupReminder: true,
  notesDomain: null,
};

const catalog = makeFullCatalog(4);
const context: FlowContext = {
  catalogs: [catalog],
  taskStatements: TEST_TASK_STATEMENTS,
  settings: SETTINGS,
};

function newRound(settings: Partial<Settings> = {}, length = 3): Round {
  const result = startNewRound(catalog, "all", length, "mixed", {
    ...context,
    settings: { ...SETTINGS, ...settings },
  });
  if ("message" in result) throw new Error(result.message);
  return result.round;
}

// the position of the correct option (original index 0) in the shuffled options
function correctPosition(round: Round, index = round.currentIndex): number {
  return round.questions[index]?.options.findIndex((option) => option.isCorrect) ?? -1;
}

function wrongPosition(round: Round, index = round.currentIndex): number {
  return round.questions[index]?.options.findIndex((option) => !option.isCorrect) ?? -1;
}

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("startNewRound", () => {
  it("creates a round with the requested number of questions and saves it", () => {
    const round = newRound({}, 3);
    expect(round.questions).toHaveLength(3);
    expect(round.mode).toBe("mixed");
    expect(loadRun(catalog.id)).not.toBeNull();
  });

  it("limits a focus to the matching questions", () => {
    const result = startNewRound(catalog, "D2", 50, "mixed", context);
    if ("message" in result) throw new Error(result.message);
    expect(result.round.questions).toHaveLength(4);
    expect(result.round.questions.every((question) => question.domain === "D2")).toBe(true);
  });

  it("takes the repeat switch of the catalog from the settings", () => {
    expect(newRound({ repeat: { [catalog.id]: true } }).repeatWrong).toBe(true);
    expect(newRound({ repeat: {} }).repeatWrong).toBe(false);
  });

  it("says so when there are no questions for the selection", () => {
    const empty = makeCatalog([]);
    const result = startNewRound(empty, "all", 5, "mixed", { ...context, catalogs: [empty] });
    expect(result).toEqual({ message: "No questions available for this selection." });
    expect(loadRun(empty.id)).toBeNull();
  });

  it("says so when no mistakes are left", () => {
    expect(startNewRound(catalog, "all", 5, "mistakes", context)).toEqual({
      message: "No mistakes left to practise. Well done!",
    });
  });

  it("says so when no question is starred", () => {
    expect(startNewRound(catalog, "all", 5, "starred", context)).toEqual({
      message: "No starred questions yet. Tap the star on a question to add one.",
    });
  });

  it("says so when no domain is below target", () => {
    expect(startNewRound(catalog, "all", 5, "weak", context)).toEqual({
      message: "No domain is below target right now. Well done!",
    });
  });

  it("starts a diagnostic round with questions from several domains", () => {
    const result = startNewRound(catalog, "all", 20, "diagnostic", context);
    if ("message" in result) throw new Error(result.message);
    expect(new Set(result.round.questions.map((question) => question.domain)).size).toBeGreaterThan(
      1,
    );
  });
});

describe("answerQuestion", () => {
  it("waits for a rating after a right answer and counts nothing yet", () => {
    const round = newRound();
    expect(answerQuestion(round, 0, [correctPosition(round)])).toBe(true);
    expect(round.answers[0]).toMatchObject({ isCorrect: true, rating: null });
    expect(loadHistory()).toHaveLength(0);
  });

  it("rates a wrong answer automatically and counts it at once", () => {
    const round = newRound();
    expect(answerQuestion(round, 0, [wrongPosition(round)])).toBe(true);
    expect(round.answers[0]).toMatchObject({ isCorrect: false, rating: "again" });
    expect(loadHistory()).toMatchObject([{ correct: false }]);
    const id = round.questions[0]?.id ?? "";
    expect(loadProgress()[progressKey(catalog.id, id)]?.box).toBe(1);
  });

  it("brings a wrong question back at the end when repeating is on", () => {
    const round = newRound({ repeat: { [catalog.id]: true } });
    answerQuestion(round, 0, [wrongPosition(round)]);
    expect(round.questions).toHaveLength(4);
    expect(round.questions[3]).toMatchObject({ isRepeat: true, repeatNumber: 1 });
  });

  it("does not add a repeat when the switch is off", () => {
    const round = newRound();
    answerQuestion(round, 0, [wrongPosition(round)]);
    expect(round.questions).toHaveLength(3);
  });

  it("ignores a second answer to the same question", () => {
    const round = newRound();
    answerQuestion(round, 0, [wrongPosition(round)]);
    expect(answerQuestion(round, 0, [correctPosition(round)])).toBeNull();
    expect(round.answers[0]?.isCorrect).toBe(false);
  });

  it("ignores a selection with the wrong number of options", () => {
    const round = newRound();
    expect(answerQuestion(round, 0, [])).toBeNull();
    expect(answerQuestion(round, 0, [0, 1])).toBeNull();
    expect(round.answers[0]).toBeUndefined();
  });

  it("ignores a question that does not exist", () => {
    expect(answerQuestion(newRound(), 99, [0])).toBeNull();
  });

  it("scores a Select 2 question as wrong when only one right option is chosen", () => {
    const multi = makeCatalog([makeQuestion("m1", { correct: [0, 1] })]);
    const result = startNewRound(multi, "all", 5, "mixed", { ...context, catalogs: [multi] });
    if ("message" in result) throw new Error(result.message);
    const round = result.round;
    const rightPositions =
      round.questions[0]?.options
        .map((option, position) => (option.isCorrect ? position : -1))
        .filter((position) => position !== -1) ?? [];
    expect(answerQuestion(round, 0, rightPositions)).toBe(true);
    expect(round.answers[0]?.isCorrect).toBe(true);

    const second = startNewRound(multi, "all", 5, "mixed", { ...context, catalogs: [multi] });
    if ("message" in second) throw new Error(second.message);
    const partly = [
      rightPositions[0] ?? 0,
      second.round.questions[0]?.options.findIndex((o) => !o.isCorrect) ?? 0,
    ];
    answerQuestion(second.round, 0, partly);
    expect(second.round.answers[0]?.isCorrect).toBe(false);
  });

  it("reports that the answer could not be stored when saving fails", () => {
    const round = newRound();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(answerQuestion(round, 0, [wrongPosition(round)])).toBe(false);
    expect(SAVE_ERROR_MESSAGE).toMatch(/not stored/);
  });
});

describe("rateQuestion", () => {
  it("completes a right answer and moves the question to box 2 when rated Sure", () => {
    const round = newRound();
    answerQuestion(round, 0, [correctPosition(round)]);
    expect(rateQuestion(round, 0, "sure")).toBe(true);
    const id = round.questions[0]?.id ?? "";
    expect(loadProgress()[progressKey(catalog.id, id)]).toMatchObject({ box: 2, right: 1 });
    expect(loadHistory()).toMatchObject([{ correct: true }]);
  });

  it("counts Guessed as not correct and puts the question in box 1", () => {
    const round = newRound();
    answerQuestion(round, 0, [correctPosition(round)]);
    rateQuestion(round, 0, "guessed");
    expect(loadHistory()).toMatchObject([{ correct: false }]);
    const id = round.questions[0]?.id ?? "";
    expect(loadProgress()[progressKey(catalog.id, id)]?.box).toBe(1);
  });

  it("keeps the box on Unsure", () => {
    const round = newRound();
    answerQuestion(round, 0, [correctPosition(round)]);
    rateQuestion(round, 0, "unsure");
    const id = round.questions[0]?.id ?? "";
    expect(loadProgress()[progressKey(catalog.id, id)]?.box).toBe(1);
    expect(loadHistory()).toMatchObject([{ correct: true }]);
  });

  it("does nothing when no rating is due", () => {
    const round = newRound();
    expect(rateQuestion(round, 0, "sure")).toBeNull();
    answerQuestion(round, 0, [wrongPosition(round)]);
    expect(rateQuestion(round, 0, "sure")).toBeNull();
    expect(round.answers[0]?.rating).toBe("again");
  });
});

describe("pausing and resuming", () => {
  it("restores the paused round with its answers and position", () => {
    const round = newRound();
    answerQuestion(round, 0, [wrongPosition(round)]);
    openQuestion(round, 1);
    const restored = pausedRoundOf(catalog);
    expect(restored?.currentIndex).toBe(1);
    expect(restored?.answers[0]).toMatchObject({ isCorrect: false });
    expect(restored?.questions.map((question) => question.id)).toEqual(
      round.questions.map((question) => question.id),
    );
  });

  it("returns null when there is no paused round", () => {
    expect(pausedRoundOf(catalog)).toBeNull();
  });

  it("finds a paused diagnostic but not a paused round of another mode", () => {
    newRound();
    expect(pausedDiagnosticOf(catalog)).toBeNull();
    const result = startNewRound(catalog, "all", 3, "diagnostic", context);
    if ("message" in result) throw new Error(result.message);
    expect(pausedDiagnosticOf(catalog)?.mode).toBe("diagnostic");
  });

  it("finds no paused diagnostic when nothing is paused", () => {
    expect(pausedDiagnosticOf(catalog)).toBeNull();
  });

  it("returns null when the saved round no longer fits the catalog", () => {
    newRound();
    const smaller = makeCatalog([makeQuestion("other")], { id: catalog.id });
    expect(pausedRoundOf(smaller)).toBeNull();
  });

  it("returns null for damaged saved data", () => {
    localStorage.setItem(KEY_RUNS, JSON.stringify({ [catalog.id]: { questions: "x" } }));
    expect(pausedRoundOf(catalog)).toBeNull();
  });

  it("reports a failed save", () => {
    const round = newRound();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(saveRound(round)).toBe(false);
  });
});

describe("finishRound", () => {
  function finishedRound(): Round {
    const round = newRound({}, 2);
    answerQuestion(round, 0, [correctPosition(round, 0)]);
    rateQuestion(round, 0, "sure");
    answerQuestion(round, 1, [wrongPosition(round, 1)]);
    return round;
  }

  it("calculates the result, records the round and clears the paused round", () => {
    const outcome = finishRound(finishedRound());
    expect(outcome.results).toMatchObject({ total: 2, correct: 1, wrong: 1, percent: 50 });
    expect(outcome.isStored).toBe(true);
    expect(loadRounds()).toMatchObject([{ catalogId: catalog.id, length: 2, correct: 1 }]);
    expect(loadRun(catalog.id)).toBeNull();
  });

  it("returns the boxes of the questions of the round", () => {
    const outcome = finishRound(finishedRound());
    expect(outcome.boxes[1]).toBe(1);
    expect(outcome.boxes[2]).toBe(1);
  });

  it("reports a failed save and still clears the paused round", () => {
    const round = finishedRound();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(finishRound(round).isStored).toBe(false);
  });
});

describe("mistakeCountFor", () => {
  it("counts the questions in box 1 for the focus", () => {
    expect(mistakeCountFor(catalog, "all", TEST_TASK_STATEMENTS)).toBe(0);
    const round = newRound({}, 3);
    answerQuestion(round, 0, [wrongPosition(round)]);
    expect(mistakeCountFor(catalog, "all", TEST_TASK_STATEMENTS)).toBe(1);
  });
});

describe("bookmarks", () => {
  const [first, second] = catalog.questions;

  it("starts a round of the starred questions only and keeps it as a paused starred round", () => {
    toggleBookmark(catalog, first!.id, true);
    toggleBookmark(catalog, second!.id, true);
    const result = startNewRound(catalog, "all", 5, "starred", context);
    if ("message" in result) throw new Error(result.message);
    expect(result.round.questions.map((question) => question.id).sort()).toEqual(
      [first!.id, second!.id].sort(),
    );
    expect(pausedRoundOf(catalog)?.mode).toBe("starred");
  });

  it("counts the starred questions of a focus", () => {
    toggleBookmark(catalog, first!.id, true);
    expect(starredCountFor(catalog, "all", TEST_TASK_STATEMENTS)).toBe(1);
    expect(starredCountFor(catalog, first!.domain, TEST_TASK_STATEMENTS)).toBe(1);
    expect(starredCountFor(catalog, "D5", TEST_TASK_STATEMENTS)).toBe(0);
  });

  it("stars and un-stars a question and stores the change", () => {
    expect(toggleBookmark(catalog, first!.id, true)).toBe(true);
    expect(isBookmarked(loadProgress(), catalog.id, first!.id)).toBe(true);
    expect(toggleBookmark(catalog, first!.id, false)).toBe(true);
    expect(isBookmarked(loadProgress(), catalog.id, first!.id)).toBe(false);
  });

  it("keeps the star through a paused round and later answers", () => {
    toggleBookmark(catalog, first!.id, true);
    const round = newRound({}, 3);
    answerQuestion(round, 0, [wrongPosition(round)]);
    expect(isBookmarked(loadProgress(), catalog.id, first!.id)).toBe(true);
  });

  it("reports false when the star could not be stored", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(toggleBookmark(catalog, first!.id, true)).toBe(false);
  });
});
