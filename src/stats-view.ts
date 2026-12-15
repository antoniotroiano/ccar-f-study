/* What the Stats page says about a catalog. Pure logic over the statistics, nothing is stored. */
import { CONFIG, DOMAINS, DOMAIN_NAMES, EXAM } from "./config";
import type { Domain } from "./config";
import { weakestDomain } from "./home-focus";
import { percent } from "./quiz";
import type { CatalogStats, DomainStats, StatementStats, TrendPoint } from "./stats";
import type { ExamResult } from "./types";

export interface Criterion {
  figure: string;
  text: string;
  isMet: boolean;
  missing?: string; // what is still open, for example "D3, D5"
}

// The three conditions of the ready indicator, each with how far the learner is
export function readyCriteria(stats: CatalogStats): Criterion[] {
  const { ready, coverage, domains } = stats;
  const open = domains.filter((item) => item.light !== "green");
  const hasRatedDomain = domains.some((item) => item.light !== "none");
  // a no-break space keeps a number and its percent sign on one line
  const pct = (value: number) => `${value}\u00a0%`;
  return [
    {
      figure: `${domains.length - open.length} of ${domains.length}`,
      text: `domains at ${pct(CONFIG.READY_TARGET)} over the last ${CONFIG.LAST_ANSWERS_WINDOW} answers`,
      isMet: ready.allGreen,
      // before the first rated domain "everything is missing" says nothing
      missing:
        hasRatedDomain && open.length > 0 ? open.map((item) => item.domain).join(", ") : undefined,
    },
    {
      figure: pct(coverage.percent),
      text: `of the questions seen (goal ${pct(CONFIG.READY_COVERAGE)})`,
      isMet: ready.coverageOk,
    },
    {
      figure: `${ready.examsPassed} of ${EXAM.READY_EXAM_COUNT}`,
      text: `timed mock exams at ${pct(EXAM.PASS_PERCENT)} or more`,
      isMet: ready.examsOk,
    },
  ];
}

export type FocusSummary =
  | { kind: "empty" }
  | { kind: "steady" }
  | { kind: "weak"; domain: Domain; name: string; rate: number; pointsBelow: number };

// The sentence at the top: nothing to measure yet, the weakest domain, or no weak area at all
export function focusSummary(stats: CatalogStats): FocusSummary {
  if (stats.overall.recent.total === 0 && stats.overall.allTime.total === 0) {
    return { kind: "empty" };
  }
  const weakest = weakestDomain(stats.weakDomains);
  if (!weakest || weakest.recent.rate === null) return { kind: "steady" };
  return {
    kind: "weak",
    domain: weakest.domain,
    name: DOMAIN_NAMES[weakest.domain],
    rate: weakest.recent.rate,
    // at least one point: a rate that rounds up to the target is still below it
    pointsBelow: Math.max(1, CONFIG.READY_TARGET - weakest.recent.rate),
  };
}

// One status per domain row. Only the weakest domain is "weak" (the one red label of the page); the other domains
// under the target say "below target" with their distance, so two near-misses are not mistaken for one big miss.
export type DomainState =
  | { kind: "weak"; pointsBelow: number }
  | { kind: "onTarget" }
  | { kind: "below"; pointsBelow: number }
  | { kind: "noData" };

function pointsUnderTarget(rate: number): number {
  // at least one point: a rate that rounds up to the target is still below it
  return Math.max(1, CONFIG.READY_TARGET - rate);
}

export function weakestOf(domains: DomainStats[]): Domain | null {
  return weakestDomain(domains.filter((item) => item.isWeak))?.domain ?? null;
}

export function domainState(item: DomainStats, isWeakest: boolean): DomainState {
  const rate = item.recent.rate;
  if (item.isWeak && rate !== null) {
    return isWeakest
      ? { kind: "weak", pointsBelow: pointsUnderTarget(rate) }
      : { kind: "below", pointsBelow: pointsUnderTarget(rate) };
  }
  if (item.light === "green") return { kind: "onTarget" };
  if (item.light === "none" || rate === null) return { kind: "noData" };
  return { kind: "below", pointsBelow: pointsUnderTarget(rate) };
}

// Rows below the target are where the learner can act
export function needsPractice(state: DomainState): boolean {
  return state.kind === "weak" || state.kind === "below";
}

// The all-time rate is worth a line only when it tells something the recent rate does not
export function showsAllTimeNote(item: DomainStats): boolean {
  if (item.allTime.total < CONFIG.MIN_ANSWERS || item.allTime.rate === null) return false;
  if (item.recent.total < CONFIG.MIN_ANSWERS || item.recent.rate === null) return true;
  return Math.abs(item.allTime.rate - item.recent.rate) >= CONFIG.ALL_TIME_NOTE_MIN_DIFF;
}

export type DomainOrder = "domain" | "weakest";

// "weakest" puts the lowest recent rate first and the domains without a rate last; ties keep the domain order
export function sortDomains(domains: DomainStats[], order: DomainOrder): DomainStats[] {
  if (order === "domain") return domains;
  // a rate on too few answers does not count, the page shows a dash for it as well
  const rateOf = (item: DomainStats) =>
    item.recent.total >= CONFIG.MIN_ANSWERS ? (item.recent.exact ?? Infinity) : Infinity;
  return [...domains].sort((a, b) => rateOf(a) - rateOf(b));
}

