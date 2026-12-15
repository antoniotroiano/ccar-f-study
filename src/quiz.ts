import { CONFIG, LEGACY_RATINGS, RATINGS } from "./config";
import type { Rating } from "./config";
import { isPlainObject } from "./lib/validation";
import type {
  Answer,
  Catalog,
  Question,
  Round,
  RoundMode,
  RoundQuestion,
  RoundResults,
  SavedRound,
} from "./types";

const ROUND_MODES: readonly RoundMode[] = ["mixed", "mistakes", "starred", "weak", "diagnostic"];

/* Shuffling. The random source can be replaced so tests are repeatable. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

/* Building a round.
   Each option keeps its explanation, correctness and original index, so mixing
   never breaks the mapping and a paused round can restore the exact order. */
// repeatNumber: 0 for a normal question, 1 to MAX_REPEATS for the repeats of a wrong question
export function buildQuestion(
  question: Question,
  optionOrder: number[],
  repeatNumber: number,
): RoundQuestion {
  return {
    id: question.id,
    domain: question.domain,
    question: question.question,
    source: question.source,
    explanation: typeof question.explanation === "string" ? question.explanation : null,
    docs: Array.isArray(question.docs) ? question.docs : [],
    scenario: typeof question.scenario === "string" ? question.scenario : null,
    options: optionOrder.map((originalIndex) => ({
      originalIndex,
      text: question.options[originalIndex] ?? "",
      explanation: question.optionExplanations[originalIndex] ?? "",
      isCorrect: question.correct.includes(originalIndex),
    })),
    isRepeat: repeatNumber > 0,
    repeatNumber: repeatNumber > 0 ? repeatNumber : 0,
  };
}

export function shuffledOrder(question: Question): number[] {
  return shuffle(question.options.map((_, index) => index));
}

// sourceQuestions: the catalog questions chosen for this round (see selectRoundQuestions)
// mode: "mixed" (the normal choice of questions), "mistakes" (only questions from box 1), "starred" (only bookmarked questions), "weak" (only weak domains)
// or "diagnostic" (a few questions per domain by exam weight, followed by a recommendation)
export function createRound(
  catalog: Catalog,
  sourceQuestions: Question[],
  domainFilter: string,
  requestedLength: number,
  repeatWrong: boolean,
  mode: RoundMode,
): Round {
  return {
    catalog,
    questions: shuffle(sourceQuestions).map((question) =>
      buildQuestion(question, shuffledOrder(question), 0),
    ),
    answers: [],
    currentIndex: 0,
    domainFilter,
    requestedLength,
    repeatWrong: Boolean(repeatWrong),
    mode: ROUND_MODES.includes(mode) ? mode : "mixed",
  };
}

/* Selections. A question with more than one correct option is a multiple-response
   question ("Select N"). Scoring is all-or-nothing: the chosen set must equal the correct set
   (the Exam Guide does not say how these items are weighted, so no partial credit is given). */
export function requiredSelections(question: RoundQuestion): number {
  return question.options.filter((option) => option.isCorrect).length;
}

export function isMultipleResponse(question: RoundQuestion): boolean {
  return requiredSelections(question) > 1;
}

export function isSelectionCorrect(question: RoundQuestion, selected: number[]): boolean {
  return (
    selected.length === requiredSelections(question) &&
    selected.every((index) => question.options[index]?.isCorrect === true)
  );
}

// Adds or removes an option. A single-choice question replaces the selection,
// a multiple-response question ignores a new option once N are selected.
export function toggleSelection(
  question: RoundQuestion,
  selected: number[],
  optionIndex: number,
): number[] {
  const required = requiredSelections(question);
  if (required <= 1) return [optionIndex];
  if (selected.includes(optionIndex)) return selected.filter((index) => index !== optionIndex);
  return selected.length < required ? [...selected, optionIndex] : selected;
}

