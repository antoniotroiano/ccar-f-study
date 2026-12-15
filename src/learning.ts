import { CONFIG, DOMAINS } from "./config";
import type { Domain, Rating } from "./config";
import { examQuotas } from "./exam";
import { matchesFilter } from "./focus";
import type { TaskStatements } from "./focus";
import { daysSince } from "./lib/dates";
import { percent, shuffle } from "./quiz";
import { computeStats } from "./stats";
import type { StatsContext } from "./stats";
import {
  KEY_HISTORY,
  KEY_PROGRESS,
  cleanDiagnostic,
  countAnswer,
  dataId,
  isBookmarked,
  loadDiagnostics,
  loadHistory,
  loadProgress,
  loadRounds,
  progressEntry,
  progressKey,
  restoreKeys,
  saveDiagnostics,
  saveHistory,
  saveProgress,
  saveRounds,
  snapshotKeys,
} from "./storage";
import type { Catalog, DiagnosticEntry, ProgressMap, Question, Round, RoundResults } from "./types";

/* Boxes (Leitner): each question sits in box 1 to 5. A question never answered has no box yet. */
export function nextBox(box: number, rating: Rating): number {
  const current = box >= 1 ? box : 1;
  switch (rating) {
    case "again":
    case "guessed":
      return 1;
    case "unsure":
      return current;
    case "sure":
      return Math.min(current + 1, CONFIG.MAX_BOX);
  }
}

function boxOf(catalog: Catalog, question: Question, progress: ProgressMap): number {
  return progressEntry(progress, dataId(catalog), question.id).box;
}

/* Choosing the questions of a round.
   Priority: low boxes first, random inside a box. By default about half of the round is new
   questions (Settings can change the share) when enough exist. If one group is too small, the other fills the gap. */
export function selectRoundQuestions(
  catalog: Catalog,
  domainFilter: string,
  length: number,
  progress: ProgressMap,
  taskStatements: TaskStatements,
  newShare: number = CONFIG.NEW_QUESTION_SHARE,
): Question[] {
  const pool = catalog.questions.filter((question) =>
    matchesFilter(question, domainFilter, taskStatements),
  );
  return pickFromPool(catalog, pool, length, progress, newShare);
}

export function pickFromPool(
  catalog: Catalog,
  pool: Question[],
  length: number,
  progress: ProgressMap,
  newShare: number = CONFIG.NEW_QUESTION_SHARE,
): Question[] {
  const target = Math.min(length, pool.length);

  const review = shuffle(pool.filter((question) => boxOf(catalog, question, progress) >= 1)).sort(
    (a, b) => boxOf(catalog, a, progress) - boxOf(catalog, b, progress),
  );
  const fresh = shuffle(pool.filter((question) => boxOf(catalog, question, progress) < 1));

  let freshCount = Math.min(fresh.length, Math.ceil(target * newShare));
  const reviewCount = Math.min(review.length, target - freshCount);
  freshCount = Math.min(fresh.length, target - reviewCount);

  return [...review.slice(0, reviewCount), ...fresh.slice(0, freshCount)];
}

/* Diagnostic round: a few questions per domain by the exam weights, unseen questions first.
   It is a normal round for the statistics. The results screen turns it into a recommendation. */
export function selectDiagnosticQuestions(catalog: Catalog, progress: ProgressMap): Question[] {
  const quotas = examQuotas(CONFIG.DIAGNOSTIC_QUESTIONS);
  return DOMAINS.flatMap((domain) => {
    const inDomain = catalog.questions.filter((question) => question.domain === domain);
    const fresh = shuffle(inDomain.filter((question) => boxOf(catalog, question, progress) < 1));
    const seen = shuffle(
      inDomain.filter((question) => boxOf(catalog, question, progress) >= 1),
    ).sort((a, b) => boxOf(catalog, a, progress) - boxOf(catalog, b, progress));
    return [...fresh, ...seen].slice(0, quotas[domain]);
  });
}

