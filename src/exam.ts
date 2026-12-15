import { DOMAINS, EXAM, EXAM_MODES } from "./config";
import type { Domain, ExamMode } from "./config";
import { isPlainObject } from "./lib/validation";
import {
  buildQuestion,
  isSelectionCorrect,
  percent,
  readSavedSelection,
  requiredSelections,
  shuffle,
  shuffledOrder,
  toggleSelection,
} from "./quiz";
import {
  countAnswer,
  dataId,
  loadExamResults,
  loadHistory,
  loadProgress,
  progressEntry,
  progressKey,
  saveExamResults,
  saveHistory,
  saveProgress,
} from "./storage";
import type { Catalog, Exam, ExamPace, ExamScore, Question, SavedExam } from "./types";

const MS_PER_MINUTE = 60_000;
export const EXAM_SCENARIO_COUNT = 4;

/* Question distribution: largest-remainder rounding so the quotas always add up to the total */
export function examQuotas(total: number = EXAM.QUESTIONS): Record<Domain, number> {
  const weightSum = DOMAINS.reduce((sum, domain) => sum + EXAM.DOMAIN_WEIGHTS[domain], 0);
  const quotas = {} as Record<Domain, number>;
  const remainders: { domain: Domain; fraction: number }[] = [];
  let assigned = 0;

  for (const domain of DOMAINS) {
    const exact = (EXAM.DOMAIN_WEIGHTS[domain] / weightSum) * total;
    quotas[domain] = Math.floor(exact);
    assigned += quotas[domain];
    remainders.push({ domain, fraction: exact - quotas[domain] });
  }

  remainders.sort((a, b) => b.fraction - a.fraction);
  for (let i = 0; assigned < total; i++, assigned++) {
    const next = remainders[i % remainders.length];
    if (next) quotas[next.domain]++;
  }
  return quotas;
}

function inDomain(questions: Question[], domain: Domain): Question[] {
  return questions.filter((question) => question.domain === domain);
}

// The exam can only start when every domain has at least its quota of questions.
export function examAvailability(catalog: Catalog) {
  const quotas = examQuotas();
  const shortages = DOMAINS.filter(
    (domain) => inDomain(catalog.questions, domain).length < quotas[domain],
  ).map(
    (domain) =>
      `${domain} needs ${quotas[domain]}, has ${inDomain(catalog.questions, domain).length}`,
  );
  return { isAvailable: shortages.length === 0, shortages, total: catalog.questions.length };
}

// Questions of the same scenario follow each other (order of scenarios stays random).
function groupByScenario(questions: Question[]): Question[] {
  const order: string[] = [];
  for (const question of questions) {
    const key = question.scenario ?? "";
    if (!order.includes(key)) order.push(key);
  }
  return questions
    .slice()
    .sort((a, b) => order.indexOf(a.scenario ?? "") - order.indexOf(b.scenario ?? ""));
}

function pickByQuota(pool: Question[]): Question[] {
  const quotas = examQuotas();
  return DOMAINS.flatMap((domain) => shuffle(inDomain(pool, domain)).slice(0, quotas[domain]));
}

export function selectExamQuestions(catalog: Catalog): Question[] {
  return groupByScenario(shuffle(pickByQuota(catalog.questions)));
}

/* Exam like the real one: 4 of the scenarios, picked at random, and all questions come from them.
   The domain quotas are the target. When the chosen scenarios hold too few questions of a domain,
   the gap is filled with other questions of the same scenarios, so the exam still has EXAM.QUESTIONS. */
export function examScenarioIds(catalog: Catalog): string[] {
  const ids: string[] = [];
  for (const question of catalog.questions) {
    if (question.scenario && !ids.includes(question.scenario)) ids.push(question.scenario);
  }
  return ids;
}

// Available when every possible choice of 4 scenarios holds enough questions
export function scenarioExamAvailability(catalog: Catalog) {
  const counts = examScenarioIds(catalog)
    .map((id) => catalog.questions.filter((question) => question.scenario === id).length)
    .sort((a, b) => a - b);
  const smallest = counts.slice(0, EXAM_SCENARIO_COUNT).reduce((sum, count) => sum + count, 0);
  return { isAvailable: counts.length >= EXAM_SCENARIO_COUNT && smallest >= EXAM.QUESTIONS };
}