// Saved selection: a list of option indexes (older saves stored one index).
// Returns null for "nothing chosen" and undefined when the data is damaged.
export function readSavedSelection(
  value: unknown,
  optionCount: number,
): number[] | null | undefined {
  if (value === null || value === undefined) return null;
  const list = Number.isInteger(value) ? [value] : value;
  if (!Array.isArray(list)) return undefined;
  const isValid = list.every(
    (index, position) =>
      Number.isInteger(index) &&
      index >= 0 &&
      index < optionCount &&
      list.indexOf(index) === position,
  );
  if (!isValid) return undefined;
  return list.length === 0 ? null : (list.slice() as number[]);
}

/* Answering, rating and navigation.
   A wrong answer is rated "again" automatically. A correct answer waits for the rating. */
export function submitAnswer(round: Round, questionIndex: number, selected: number[]): void {
  const question = round.questions[questionIndex];
  if (!question) return;
  const isCorrect = isSelectionCorrect(question, selected);
  round.answers[questionIndex] = {
    selected: selected.slice(),
    isCorrect,
    rating: isCorrect ? null : "again",
  };
}

export function rateAnswer(round: Round, questionIndex: number, rating: Rating): void {
  const answer = round.answers[questionIndex];
  if (answer) answer.rating = rating;
}

export function isAnswered(round: Round, questionIndex: number): boolean {
  return round.answers[questionIndex] !== undefined;
}

export function isCompleted(round: Round, questionIndex: number): boolean {
  return Boolean(round.answers[questionIndex]?.rating);
}

export function needsRating(round: Round, questionIndex: number): boolean {
  return isAnswered(round, questionIndex) && !isCompleted(round, questionIndex);
}

// The first question that is not finished yet: the furthest one the learner can open
export function firstOpenIndex(round: Round): number {
  const index = round.questions.findIndex((_, position) => !isCompleted(round, position));
  return index === -1 ? round.questions.length - 1 : index;
}

export function countCompleted(round: Round): number {
  return round.questions.filter((_, index) => isCompleted(round, index)).length;
}

export type AnswerState = "todo" | "right" | "wrong";

// One state per question for the progress marks of a round
export function answerStates(round: Round): AnswerState[] {
  return round.questions.map((_, index) => {
    const answer = round.answers[index];
    if (!answer) return "todo";
    return answer.isCorrect ? "right" : "wrong";
  });
}

export function roundLength(round: Round): number {
  return round.questions.filter((question) => !question.isRepeat).length;
}

// With the repeat switch on, a wrongly answered question comes back at the end of the round, up to MAX_REPEATS times.
export function shouldRepeat(round: Round, questionIndex: number): boolean {
  const question = round.questions[questionIndex];
  return round.repeatWrong && question !== undefined && question.repeatNumber < CONFIG.MAX_REPEATS;
}

export function addRepeat(round: Round, questionIndex: number): void {
  const current = round.questions[questionIndex];
  const source = round.catalog.questions.find((question) => question.id === current?.id);
  if (!current || !source) return;
  round.questions.push(buildQuestion(source, shuffledOrder(source), current.repeatNumber + 1));
}

/* Saving and restoring (plain data, safe for JSON) */
export function serializeRound(round: Round): SavedRound {
  return {
    catalogId: round.catalog.id,
    currentIndex: round.currentIndex,
    domainFilter: round.domainFilter,
    requestedLength: round.requestedLength,
    repeatWrong: round.repeatWrong,
    mode: round.mode,
    questions: round.questions.map((question, index) => {
      const answer = round.answers[index];
      return {
        id: question.id,
        repeat: question.repeatNumber,
        optionOrder: question.options.map((option) => option.originalIndex),
        answer: answer ? answer.selected : null,
        rating: answer ? answer.rating : null,
      };
    }),
  };
}

function isRating(value: unknown): value is Rating {
  return RATINGS.includes(value as Rating);
}