/* Recommendation after a diagnostic round: the weakest domains with enough answers, below 100 %. */
export function diagnosticAdvice(
  perDomain: Partial<Record<Domain, { correct: number; wrong: number }>>,
) {
  const rated = DOMAINS.flatMap((domain) => {
    const entry = perDomain[domain];
    if (!entry || entry.correct + entry.wrong < CONFIG.DIAGNOSTIC_MIN_PER_DOMAIN) return [];
    return [{ domain, rate: percent(entry.correct, entry.correct + entry.wrong) }];
  }).sort((a, b) => a.rate - b.rate);
  return { start: rated.filter((item) => item.rate < 100).slice(0, 2), rated };
}

// A saved diagnostic says how the learner did then. After DIAGNOSTIC_STALE_DAYS it is out of date; an invalid time
// is never called out of date, because there is nothing to compare.
export function isDiagnosticStale(takenAt: number, now: number): boolean {
  const days = daysSince(takenAt, now);
  return days !== null && days > CONFIG.DIAGNOSTIC_STALE_DAYS;
}

export interface DiagnosticRow {
  domain: Domain;
  correct: number;
  total: number;
  rate: number;
  isRated: boolean;
  isStart: boolean;
}

/* The rows of a diagnostic result in reading order: the domains to start with, then the other rated ones
   weakest first, then the ones with too few answers. A domain without any answer has no row. */
export function diagnosticRows(
  perDomain: Partial<Record<Domain, { correct: number; wrong: number }>>,
): DiagnosticRow[] {
  const advice = diagnosticAdvice(perDomain);
  const startDomains = advice.start.map((item) => item.domain);
  const ratedDomains = advice.rated.map((item) => item.domain);
  const unratedDomains = DOMAINS.filter(
    (domain) => perDomain[domain] && !ratedDomains.includes(domain),
  );
  return [...ratedDomains, ...unratedDomains].map((domain) => {
    const entry = perDomain[domain] ?? { correct: 0, wrong: 0 };
    const total = entry.correct + entry.wrong;
    return {
      domain,
      correct: entry.correct,
      total,
      rate: percent(entry.correct, total),
      isRated: ratedDomains.includes(domain),
      isStart: startDomains.includes(domain),
    };
  });
}

/* A domain answered right throughout has nothing to practise. */
export function canPractiseDiagnosticRow(row: DiagnosticRow): boolean {
  return !row.isRated || row.rate < 100;
}

/* Practice weak domains: a normal round (same choice of questions), but only from the domains
   the statistics mark as weak. The weak domains are worked out again whenever a round starts. */
export function weakDomainsOf(catalog: Catalog, context: StatsContext): Domain[] {
  return computeStats(catalog, context).weakDomains.map((item) => item.domain);
}

export function selectWeakQuestions(
  catalog: Catalog,
  length: number,
  progress: ProgressMap,
  context: StatsContext,
  newShare: number = CONFIG.NEW_QUESTION_SHARE,
): Question[] {
  const weak = weakDomainsOf(catalog, context);
  const pool = catalog.questions.filter((question) => weak.includes(question.domain));
  return pickFromPool(catalog, pool, length, progress, newShare);
}

/* Practice my mistakes: the questions that sit in box 1, which means answered wrong or guessed.
   A question leaves box 1 when it is answered right and rated Sure. */
function mistakePool(
  catalog: Catalog,
  domainFilter: string,
  progress: ProgressMap,
  taskStatements: TaskStatements,
): Question[] {
  return catalog.questions.filter(
    (question) =>
      matchesFilter(question, domainFilter, taskStatements) &&
      boxOf(catalog, question, progress) === 1,
  );
}

export function countMistakes(
  catalog: Catalog,
  domainFilter: string,
  progress: ProgressMap,
  taskStatements: TaskStatements,
): number {
  return mistakePool(catalog, domainFilter, progress, taskStatements).length;
}

export function selectMistakeQuestions(
  catalog: Catalog,
  domainFilter: string,
  length: number,
  progress: ProgressMap,
  taskStatements: TaskStatements,
): Question[] {
  return shuffle(mistakePool(catalog, domainFilter, progress, taskStatements)).slice(0, length);
}

