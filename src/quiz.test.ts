import { describe, expect, it } from "vitest";
import {
  addRepeat,
  answerStates,
  buildQuestion,
  calculateResults,
  countCompleted,
  createRound,
  firstOpenIndex,
  isMultipleResponse,
  isSelectionCorrect,
  needsRating,
  percent,
  rateAnswer,
  readSavedSelection,
  requiredSelections,
  restoreRound,
  roundLength,
  serializeRound,
  shouldRepeat,
  shuffle,
  submitAnswer,
  toggleSelection,
} from "./quiz";
import type { Catalog, Question, Round } from "./types";

function question(id: string, correct: number[], options = 4): Question {
  return {
    id,
    domain: "D1",
    question: `Question ${id}?`,
    options: Array.from({ length: options }, (_, index) => `option ${index}`),
    correct,
    optionExplanations: Array.from({ length: options }, (_, index) => `why ${index}`),
    docs: [],
  };
}

function catalogOf(...questions: Question[]): Catalog {
  return { id: "test", title: "Test", description: "", questions };
}

// A round without shuffling: options stay in their original order.
function plainRound(questions: Question[], repeatWrong = false): Round {
  const catalog = catalogOf(...questions);
  const round = createRound(catalog, questions, "all", questions.length, repeatWrong, "mixed");
  round.questions = questions.map((item) =>
    buildQuestion(
      item,
      item.options.map((_, index) => index),
      0,
    ),
  );
  return round;
}

describe("shuffle", () => {
  it("keeps all items and does not change the input", () => {
    const input = [1, 2, 3, 4, 5];
    const result = shuffle(input);
    expect(result.slice().sort()).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });

  it("is repeatable with a fixed random source", () => {
    const sequence = [0.1, 0.9, 0.5, 0.3];
    const make = () => {
      let at = 0;
      return () => sequence[at++ % sequence.length] as number;
    };
    expect(shuffle([1, 2, 3, 4, 5], make())).toEqual(shuffle([1, 2, 3, 4, 5], make()));
  });
});

describe("buildQuestion", () => {
  it("keeps explanation and correctness with the option when the order changes", () => {
    const built = buildQuestion(question("q1", [2]), [3, 2, 1, 0], 0);
    expect(built.options.map((option) => option.originalIndex)).toEqual([3, 2, 1, 0]);
    expect(built.options[1]).toMatchObject({
      text: "option 2",
      explanation: "why 2",
      isCorrect: true,
    });
    expect(built.options[0]?.isCorrect).toBe(false);
  });

  it("marks repeats and uses null for missing optional fields", () => {
    const built = buildQuestion(question("q1", [0]), [0, 1, 2, 3], 2);
    expect(built).toMatchObject({
      isRepeat: true,
      repeatNumber: 2,
      explanation: null,
      scenario: null,
    });
  });
});

describe("createRound", () => {
  it("falls back to mixed for an unknown mode", () => {
    const round = createRound(catalogOf(), [], "all", 5, false, "other" as never);
    expect(round.mode).toBe("mixed");
  });

  it("builds one round question per source question", () => {
    const sources = [question("a", [0]), question("b", [1])];
    const round = createRound(catalogOf(...sources), sources, "D1", 2, true, "weak");
    expect(round.questions.map((item) => item.id).sort()).toEqual(["a", "b"]);
    expect(round).toMatchObject({ domainFilter: "D1", repeatWrong: true, mode: "weak" });
  });
});

describe("selections", () => {
  const single = buildQuestion(question("s", [1]), [0, 1, 2, 3], 0);
  const multi = buildQuestion(question("m", [0, 2]), [0, 1, 2, 3], 0);

  it("knows how many options a question needs", () => {
    expect(requiredSelections(single)).toBe(1);
    expect(requiredSelections(multi)).toBe(2);
    expect(isMultipleResponse(multi)).toBe(true);
    expect(isMultipleResponse(single)).toBe(false);
  });

  it("scores a single choice answer", () => {
    expect(isSelectionCorrect(single, [1])).toBe(true);
    expect(isSelectionCorrect(single, [0])).toBe(false);
    expect(isSelectionCorrect(single, [])).toBe(false);
  });

  it("gives no partial credit for Select 2", () => {
    expect(isSelectionCorrect(multi, [2, 0])).toBe(true);
    expect(isSelectionCorrect(multi, [0, 1])).toBe(false);
    expect(isSelectionCorrect(multi, [0])).toBe(false);
  });

  it("replaces the choice for single choice", () => {
    expect(toggleSelection(single, [0], 3)).toEqual([3]);
  });

  it("adds, removes and caps options for Select 2", () => {
    expect(toggleSelection(multi, [], 0)).toEqual([0]);
    expect(toggleSelection(multi, [0], 2)).toEqual([0, 2]);
    expect(toggleSelection(multi, [0, 2], 1)).toEqual([0, 2]);
    expect(toggleSelection(multi, [0, 2], 0)).toEqual([2]);
  });
});