export interface ExamDomainRate {
  domain: Domain;
  rate: number;
}

export function examDomainRates(entry: ExamResult): ExamDomainRate[] {
  return DOMAINS.flatMap((domain) => {
    const counts = entry.perDomain[domain];
    return counts && counts.total > 0
      ? [{ domain, rate: percent(counts.correct, counts.total) }]
      : [];
  });
}

// The lowest domain of an exam, when it is under the pass line (a clean exam has nothing to practise)
export function weakestExamDomain(entry: ExamResult): Domain | null {
  const rates = examDomainRates(entry);
  const lowest = rates.reduce<ExamDomainRate | null>(
    (best, item) => (best === null || item.rate < best.rate ? item : best),
    null,
  );
  return lowest && lowest.rate < EXAM.PASS_PERCENT ? lowest.domain : null;
}

// First study note of a domain ("D3" -> "3.1")
export function firstTopicOf(domain: Domain): string {
  return `${domain.slice(1)}.1`;
}

export interface TrendShape {
  points: { x: number; y: number }[]; // both 0 to 100, y grows downwards
  targetY: number;
  low: number; // the rates at the bottom and the top of the box
  high: number;
}

const TREND_PADDING = 8; // rate points kept free above and below the line

// Fits the points and the target line into a 100 x 100 box. The scale covers at least TREND_MIN_SPAN points, so a
// wiggle of two points does not look like a big move, and it is returned so the page can print it.
export function trendShape(trend: TrendPoint[], target: number): TrendShape {
  const rates = trend.map((point) => point.rate);
  let low = Math.max(0, Math.min(target, ...rates) - TREND_PADDING);
  let high = Math.min(100, Math.max(target, ...rates) + TREND_PADDING);
  const missing = CONFIG.TREND_MIN_SPAN - (high - low);
  if (missing > 0) {
    // widen on both sides, then shift back inside 0 to 100
    low = Math.max(0, low - missing / 2);
    high = Math.min(100, low + CONFIG.TREND_MIN_SPAN);
    low = Math.max(0, high - CONFIG.TREND_MIN_SPAN);
  }
  low = Math.round(low);
  high = Math.round(high);
  const span = high - low || 1;
  const yOf = (rate: number) => ((high - rate) / span) * 100;
  const last = Math.max(1, trend.length - 1);
  return {
    points: trend.map((point, index) => ({ x: (index / last) * 100, y: yOf(point.rate) })),
    targetY: yOf(target),
    low,
    high,
  };
}

/* The heatmap of the task statements: one row per domain, one cell per task statement. The rate comes from all answers.
   A task statement with too few answers has no rate ("none"), one under the threshold is "below". */
export type HeatState = "none" | "below" | "ok";

export interface HeatCell {
  id: string;
  title: string | undefined;
  state: HeatState;
  rate: number | null;
  strength: number; // 0 to 1, how strong the colour is drawn
  answers: number;
}

export interface HeatRow {
  domain: Domain;
  cells: HeatCell[];
}

function heatCell(item: StatementStats): HeatCell {
  const rate = item.hasData ? item.allTime.rate : null;
  const exact = item.hasData ? item.allTime.exact : null;
  return {
    id: item.id,
    title: item.title,
    state: exact === null ? "none" : item.isWeak ? "below" : "ok",
    rate,
    strength: exact === null ? 0 : Math.min(Math.max(exact / 100, 0), 1),
    answers: item.allTime.total,
  };
}

export function heatmapRows(statements: StatementStats[]): HeatRow[] {
  return DOMAINS.map((domain) => ({
    domain,
    cells: statements
      .filter((item) => item.id.startsWith(`${domain.slice(1)}.`))
      .sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }))
      .map(heatCell),
  })).filter((row) => row.cells.length > 0);
}

// The words a screen reader gets for a cell
export function heatCellLabel(cell: HeatCell): string {
  if (cell.rate === null) return `Task ${cell.id}, too few answers`;
  const below =
    cell.state === "below" ? `, below the target of ${CONFIG.READY_TARGET} percent` : "";
  return `Task ${cell.id}, ${cell.rate} percent over ${cell.answers} answers${below}`;
}

export const WEAKEST_STATEMENTS_LIMIT = 5;

/* The task statements called weak (enough answers, rate under the threshold), the lowest rate first. A tie goes to the
   one with more answers (its rate is more certain), then to the lower id. At most `limit`. */
export function weakestStatements(
  statements: StatementStats[],
  limit: number = WEAKEST_STATEMENTS_LIMIT,
): StatementStats[] {
  return statements
    .filter((item) => item.isWeak && item.allTime.exact !== null)
    .sort(
      (a, b) =>
        (a.allTime.exact ?? 0) - (b.allTime.exact ?? 0) ||
        b.allTime.total - a.allTime.total ||
        a.id.localeCompare(b.id, "en", { numeric: true }),
    )
    .slice(0, Math.max(0, limit));
}
