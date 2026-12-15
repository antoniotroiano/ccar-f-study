/* Statistics for one catalog. "Last N" comes from the answer history (limited to CONFIG.HISTORY_LIMIT entries),
   all totals come from the per-question counters in progress, which have no limit. */
import { CONFIG, DOMAINS, EXAM, TASK_MIN_ANSWERS } from "./config";
import type { Domain } from "./config";
import { isExamPassed } from "./exam";
import { taskStatementOf } from "./focus";
import type { TaskStatements } from "./focus";
import { percent } from "./quiz";
import {
  dataId,
  loadExamResults,
  loadHistory,
  loadProgress,
  loadRounds,
  progressEntry,
} from "./storage";
import type {
  Catalog,
  ExamResult,
  HistoryEntry,
  ProgressMap,
  Question,
  RoundRecord,
} from "./types";

export interface Tally {
  correct: number;
  total: number;
  rate: number | null; // rounded for display
  exact: number | null; // for comparisons with thresholds (69.6 % must not count as 70 %)
}

export type Light = "green" | "amber" | "red" | "none";

export interface DomainStats {
  domain: Domain;
  recent: Tally;
  allTime: Tally;
  light: Light;
  isWeak: boolean;
  coverage: { seen: number; total: number; percent: number }; // questions of the domain answered at least once
}

export interface StatementStats {
  id: string;
  title: string | undefined;
  questions: number;
  seen: number; // questions answered at least once (a guessed answer counts, it was stored as wrong)
  safe: number; // questions in SAFE_BOX or higher
  allTime: Tally;
  hasData: boolean;
  isWeak: boolean;
}

export interface CatalogStats {
  overall: { recent: Tally; allTime: Tally };
  domains: DomainStats[];
  statements: StatementStats[];
  weakDomains: DomainStats[];
  coverage: { seen: number; total: number; percent: number };
  ready: {
    isReady: boolean;
    allGreen: boolean;
    coverageOk: boolean;
    examsOk: boolean;
    examsPassed: number; // of the latest timed exams (at most READY_EXAM_COUNT) those at the pass threshold
  };
  trend: TrendPoint[]; // rate of the last-answers window over time, oldest first; empty without enough answers
  rounds: RoundRecord[];
  exams: ExamResult[];
}

export interface TrendPoint {
  t: number; // time of the newest answer in the window
  rate: number;
}

// The rate of the last-answers window as it was after every TREND_STEP-th answer, counted back from the newest one.
// History is in time order. Points built on fewer than TREND_MIN_ANSWERS answers are not shown.
export function rateTrend(history: HistoryEntry[]): TrendPoint[] {
  const points: TrendPoint[] = [];
  for (
    let end = history.length;
    end >= CONFIG.TREND_MIN_ANSWERS && points.length < CONFIG.TREND_POINTS;
    end -= CONFIG.TREND_STEP
  ) {
    const window = history.slice(Math.max(0, end - CONFIG.LAST_ANSWERS_WINDOW), end);
    const correct = window.filter((entry) => entry.correct).length;
    points.unshift({ t: history[end - 1]?.t ?? 0, rate: percent(correct, window.length) });
  }
  return points;
}

// What the statistics need to know besides the catalog itself
export interface StatsContext {
  allCatalogs: Catalog[];
  taskStatements: TaskStatements;
}

export function tallyCounts(correct: number, total: number): Tally {
  return {
    correct,
    total,
    rate: total ? percent(correct, total) : null,
    exact: total ? (correct / total) * 100 : null,
  };
}

function tally(entries: HistoryEntry[]): Tally {
  return tallyCounts(entries.filter((entry) => entry.correct).length, entries.length);
}

// Sums the counters of some questions. A guessed answer was stored as wrong, so it is not correct here either.
function tallyQuestions(questions: Question[], progress: ProgressMap, catalogId: string): Tally {
  let correct = 0;
  let total = 0;
  for (const question of questions) {
    const entry = progressEntry(progress, catalogId, question.id);
    correct += entry.right;
    total += entry.right + entry.wrong;
  }
  return tallyCounts(correct, total);
}