describe("readSavedSelection", () => {
  it("accepts a list, an old single index and nothing", () => {
    expect(readSavedSelection([1, 2], 4)).toEqual([1, 2]);
    expect(readSavedSelection(3, 4)).toEqual([3]);
    expect(readSavedSelection(null, 4)).toBeNull();
    expect(readSavedSelection([], 4)).toBeNull();
  });

  it("reports damaged data as undefined", () => {
    expect(readSavedSelection([4], 4)).toBeUndefined();
    expect(readSavedSelection([1, 1], 4)).toBeUndefined();
    expect(readSavedSelection(["a"], 4)).toBeUndefined();
    expect(readSavedSelection("x", 4)).toBeUndefined();
  });
});

describe("answering", () => {
  it("rates a wrong answer 'again' automatically", () => {
    const round = plainRound([question("a", [0])]);
    submitAnswer(round, 0, [1]);
    expect(round.answers[0]).toEqual({ selected: [1], isCorrect: false, rating: "again" });
    expect(needsRating(round, 0)).toBe(false);
  });

  it("waits for a rating after a right answer", () => {
    const round = plainRound([question("a", [0])]);
    submitAnswer(round, 0, [0]);
    expect(needsRating(round, 0)).toBe(true);
    rateAnswer(round, 0, "sure");
    expect(needsRating(round, 0)).toBe(false);
    expect(countCompleted(round)).toBe(1);
  });

  it("lists right, wrong and open questions in order", () => {
    const round = plainRound([question("a", [0]), question("b", [0]), question("c", [0])]);
    expect(answerStates(round)).toEqual(["todo", "todo", "todo"]);
    submitAnswer(round, 0, [0]);
    submitAnswer(round, 1, [1]);
    expect(answerStates(round)).toEqual(["right", "wrong", "todo"]);
  });

  it("returns no states for a round without questions", () => {
    expect(answerStates(plainRound([]))).toEqual([]);
  });

  it("points to the first question that is not finished", () => {
    const round = plainRound([question("a", [0]), question("b", [0]), question("c", [0])]);
    expect(firstOpenIndex(round)).toBe(0);
    submitAnswer(round, 0, [1]);
    submitAnswer(round, 1, [0]);
    expect(firstOpenIndex(round)).toBe(1);
    rateAnswer(round, 1, "unsure");
    expect(firstOpenIndex(round)).toBe(2);
  });

  it("points to the last question when everything is finished", () => {
    const round = plainRound([question("a", [0])]);
    submitAnswer(round, 0, [1]);
    expect(firstOpenIndex(round)).toBe(0);
  });
});

describe("repeating wrong questions", () => {
  it("adds a repeat at the end and counts the repeat number up", () => {
    const round = plainRound([question("a", [0])], true);
    expect(shouldRepeat(round, 0)).toBe(true);
    addRepeat(round, 0);
    addRepeat(round, 1);
    expect(round.questions.map((item) => item.repeatNumber)).toEqual([0, 1, 2]);
    expect(roundLength(round)).toBe(1);
  });

  it("stops after the maximum number of repeats", () => {
    const round = plainRound([question("a", [0])], true);
    addRepeat(round, 0);
    addRepeat(round, 1);
    addRepeat(round, 2);
    expect(shouldRepeat(round, 3)).toBe(false);
  });

  it("does not repeat when the switch is off", () => {
    expect(shouldRepeat(plainRound([question("a", [0])], false), 0)).toBe(false);
  });
});

