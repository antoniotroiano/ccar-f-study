/* The steps of a learning round, from choosing the questions to the saved result.
   The screens call these and then ask React to draw again. Nothing here touches the DOM. */
import { CONFIG, NEW_QUESTION_SHARES } from "./config";
import type { Rating } from "./config";
import {
  applyCompletion,
  boxDistribution,
  countMistakes,
  countStarred,
  recordFinishedRound,
  saveDiagnosticResult,
  selectDiagnosticQuestions,
  selectMistakeQuestions,
  selectRoundQuestions,
  selectStarredQuestions,
  selectWeakQuestions,
} from "./learning";
import {
  addRepeat,
  calculateResults,
  createRound,
  isAnswered,
  needsRating,
  rateAnswer,
  requiredSelections,
  restoreRound,
  serializeRound,
  shouldRepeat,
  submitAnswer,
} from "./quiz";
import type { TaskStatements } from "./focus";
import {
  clearRun,
  dataId,
  loadProgress,
  loadRun,
  repeatWrongEnabled,
  saveProgress,
  saveRun,
  setBookmark,
} from "./storage";
import type { Catalog, Question, Round, RoundMode, RoundResults, Settings } from "./types";

export interface FlowContext {
  catalogs: Catalog[];
  taskStatements: TaskStatements;
  settings: Settings;
}

export type StartResult = { round: Round } | { message: string };

const EMPTY_SELECTION_MESSAGES: Record<RoundMode, string> = {
  mixed: "No questions available for this selection.",
  mistakes: "No mistakes left to practise. Well done!",
  starred: "No starred questions yet. Tap the star on a question to add one.",
  weak: "No domain is below target right now. Well done!",
  diagnostic: "No questions available for this selection.",
};

function pickQuestions(
  catalog: Catalog,
  domainFilter: string,
  length: number,
  mode: RoundMode,
  context: FlowContext,
): Question[] {
  const progress = loadProgress();
  const newShare = NEW_QUESTION_SHARES[context.settings.newQuestionShare];
  switch (mode) {
    case "mistakes":
      return selectMistakeQuestions(
        catalog,
        domainFilter,
        length,
        progress,
        context.taskStatements,
      );
    case "starred":
      return selectStarredQuestions(
        catalog,
        domainFilter,
        length,
        progress,
        context.taskStatements,
      );
    case "weak":
      return selectWeakQuestions(
        catalog,
        length,
        progress,
        { allCatalogs: context.catalogs, taskStatements: context.taskStatements },
        newShare,
      );
    case "diagnostic":
      return selectDiagnosticQuestions(catalog, progress);
    case "mixed":
      return selectRoundQuestions(
        catalog,
        domainFilter,
        length,
        progress,
        context.taskStatements,
        newShare,
      );
  }
}

// Chooses the questions, creates the round and saves it as paused work right away.
export function startNewRound(
  catalog: Catalog,
  domainFilter: string,
  length: number,
  mode: RoundMode,
  context: FlowContext,
): StartResult {
  const selected = pickQuestions(catalog, domainFilter, length, mode, context);
  if (selected.length === 0) return { message: EMPTY_SELECTION_MESSAGES[mode] };
  const repeatWrong = repeatWrongEnabled(context.settings, catalog);
  const round = createRound(catalog, selected, domainFilter, length, repeatWrong, mode);
  saveRound(round);
  return { round };
}

export function saveRound(round: Round): boolean {
  return saveRun(round.catalog.id, serializeRound(round));
}

// Moves to another question and saves the position, so a pause continues there.
export function openQuestion(round: Round, index: number): void {
  round.currentIndex = index;
  saveRound(round);
}

// The paused round of a catalog, or null when there is none or it no longer fits the catalog.
// This only reads: unusable data is removed when the learner tries to resume it.
export function pausedRoundOf(catalog: Catalog): Round | null {
  const saved = loadRun(catalog.id);
  return saved ? restoreRound(catalog, saved) : null;
}

// The paused round of a catalog when it is a diagnostic, so the Diagnostic page can offer to resume it
export function pausedDiagnosticOf(catalog: Catalog): Round | null {
  const round = pausedRoundOf(catalog);
  return round?.mode === "diagnostic" ? round : null;
}

export function mistakeCountFor(
  catalog: Catalog,
  domainFilter: string,
  taskStatements: TaskStatements,
): number {
  return countMistakes(catalog, domainFilter, loadProgress(), taskStatements);
}

export function starredCountFor(
  catalog: Catalog,
  domainFilter: string,
  taskStatements: TaskStatements,
): number {
  return countStarred(catalog, domainFilter, loadProgress(), taskStatements);
}

// Stars or un-stars one question. Returns false when the browser refused to store it.
export function toggleBookmark(
  catalog: Catalog,
  questionId: string,
  isOn: boolean,
  now: number = Date.now(),
): boolean {
  const progress = loadProgress();
  setBookmark(progress, dataId(catalog), questionId, isOn, now);
  return saveProgress(progress);
}

/* Answering. A wrong answer is rated automatically and recorded now; with the repeat switch on, the question
   comes back at the end. Returns false when the answer could not be stored. */
export function answerQuestion(round: Round, index: number, selected: number[]): boolean | null {
  const question = round.questions[index];
  if (!question || isAnswered(round, index)) return null;
  if (selected.length !== requiredSelections(question)) return null;
  submitAnswer(round, index, selected);

  let isStored = true;
  if (!round.answers[index]?.isCorrect) {
    isStored = applyCompletion(round, index);
    if (shouldRepeat(round, index)) addRepeat(round, index);
  }
  return saveRound(round) && isStored;
}

// A right answer waits for its rating; the rating completes the question. Returns null when no rating is due.
export function rateQuestion(round: Round, index: number, rating: Rating): boolean | null {
  if (!needsRating(round, index)) return null;
  rateAnswer(round, index, rating);
  return applyCompletion(round, index) && saveRound(round);
}

export interface FinishOutcome {
  results: RoundResults;
  isStored: boolean;
  boxes: Record<number, number>;
}

export function finishRound(round: Round): FinishOutcome {
  const results = calculateResults(round);
  let isStored = recordFinishedRound(round, results);
  if (round.mode === "diagnostic") {
    isStored = saveDiagnosticResult(round.catalog.id, results) && isStored;
  }
  clearRun(round.catalog.id);
  return { results, isStored, boxes: boxDistribution(dataId(round.catalog), results.questionIds) };
}

export const SAVE_ERROR_MESSAGE =
  "Could not save. This answer is not stored. Export a backup and free up space (remove an imported catalog).";

export const ROUND_LENGTH_OF_DIAGNOSTIC = CONFIG.DIAGNOSTIC_QUESTIONS;