function wasAnswered(progress: ProgressMap, catalogId: string, questionId: string): boolean {
  const entry = progressEntry(progress, catalogId, questionId);
  return entry.right + entry.wrong > 0;
}

function lastAnswers(entries: HistoryEntry[]): HistoryEntry[] {
  return entries.slice(-CONFIG.LAST_ANSWERS_WINDOW);
}

export function domainLight(windowTally: Tally): Light {
  if (windowTally.exact === null || windowTally.total < CONFIG.MIN_ANSWERS) return "none";
  if (windowTally.exact >= CONFIG.READY_TARGET) return "green";
  if (windowTally.exact >= CONFIG.READY_TARGET - CONFIG.AMBER_MARGIN) return "amber";
  return "red";
}

// The catalog's own id plus the ids of catalogs that share its progress
export function allCatalogIds(catalog: Catalog, allCatalogs: Catalog[]): string[] {
  const ids = allCatalogs
    .filter((item) => item.id === catalog.id || item.progressId === catalog.id)
    .map((item) => item.id);
  return [...ids, catalog.id];
}

function computeDomains(
  catalog: Catalog,
  history: HistoryEntry[],
  progress: ProgressMap,
): DomainStats[] {
  const catalogKey = dataId(catalog);
  return DOMAINS.filter((domain) =>
    catalog.questions.some((question) => question.domain === domain),
  ).map((domain) => {
    const recent = tally(lastAnswers(history.filter((entry) => entry.domain === domain)));
    const questions = catalog.questions.filter((question) => question.domain === domain);
    const seen = questions.filter((question) =>
      wasAnswered(progress, catalogKey, question.id),
    ).length;
    return {
      domain,
      coverage: { seen, total: questions.length, percent: percent(seen, questions.length) },
      recent,
      allTime: tallyQuestions(
        catalog.questions.filter((question) => question.domain === domain),
        progress,
        catalogKey,
      ),
      light: domainLight(recent),
      isWeak:
        recent.total >= CONFIG.MIN_ANSWERS &&
        recent.exact !== null &&
        recent.exact < CONFIG.WEAK_THRESHOLD,
    };
  });
}

// Per task statement (30 in the Exam Guide); questions without one are left out
function computeStatements(
  catalog: Catalog,
  progress: ProgressMap,
  taskStatements: TaskStatements,
): StatementStats[] {
  const catalogKey = dataId(catalog);
  const questionsByStatement = new Map<string, Question[]>();
  for (const question of catalog.questions) {
    const id = taskStatementOf(question, taskStatements);
    if (id) questionsByStatement.set(id, [...(questionsByStatement.get(id) ?? []), question]);
  }
  return Object.keys(taskStatements)
    .filter((id) => questionsByStatement.has(id))
    .map((id) => {
      const questions = questionsByStatement.get(id) ?? [];
      const allTime = tallyQuestions(questions, progress, catalogKey);
      return {
        id,
        title: taskStatements[id],
        questions: questions.length,
        seen: questions.filter((question) => wasAnswered(progress, catalogKey, question.id)).length,
        safe: questions.filter(
          (question) => progressEntry(progress, catalogKey, question.id).box >= CONFIG.SAFE_BOX,
        ).length,
        allTime,
        hasData: allTime.total >= TASK_MIN_ANSWERS,
        isWeak:
          allTime.total >= TASK_MIN_ANSWERS &&
          allTime.exact !== null &&
          allTime.exact < CONFIG.WEAK_THRESHOLD,
      };
    });
}

export interface StatementGroup {
  domain: Domain;
  statements: StatementStats[];
  weakCount: number;
}

// The task statements of a domain share its first number ("2.3" belongs to D2). Domains in exam order; a
// domain without a statement and an id of no known domain are left out.
export function groupStatementsByDomain(statements: StatementStats[]): StatementGroup[] {
  return DOMAINS.map((domain) => {
    const own = statements.filter((statement) => `D${statement.id.split(".")[0]}` === domain);
    return { domain, statements: own, weakCount: own.filter((item) => item.isWeak).length };
  }).filter((group) => group.statements.length > 0);
}