describe("serializeRound and restoreRound", () => {
  const questions = [question("a", [0]), question("b", [1, 2])];

  function pausedRound(): Round {
    const round = plainRound(questions, true);
    submitAnswer(round, 0, [0]);
    rateAnswer(round, 0, "unsure");
    submitAnswer(round, 1, [0, 1]);
    round.currentIndex = 1;
    return round;
  }

  it("restores the order, answers and ratings of a paused round", () => {
    const restored = restoreRound(
      catalogOf(...questions),
      JSON.parse(JSON.stringify(serializeRound(pausedRound()))),
    );
    expect(restored).not.toBeNull();
    expect(restored?.currentIndex).toBe(1);
    expect(restored?.answers[0]).toEqual({ selected: [0], isCorrect: true, rating: "unsure" });
    expect(restored?.answers[1]).toEqual({ selected: [0, 1], isCorrect: false, rating: "again" });
    expect(restored?.repeatWrong).toBe(true);
  });

  it("maps the old rating names to the new ones", () => {
    const saved = serializeRound(pausedRound());
    const first = saved.questions[0];
    if (first) first.rating = "easy" as never;
    expect(restoreRound(catalogOf(...questions), saved)?.answers[0]?.rating).toBe("sure");
    if (first) first.rating = "hard" as never;
    expect(restoreRound(catalogOf(...questions), saved)?.answers[0]?.rating).toBe("unsure");
  });

  it("accepts an old save with one index and isRepeat", () => {
    const saved = JSON.parse(JSON.stringify(serializeRound(pausedRound())));
    saved.questions[0].answer = 0;
    saved.questions[1] = {
      ...saved.questions[1],
      repeat: undefined,
      isRepeat: true,
      answer: null,
      rating: null,
    };
    const restored = restoreRound(catalogOf(...questions), saved);
    expect(restored?.answers[0]?.selected).toEqual([0]);
    expect(restored?.questions[1]?.repeatNumber).toBe(1);
  });

  it("returns null when a question no longer exists in the catalog", () => {
    expect(restoreRound(catalogOf(question("a", [0])), serializeRound(pausedRound()))).toBeNull();
  });

  it("returns null for a broken option order", () => {
    const saved = serializeRound(pausedRound());
    const first = saved.questions[0];
    if (first) first.optionOrder = [0, 0, 1, 2];
    expect(restoreRound(catalogOf(...questions), saved)).toBeNull();
  });

  it("returns null for an unknown rating or a wrong number of selections", () => {
    const badRating = serializeRound(pausedRound());
    const first = badRating.questions[0];
    if (first) first.rating = "great" as never;
    expect(restoreRound(catalogOf(...questions), badRating)).toBeNull();

    const badSelection = serializeRound(pausedRound());
    const second = badSelection.questions[1];
    if (second) second.answer = [1];
    expect(restoreRound(catalogOf(...questions), badSelection)).toBeNull();
  });

  it("returns null for empty or non-object data and clamps a wrong index", () => {
    expect(restoreRound(catalogOf(...questions), null)).toBeNull();
    expect(restoreRound(catalogOf(...questions), { questions: [] })).toBeNull();
    const saved = serializeRound(pausedRound());
    saved.currentIndex = 99;
    expect(restoreRound(catalogOf(...questions), saved)?.currentIndex).toBe(1);
  });
});

describe("percent", () => {
  it("rounds and handles zero", () => {
    expect(percent(2, 3)).toBe(67);
    expect(percent(0, 0)).toBe(0);
  });
});

describe("calculateResults", () => {
  it("counts a guessed answer as not correct and a wrong one as a review item", () => {
    const round = plainRound([
      question("a", [0]),
      question("b", [0]),
      question("c", [0]),
      question("d", [0]),
    ]);
    submitAnswer(round, 0, [0]);
    rateAnswer(round, 0, "sure");
    submitAnswer(round, 1, [0]);
    rateAnswer(round, 1, "guessed");
    submitAnswer(round, 2, [1]);
    submitAnswer(round, 3, [0]);
    rateAnswer(round, 3, "unsure");

    const results = calculateResults(round);
    expect(results).toMatchObject({ total: 4, correct: 2, guessed: 1, wrong: 1, percent: 50 });
    expect(results.perDomain.D1).toEqual({ correct: 2, wrong: 2 });
    expect(results.wrongQuestions.map((item) => item.question.id)).toEqual(["c"]);
    expect(results.ratingCounts).toEqual({ again: 1, guessed: 1, unsure: 1, sure: 1 });
  });

  it("ignores repeats", () => {
    const round = plainRound([question("a", [0])], true);
    submitAnswer(round, 0, [1]);
    addRepeat(round, 0);
    submitAnswer(round, 1, [0]);
    rateAnswer(round, 1, "sure");
    expect(calculateResults(round)).toMatchObject({ total: 1, correct: 0, wrong: 1 });
  });

  it("returns zeros for a round without answers", () => {
    expect(calculateResults(plainRound([question("a", [0])]))).toMatchObject({
      total: 0,
      percent: 0,
    });
  });
});