function isPermutation(order: number[]): boolean {
  return order
    .slice()
    .sort((a, b) => a - b)
    .every((value, position) => value === position);
}

// Returns null when the saved data does not match the catalog (for example after the catalog changed).
export function restoreRound(catalog: Catalog, saved: unknown): Round | null {
  if (!isPlainObject(saved) || !Array.isArray(saved.questions) || saved.questions.length === 0) {
    return null;
  }
  const savedMode = saved.mode as RoundMode;
  const round: Round = {
    catalog,
    questions: [],
    answers: [],
    currentIndex: 0,
    domainFilter: typeof saved.domainFilter === "string" ? saved.domainFilter : "all",
    requestedLength: Number(saved.requestedLength) || saved.questions.length,
    repeatWrong: saved.repeatWrong === true,
    mode: ROUND_MODES.includes(savedMode) ? savedMode : "mixed",
  };

  for (const [index, entry] of (saved.questions as unknown[]).entries()) {
    if (!isPlainObject(entry)) return null;
    const source = catalog.questions.find((question) => question.id === entry.id);
    const order = entry.optionOrder;
    if (
      !source ||
      !Array.isArray(order) ||
      order.length !== source.options.length ||
      !order.every((value) => Number.isInteger(value)) ||
      !isPermutation(order as number[])
    ) {
      return null;
    }

    // older saves stored isRepeat: true instead of a repeat number
    const repeatNumber = Number.isInteger(entry.repeat)
      ? (entry.repeat as number)
      : entry.isRepeat
        ? 1
        : 0;
    const question = buildQuestion(source, order as number[], repeatNumber);
    round.questions.push(question);
    const selected = readSavedSelection(entry.answer, source.options.length);
    if (selected === undefined) return null;
    if (selected === null) continue;
    if (selected.length !== requiredSelections(question)) return null;

    submitAnswer(round, index, selected);
    const rawRating = entry.rating;
    const rating =
      typeof rawRating === "string" && rawRating in LEGACY_RATINGS
        ? LEGACY_RATINGS[rawRating]
        : rawRating;
    if (rating !== null && !isRating(rating)) return null;
    (round.answers[index] as Answer).rating = rating;
  }

  const index = Number.isInteger(saved.currentIndex) ? (saved.currentIndex as number) : 0;
  round.currentIndex = Math.min(Math.max(index, 0), round.questions.length - 1);
  return round;
}

/* Results (repeats are practice only and never count) */
export function percent(correct: number, total: number): number {
  return total === 0 ? 0 : Math.round((correct / total) * 100);
}

export function calculateResults(round: Round): RoundResults {
  const perDomain: RoundResults["perDomain"] = {};
  const wrongQuestions: RoundResults["wrongQuestions"] = [];
  const ratingCounts: Record<Rating, number> = { again: 0, guessed: 0, unsure: 0, sure: 0 };
  const questionIds: string[] = [];
  let correctCount = 0;
  let guessedCount = 0;

  round.questions.forEach((question, index) => {
    const answer = round.answers[index];
    if (question.isRepeat || !answer) return;
    questionIds.push(question.id);
    if (answer.rating) ratingCounts[answer.rating]++;
    const domainCounts = (perDomain[question.domain] ??= { correct: 0, wrong: 0 });

    if (answer.isCorrect && answer.rating !== "guessed") {
      correctCount++;
      domainCounts.correct++;
    } else if (answer.isCorrect) {
      // guessed: right by luck, so it is not correct, but it is not a review item either
      guessedCount++;
      domainCounts.wrong++;
    } else {
      domainCounts.wrong++;
      wrongQuestions.push({ question, selected: answer.selected });
    }
  });

  const total = questionIds.length;
  return {
    total,
    correct: correctCount,
    wrong: total - correctCount - guessedCount,
    guessed: guessedCount,
    percent: percent(correctCount, total),
    perDomain,
    wrongQuestions,
    ratingCounts,
    questionIds,
  };
}