// The one task statement called "Weak area", as with the domains: the lowest rate among the statements below the
// threshold (the first one on a tie), or null when none is below it. The others below it are "Below target".
export function weakestStatement(statements: StatementStats[]): StatementStats | null {
  let weakest: StatementStats | null = null;
  for (const item of statements) {
    if (!item.isWeak || item.allTime.exact === null) continue;
    if (weakest === null || item.allTime.exact < (weakest.allTime.exact ?? Infinity))
      weakest = item;
  }
  return weakest;
}

export type QuestionKind = "single" | "multi";

export interface KindStats {
  kind: QuestionKind;
  questions: number;
  allTime: Tally;
}

// A question that needs two right answers (Select 2) against one right answer (Select 1). Rates over all answers, a
// guessed answer counts as wrong. A kind without questions is left out.
export function questionKindStats(catalog: Catalog, progress: ProgressMap): KindStats[] {
  const catalogKey = dataId(catalog);
  const kinds: QuestionKind[] = ["single", "multi"];
  return kinds
    .map((kind) => {
      const questions = catalog.questions.filter(
        (question) => question.correct.length > 1 === (kind === "multi"),
      );
      return {
        kind,
        questions: questions.length,
        allTime: tallyQuestions(questions, progress, catalogKey),
      };
    })
    .filter((item) => item.questions > 0);
}

export function computeStats(catalog: Catalog, context: StatsContext): CatalogStats {
  const catalogKey = dataId(catalog);
  const questionIds = new Set(catalog.questions.map((question) => question.id));

  // answers of questions that left the catalog are ignored
  const history = loadHistory().filter(
    (entry) => entry.catalogId === catalogKey && questionIds.has(entry.questionId),
  );
  const progress = loadProgress();

  const domains = computeDomains(catalog, history, progress);
  const statements = computeStatements(catalog, progress, context.taskStatements);

  const seen = catalog.questions.filter((question) =>
    wasAnswered(progress, catalogKey, question.id),
  ).length;
  const coveragePercent = percent(seen, catalog.questions.length);

  // rounds of a catalog made from this one (for example one domain) belong here too
  const ownIds = allCatalogIds(catalog, context.allCatalogs);
  const isOwn = (entry: { catalogId: string }) => ownIds.includes(entry.catalogId);

  const exams = loadExamResults().filter(isOwn);
  // untimed and review exams are easier and not comparable, so they do not count here (results without a mode are timed)
  const latestExams = exams
    .filter((entry) => !entry.mode || entry.mode === "timed")
    .slice(-EXAM.READY_EXAM_COUNT);
  const examsPassed = latestExams.filter((entry) =>
    isExamPassed(entry.correct, entry.total),
  ).length;
  const examsOk = latestExams.length >= EXAM.READY_EXAM_COUNT && examsPassed === latestExams.length;

  const allGreen = domains.length > 0 && domains.every((item) => item.light === "green");
  const coverageOk = coveragePercent >= CONFIG.READY_COVERAGE;

  return {
    overall: {
      recent: tally(lastAnswers(history)),
      allTime: tallyQuestions(catalog.questions, progress, catalogKey),
    },
    domains,
    statements,
    weakDomains: domains.filter((item) => item.isWeak),
    coverage: { seen, total: catalog.questions.length, percent: coveragePercent },
    ready: {
      isReady: allGreen && coverageOk && examsOk,
      allGreen,
      coverageOk,
      examsOk,
      examsPassed,
    },
    trend: rateTrend(history),
    rounds: loadRounds().filter(isOwn).slice(-CONFIG.ROUNDS_SHOWN).reverse(),
    exams: exams.slice(-CONFIG.ROUNDS_SHOWN).reverse(),
  };
}

// Nothing answered, no round and no exam yet: the learner has not started
export function isNewLearner(stats: CatalogStats): boolean {
  return stats.coverage.seen === 0 && stats.rounds.length === 0 && stats.exams.length === 0;
}

// A diagnostic needs a source catalog with several domains (not a fixed round)
export function canDiagnose(catalog: Catalog, stats: CatalogStats): boolean {
  return !catalog.progressId && !catalog.fixedRound && stats.domains.length > 1;
}