export function selectScenarioExamQuestions(catalog: Catalog): Question[] {
  const chosenIds = shuffle(examScenarioIds(catalog)).slice(0, EXAM_SCENARIO_COUNT);
  const pool = catalog.questions.filter(
    (question) => question.scenario !== undefined && chosenIds.includes(question.scenario),
  );
  let chosen = pickByQuota(pool);
  if (chosen.length < EXAM.QUESTIONS) {
    const rest = shuffle(pool.filter((question) => !chosen.includes(question)));
    chosen = chosen.concat(rest.slice(0, EXAM.QUESTIONS - chosen.length));
  }
  return groupByScenario(shuffle(chosen));
}

/* Exam state. answers[i] is the list of chosen option indexes or null.
   A multiple-response question counts as answered only once all N options are selected. */
export function createExam(
  catalog: Catalog,
  now: number,
  byScenario: boolean,
  mode: ExamMode,
): Exam {
  const examMode = EXAM_MODES.includes(mode) ? mode : "timed";
  const selected = byScenario ? selectScenarioExamQuestions(catalog) : selectExamQuestions(catalog);
  const questions = selected.map((question) => buildQuestion(question, shuffledOrder(question), 0));
  return {
    catalog,
    questions,
    answers: questions.map(() => null),
    marked: questions.map(() => false),
    currentIndex: 0,
    startedAt: now,
    mode: examMode,
    endTime: examMode === "timed" ? now + EXAM.MINUTES * MS_PER_MINUTE : null,
    pausedAt: null,
    wasPaused: false,
    checked: questions.map(() => false),
    spent: questions.map(() => 0),
    visitStart: null,
  };
}

export function isTimedExam(exam: Exam): boolean {
  return exam.endTime !== null;
}

// Infinity for an exam without time limit, so "remaining <= 0" is never true for it
export function examRemainingMs(exam: Exam, now: number): number {
  if (exam.endTime === null) return Infinity;
  return exam.endTime - (exam.pausedAt === null ? now : exam.pausedAt);
}

// Adds the time since the question was shown to its total. Call before leaving the question (next, overview, pause, submit).
export function noteExamLeave(exam: Exam, now: number): void {
  if (exam.visitStart !== null && exam.pausedAt === null) {
    exam.spent[exam.currentIndex] =
      (exam.spent[exam.currentIndex] ?? 0) + Math.max(0, now - exam.visitStart);
  }
  exam.visitStart = null;
}

// Pausing is a convenience of this app: the real exam cannot be paused.
export function pauseExam(exam: Exam, now: number): void {
  noteExamLeave(exam, now);
  if (exam.pausedAt === null) exam.pausedAt = now;
  if (isTimedExam(exam)) exam.wasPaused = true;
}

// The paused time is shifted out of the start and end time, so the time left stays the same.
export function resumePausedExam(exam: Exam, now: number): void {
  if (exam.pausedAt === null) return;
  const pausedFor = now - exam.pausedAt;
  exam.startedAt += pausedFor;
  if (exam.endTime !== null) exam.endTime += pausedFor;
  exam.pausedAt = null;
}

export function isExamAnswered(exam: Exam, index: number): boolean {
  const answer = exam.answers[index];
  const question = exam.questions[index];
  return Boolean(answer && question && answer.length === requiredSelections(question));
}

export function selectExamOption(exam: Exam, optionIndex: number): void {
  const index = exam.currentIndex;
  const question = exam.questions[index];
  if (!question || exam.checked[index]) return; // review mode: a checked answer is final
  const selected = toggleSelection(question, exam.answers[index] ?? [], optionIndex);
  exam.answers[index] = selected.length > 0 ? selected : null;
}

export function countExamAnswered(exam: Exam): number {
  return exam.questions.filter((_, index) => isExamAnswered(exam, index)).length;
}