// Starred questions of the catalog, within the focus. Unlike the mistakes pool, any box counts.
function starredPool(
  catalog: Catalog,
  domainFilter: string,
  progress: ProgressMap,
  taskStatements: TaskStatements,
): Question[] {
  return catalog.questions.filter(
    (question) =>
      matchesFilter(question, domainFilter, taskStatements) &&
      isBookmarked(progress, dataId(catalog), question.id),
  );
}

export function countStarred(
  catalog: Catalog,
  domainFilter: string,
  progress: ProgressMap,
  taskStatements: TaskStatements,
): number {
  return starredPool(catalog, domainFilter, progress, taskStatements).length;
}

export function selectStarredQuestions(
  catalog: Catalog,
  domainFilter: string,
  length: number,
  progress: ProgressMap,
  taskStatements: TaskStatements,
): Question[] {
  return shuffle(starredPool(catalog, domainFilter, progress, taskStatements)).slice(0, length);
}

export function availableQuestionCount(
  catalog: Catalog,
  domainFilter: string,
  taskStatements: TaskStatements,
): number {
  return catalog.questions.filter((question) =>
    matchesFilter(question, domainFilter, taskStatements),
  ).length;
}

/* Recording a completed question (wrong answer, or correct answer after rating).
   A repeat only moves the box. It is not counted as an answer, so it cannot change any rate. */
export function applyCompletion(round: Round, index: number, now: number = Date.now()): boolean {
  const question = round.questions[index];
  const answer = round.answers[index];
  if (!question || !answer?.rating) return false;
  const catalogId = dataId(round.catalog);

  const progress = loadProgress();
  const entry = progressEntry(progress, catalogId, question.id);
  entry.box = nextBox(entry.box, answer.rating);
  entry.last = now;

  let historyToSave = null;
  if (!question.isRepeat) {
    // A guessed answer was right by luck: it counts as wrong in every statistic
    const counted = answer.isCorrect && answer.rating !== "guessed";
    countAnswer(entry, counted);
    historyToSave = [
      ...loadHistory(),
      {
        t: now,
        catalogId,
        questionId: question.id,
        domain: question.domain,
        correct: counted,
        mode: "learn" as const,
      },
    ];
  }

  progress[progressKey(catalogId, question.id)] = entry;
  // Returns false when the browser refused to store. Both keys are put back then, so box and statistics stay consistent.
  const snapshot = snapshotKeys([KEY_PROGRESS, KEY_HISTORY]);
  const ok = (historyToSave === null || saveHistory(historyToSave)) && saveProgress(progress);
  if (!ok) restoreKeys(snapshot);
  return ok;
}

export function recordFinishedRound(
  round: Round,
  results: RoundResults,
  now: number = Date.now(),
): boolean {
  const rounds = loadRounds();
  rounds.push({
    t: now,
    catalogId: round.catalog.id,
    length: results.total,
    correct: results.correct,
    percent: results.percent,
  });
  return saveRounds(rounds);
}

// Keeps the diagnostic result (latest only) so it can be looked at again on the Diagnostic page
export function saveDiagnosticResult(
  catalogId: string,
  results: RoundResults,
  now: number = Date.now(),
): boolean {
  const diagnostics = loadDiagnostics();
  const perDomain: DiagnosticEntry["perDomain"] = {};
  for (const domain of DOMAINS) {
    const entry = results.perDomain[domain];
    if (entry) perDomain[domain] = { correct: entry.correct, wrong: entry.wrong };
  }
  const entry = cleanDiagnostic({ t: now, perDomain });
  if (!entry) return true; // nothing to keep
  diagnostics[catalogId] = entry;
  return saveDiagnostics(diagnostics);
}

// How many of the given questions now sit in each box
export function boxDistribution(catalogId: string, questionIds: string[]): Record<number, number> {
  const progress = loadProgress();
  const counts: Record<number, number> = {};
  for (let box = 1; box <= CONFIG.MAX_BOX; box++) counts[box] = 0;
  for (const id of questionIds) {
    const box = progressEntry(progress, catalogId, id).box;
    if (box >= 1) counts[box] = (counts[box] ?? 0) + 1;
  }
  return counts;
}
