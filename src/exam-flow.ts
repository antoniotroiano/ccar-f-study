/* The steps of an exam, from the start to the saved result. Like round-flow.ts, the screens call these
   and then ask React to draw again. The exam is saved after every change, so a reload keeps it alive.
   Answers are recorded in the statistics only when the exam is submitted. */
import type { ExamMode } from "./config";
import {
  applyExamTracking,
  createExam,
  examRemainingMs,
  isExamAnswered,
  isTimedExam,
  noteExamLeave,
  pauseExam,
  recordExamResult,
  restoreExam,
  resumePausedExam,
  scoreExam,
  selectExamOption,
  serializeExam,
} from "./exam";
import {
  KEY_EXAM_RESULTS,
  KEY_HISTORY,
  KEY_PROGRESS,
  clearExam,
  loadExam,
  restoreKeys,
  saveExam,
  snapshotKeys,
} from "./storage";
import type { Catalog, Exam, ExamScore } from "./types";

export const EXAM_SAVE_ERROR_MESSAGE =
  "Could not save the exam result. The exam is kept: free up space (export a backup, remove an imported catalog) and submit it again.";

export function saveExamState(exam: Exam): boolean {
  return saveExam(exam.catalog.id, serializeExam(exam));
}

// Creates an exam and saves it right away. A running exam of the same catalog is replaced.
export function startNewExam(
  catalog: Catalog,
  byScenario: boolean,
  mode: ExamMode,
  now: number,
): Exam {
  const exam = createExam(catalog, now, byScenario, mode);
  saveExamState(exam);
  return exam;
}

// The running or paused exam of a catalog, or null when there is none or it no longer fits the catalog.
// This only reads: unusable data is removed when the learner tries to resume it.
export function pausedExamOf(catalog: Catalog): Exam | null {
  const saved = loadExam(catalog.id);
  return saved ? restoreExam(catalog, saved) : null;
}

export type ResumeResult = { exam: Exam } | { message: string };

// Takes the paused time out of the clock and continues. Unusable data is removed.
export function resumeExam(catalog: Catalog, now: number): ResumeResult {
  const exam = pausedExamOf(catalog);
  if (!exam) {
    clearExam(catalog.id);
    return { message: "The running exam no longer matches the catalog and was discarded." };
  }
  resumePausedExam(exam, now);
  saveExamState(exam);
  return { exam };
}

// Its answers were not recorded yet (that happens on submit), so the statistics stay as they are.
export function discardExam(catalog: Catalog): void {
  clearExam(catalog.id);
}

export function isTimeUp(exam: Exam, now: number = Date.now()): boolean {
  return examRemainingMs(exam, now) <= 0;
}

// The question counts as visited from the moment it is shown (for the pace summary)
export function enterQuestion(exam: Exam, now: number = Date.now()): void {
  if (exam.visitStart === null) exam.visitStart = now;
}

export function chooseOption(exam: Exam, optionIndex: number): boolean {
  selectExamOption(exam, optionIndex);
  return saveExamState(exam);
}

export function toggleMark(exam: Exam): boolean {
  exam.marked[exam.currentIndex] = !exam.marked[exam.currentIndex];
  return saveExamState(exam);
}

// Review mode: the answer is checked and locked, the explanation shows
export function checkAnswer(exam: Exam): boolean | null {
  if (!isExamAnswered(exam, exam.currentIndex)) return null;
  exam.checked[exam.currentIndex] = true;
  return saveExamState(exam);
}

// No skipping: only answered questions and the next open one can be opened.
export function canOpenQuestion(exam: Exam, index: number, firstOpen: number): boolean {
  return index >= 0 && index < exam.questions.length && index <= firstOpen;
}

export function moveToQuestion(exam: Exam, index: number, now: number = Date.now()): boolean {
  noteExamLeave(exam, now);
  exam.currentIndex = index;
  return saveExamState(exam);
}

export function showOverview(exam: Exam, now: number = Date.now()): void {
  noteExamLeave(exam, now);
}

export function pauseAndSave(
  exam: Exam,
  now: number = Date.now(),
): { isSaved: boolean; message: string } {
  const isTimed = isTimedExam(exam);
  pauseExam(exam, now);
  const isSaved = saveExamState(exam);
  const message = !isSaved
    ? "Could not save: this browser blocks local storage."
    : isTimed
      ? "Exam paused. The timer is stopped until you resume."
      : "Exam saved. Resume it from the start page.";
  return { isSaved, message };
}

export type SubmitResult = { score: ExamScore } | { message: string };

/* Scores the exam and records it. All or nothing: when storing fails, the saved data is put back
   and the exam stays saved, so it can be submitted again. */
export function submitExam(exam: Exam, timedOut: boolean, now: number): SubmitResult {
  noteExamLeave(exam, now);
  const score = scoreExam(exam, timedOut, now);
  const snapshot = snapshotKeys([KEY_PROGRESS, KEY_HISTORY, KEY_EXAM_RESULTS]);
  if (!(applyExamTracking(exam, now) && recordExamResult(exam, score, now))) {
    restoreKeys(snapshot);
    saveExamState(exam);
    return { message: EXAM_SAVE_ERROR_MESSAGE };
  }
  clearExam(exam.catalog.id);
  return { score };
}