export function countExamMarked(exam: Exam): number {
  return exam.marked.filter(Boolean).length;
}

/* Saving and restoring */
export function serializeExam(exam: Exam): SavedExam {
  return {
    catalogId: exam.catalog.id,
    startedAt: exam.startedAt,
    endTime: exam.endTime,
    pausedAt: exam.pausedAt,
    wasPaused: exam.wasPaused,
    mode: exam.mode,
    currentIndex: exam.currentIndex,
    questions: exam.questions.map((question, index) => ({
      id: question.id,
      optionOrder: question.options.map((option) => option.originalIndex),
      answer: exam.answers[index] ?? null,
      marked: exam.marked[index] ?? false,
      checked: exam.checked[index] === true,
      spent: exam.spent[index] ?? 0,
    })),
  };
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

// Returns null when the saved data does not match the catalog or is damaged.
export function restoreExam(catalog: Catalog, saved: unknown): Exam | null {
  if (!isPlainObject(saved) || !Array.isArray(saved.questions) || saved.questions.length === 0) {
    return null;
  }
  const savedMode = saved.mode as ExamMode;
  const mode: ExamMode = EXAM_MODES.includes(savedMode) ? savedMode : "timed";
  if (!isFiniteNumber(saved.startedAt)) return null;
  if (mode === "timed" ? !isFiniteNumber(saved.endTime) : saved.endTime !== null) return null;

  const exam: Exam = {
    catalog,
    questions: [],
    answers: [],
    marked: [],
    checked: [],
    spent: [],
    visitStart: null,
    mode,
    currentIndex: 0,
    startedAt: saved.startedAt,
    endTime: mode === "timed" ? (saved.endTime as number) : null,
    pausedAt: isFiniteNumber(saved.pausedAt) ? saved.pausedAt : null,
    wasPaused: mode === "timed" && (saved.wasPaused === true || isFiniteNumber(saved.pausedAt)),
  };

  for (const entry of saved.questions as unknown[]) {
    if (!isPlainObject(entry)) return null;
    const source = catalog.questions.find((question) => question.id === entry.id);
    const order = entry.optionOrder;
    if (
      !source ||
      !Array.isArray(order) ||
      order.length !== source.options.length ||
      !order.every((value) => Number.isInteger(value)) ||
      !(order as number[])
        .slice()
        .sort((a, b) => a - b)
        .every((value, position) => value === position)
    ) {
      return null;
    }
    const selected = readSavedSelection(entry.answer, source.options.length);
    if (selected === undefined) return null;

    const question = buildQuestion(source, order as number[], 0);
    if (selected !== null && selected.length > requiredSelections(question)) return null;
    exam.questions.push(question);
    exam.answers.push(selected);
    exam.marked.push(entry.marked === true);
    exam.checked.push(mode === "review" && entry.checked === true);
    exam.spent.push(isFiniteNumber(entry.spent) && entry.spent >= 0 ? entry.spent : 0);
  }

  const index = Number.isInteger(saved.currentIndex) ? (saved.currentIndex as number) : 0;
  exam.currentIndex = Math.min(Math.max(index, 0), exam.questions.length - 1);
  return exam;
}

/* Scoring: unanswered (or incompletely answered) questions count as wrong */
// Compares the exact share, not the rounded percent: 43 of 60 is 71.7 % and does not reach 72 %.
export function isExamPassed(correct: number, total: number): boolean {
  return total > 0 && (correct / total) * 100 >= EXAM.PASS_PERCENT;
}

/* Pace: average time per question and the slowest ones. Only questions that were opened count. */
export function examPace(exam: Exam): ExamPace {
  const visited = exam.spent
    .map((ms, index) => ({ number: index + 1, ms, marked: exam.marked[index] === true }))
    .filter((item) => item.ms > 0);
  const total = visited.reduce((sum, item) => sum + item.ms, 0);
  const marked = visited.filter((item) => item.marked);
  return {
    averageMs: visited.length ? total / visited.length : 0,
    slowest: visited
      .slice()
      .sort((a, b) => b.ms - a.ms)
      .slice(0, EXAM.PACE_SLOWEST),
    markedMs: marked.reduce((sum, item) => sum + item.ms, 0),
    markedCount: marked.length,
  };
}

export function scoreExam(exam: Exam, timedOut: boolean, now: number): ExamScore {
  const perDomain: ExamScore["perDomain"] = {};
  const wrongQuestions: ExamScore["wrongQuestions"] = [];
  let correct = 0;
  let unanswered = 0;

  exam.questions.forEach((question, index) => {
    const answer = exam.answers[index] ?? null;
    const counts = (perDomain[question.domain] ??= { correct: 0, total: 0 });
    counts.total++;

    const isAnswered = isExamAnswered(exam, index);
    if (!isAnswered) unanswered++;
    if (isAnswered && answer && isSelectionCorrect(question, answer)) {
      correct++;
      counts.correct++;
    } else {
      wrongQuestions.push({ question, selected: answer });
    }
  });

  const total = exam.questions.length;
  const finishedAt = exam.endTime !== null ? Math.min(now, exam.endTime) : now;
  return {
    total,
    correct,
    wrong: total - correct,
    unanswered,
    percent: percent(correct, total),
    isAbovePass: isExamPassed(correct, total),
    perDomain,
    wrongQuestions,
    timedOut,
    wasPaused: exam.wasPaused,
    mode: exam.mode,
    pace: examPace(exam),
    durationSeconds: Math.max(0, Math.round((finishedAt - exam.startedAt) / 1000)),
  };
}

// With only a few answers the pace is noise (one quick answer already reads as "2 min ahead")
export function isPaceKnown(exam: Exam): boolean {
  return countExamAnswered(exam) >= EXAM.PACE_MIN_ANSWERS;
}

// The announcement points (in minutes) the time left has reached, largest first
export function reachedAnnouncements(remainingMs: number): number[] {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) return [];
  return EXAM.ANNOUNCE_MINUTES.filter((minutes) => remainingMs <= minutes * MS_PER_MINUTE);
}

// Minutes ahead (negative) or behind (positive) the plan of EXAM.MINUTES / EXAM.QUESTIONS per answered question
export function examPlanDelayMs(exam: Exam, now: number): number {
  const totalMs = EXAM.MINUTES * MS_PER_MINUTE;
  const elapsed = totalMs - examRemainingMs(exam, now);
  return elapsed - countExamAnswered(exam) * (totalMs / EXAM.QUESTIONS);
}

/* Tracking: a wrong answer puts the question into box 1, a right answer leaves the box as it is.
   Unanswered or incompletely answered questions are not tracked (no full answer was given). */
export function applyExamTracking(exam: Exam, now: number): boolean {
  const catalogId = dataId(exam.catalog);
  const progress = loadProgress();
  const history = loadHistory();

  exam.questions.forEach((question, index) => {
    const answer = exam.answers[index];
    if (!answer || !isExamAnswered(exam, index)) return;
    const isCorrect = isSelectionCorrect(question, answer);
    const entry = progressEntry(progress, catalogId, question.id);

    countAnswer(entry, isCorrect);
    if (!isCorrect) entry.box = 1;
    entry.last = now;
    progress[progressKey(catalogId, question.id)] = entry;
    history.push({
      t: now,
      catalogId,
      questionId: question.id,
      domain: question.domain,
      correct: isCorrect,
      mode: "exam",
    });
  });

  return saveProgress(progress) && saveHistory(history);
}

export function recordExamResult(exam: Exam, score: ExamScore, now: number): boolean {
  const perDomain: ExamScore["perDomain"] = {};
  for (const domain of DOMAINS) {
    const counts = score.perDomain[domain];
    if (counts) perDomain[domain] = { correct: counts.correct, total: counts.total };
  }
  const results = loadExamResults();
  results.push({
    t: now,
    catalogId: exam.catalog.id,
    total: score.total,
    correct: score.correct,
    percent: score.percent,
    perDomain,
    timedOut: score.timedOut,
    mode: score.mode,
    durationSeconds: score.durationSeconds,
  });
  return saveExamResults(results);
}
