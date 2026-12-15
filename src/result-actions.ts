/* What the result page (round and exam) offers next: the domains of the result, weakest first, and the mistakes
   button. Pure functions; nothing is stored. */
import { CONFIG, DOMAINS, EXAM, type Domain, type Rating } from "./config";
import { countMistakes } from "./learning";
import type { TaskStatements } from "./focus";
import { percent, requiredSelections } from "./quiz";
import type { CatalogStats, DomainStats } from "./stats";
import type { Catalog, ExamPace, ProgressMap, RoundQuestion } from "./types";

export interface DomainResult {
  domain: Domain;
  correct: number;
  total: number;
  rate: number;
}

interface DomainCounts {
  correct: number;
  total: number;
}

/* Weakest first, so the screen shows where to practise before where things went well. Equal rates: more questions first, then D1 to D5.
   A domain without a question in this result is left out. */
export function domainResults(perDomain: Partial<Record<Domain, DomainCounts>>): DomainResult[] {
  const rows: DomainResult[] = [];
  for (const domain of DOMAINS) {
    const entry = perDomain[domain];
    if (!entry || entry.total === 0) continue;
    rows.push({
      domain,
      correct: entry.correct,
      total: entry.total,
      rate: percent(entry.correct, entry.total),
    });
  }
  // equal rates: the domain with more questions first, a 0 of 3 says more than a 0 of 1
  return rows.sort((first, second) => first.rate - second.rate || second.total - first.total);
}

/* A round counts right and wrong answers, an exam counts right answers and all questions of the domain. */
export function roundDomainCounts(
  perDomain: Partial<Record<Domain, { correct: number; wrong: number }>>,
): Partial<Record<Domain, DomainCounts>> {
  const counts: Partial<Record<Domain, DomainCounts>> = {};
  for (const domain of DOMAINS) {
    const entry = perDomain[domain];
    if (entry) counts[domain] = { correct: entry.correct, total: entry.correct + entry.wrong };
  }
  return counts;
}

/* Only a domain with a missed question gets a practice button: practising a perfect domain would be noise. */
export function canPractise(row: DomainResult): boolean {
  return row.correct < row.total;
}

/* The mistakes button counts the questions in box 1 of the whole catalog, the same number as the Practice page.
   The result of this round is already saved, so its wrong answers are part of it. */
export function mistakesToPractise(
  catalog: Catalog,
  progress: ProgressMap,
  taskStatements: TaskStatements,
): number {
  return countMistakes(catalog, "all", progress, taskStatements);
}

/* The review list of a result: what went wrong with each question, and the filters above the list. */
export type ReviewStatus = "wrong" | "incomplete" | "unanswered";

export interface ReviewEntry {
  question: RoundQuestion;
  selected: number[] | null; // null: nothing was chosen
}

export interface ReviewChip {
  value: string; // "all", "wrong", "unanswered" or a domain such as "D1"
  label: string;
  count: number;
}

export function reviewStatus(entry: ReviewEntry): ReviewStatus {
  const chosenCount = entry.selected?.length ?? 0;
  if (chosenCount === 0) return "unanswered";
  return chosenCount < requiredSelections(entry.question) ? "incomplete" : "wrong";
}

/* An incomplete answer counts as wrong for the filter; it only says so in its own row. */
function matchesReviewFilter(entry: ReviewEntry, filter: string): boolean {
  if (filter === "all") return true;
  const status = reviewStatus(entry);
  if (filter === "unanswered") return status === "unanswered";
  if (filter === "wrong") return status !== "unanswered";
  return entry.question.domain === filter;
}

export function filterReview(entries: ReviewEntry[], filter: string): ReviewEntry[] {
  return entries.filter((entry) => matchesReviewFilter(entry, filter));
}

/* "All" is always first. Every other chip must narrow the list: a chip with every entry (or none) is left out, so a
   list that is all wrong from one domain has no chips at all. */
export function reviewChips(entries: ReviewEntry[]): ReviewChip[] {
  const candidates: Omit<ReviewChip, "count">[] = [
    { value: "wrong", label: "Wrong" },
    { value: "unanswered", label: "Not answered" },
    ...DOMAINS.map((domain) => ({ value: domain, label: domain })),
  ];
  const chips = candidates
    .map((chip) => ({ ...chip, count: filterReview(entries, chip.value).length }))
    .filter((chip) => chip.count > 0 && chip.count < entries.length);
  return [{ value: "all", label: "All", count: entries.length }, ...chips];
}

/* Scrolls to the review list of a result (the id is set in ReviewList). */
export function scrollToReview() {
  document.getElementById("review")?.scrollIntoView?.({ block: "start" });
}

/* "After this round: 8 to repeat · 2 in progress · 1 learned." The page names what the boxes mean instead of the
   boxes, which the learner never sees: box 1 comes back first, CONFIG.SAFE_BOX and up count as learned.
   Groups without a question are left out. Null when there is nothing. */
export function learningLine(boxes: Record<number, number>): string | null {
  const counts = { repeat: 0, progress: 0, learned: 0 };
  for (const [box, count] of Object.entries(boxes)) {
    const level = Number(box);
    if (level <= 1) counts.repeat += count;
    else if (level >= CONFIG.SAFE_BOX) counts.learned += count;
    else counts.progress += count;
  }
  const parts = [
    counts.repeat > 0 ? `${counts.repeat} to repeat` : null,
    counts.progress > 0 ? `${counts.progress} in progress` : null,
    counts.learned > 0 ? `${counts.learned} learned` : null,
  ].filter((part): part is string => part !== null);
  return parts.length === 0 ? null : `After this round: ${parts.join(" · ")}.`;
}

/* How sure the learner was, without the wrong answers: those are in the headline and are not a rating of
   confidence. "Wrong" is a result, "Sure", "Unsure" and "Guessed" are the learner's own words. */
const CONFIDENCE_ORDER: { rating: Rating; label: string }[] = [
  { rating: "sure", label: "sure" },
  { rating: "unsure", label: "unsure" },
  { rating: "guessed", label: "guessed" },
];

export function confidenceLine(ratingCounts: Record<Rating, number>): string | null {
  const parts = CONFIDENCE_ORDER.filter(({ rating }) => ratingCounts[rating] > 0).map(
    ({ rating, label }) => `${ratingCounts[rating]} ${label}`,
  );
  return parts.length === 0 ? null : `How sure you were: ${parts.join(" · ")}.`;
}

/* What the result may say about weak areas. A domain is only rated after CONFIG.MIN_ANSWERS recent answers, so a
   first round must not claim "no weak areas": it has no basis for that. */
export type WeakAreasVerdict =
  { kind: "weak"; domains: DomainStats[] } | { kind: "too-few" } | { kind: "clear" };

export function weakAreasVerdict(
  stats: Pick<CatalogStats, "domains" | "weakDomains">,
): WeakAreasVerdict {
  if (stats.weakDomains.length > 0) return { kind: "weak", domains: stats.weakDomains };
  const withQuestions = stats.domains.filter((item) => item.coverage.total > 0);
  const isEveryDomainRated = withQuestions.every((item) => item.recent.total >= CONFIG.MIN_ANSWERS);
  return withQuestions.length > 0 && isEveryDomainRated ? { kind: "clear" } : { kind: "too-few" };
}

/* The pace of an exam is only worth a line with enough opened questions and a real average; a few quick looks would
   print "0:00" as a fact. */
export function isPaceWorthShowing(pace: ExamPace, answered: number): boolean {
  return answered >= EXAM.PACE_MIN_ANSWERS && pace.averageMs >= 1000;
}

/* The sentences of the result head. */
export function examHeadline(isAbovePass: boolean): string {
  return `${isAbovePass ? "Above" : "Below"} the pass line`;
}

/* "17 points below the approximate pass line." The distance is exact (43 of 60 is 71.7 %, not 72 %), so a distance
   under one point is said as "just". */
export function passGapSentence(correct: number, total: number, isAbovePass: boolean): string {
  const side = isAbovePass ? "above" : "below";
  const distance = Math.abs((total === 0 ? 0 : (correct / total) * 100) - EXAM.PASS_PERCENT);
  if (distance < 1) return `Just ${side} the approximate pass line.`;
  const points = Math.round(distance);
  return `${points} percentage ${points === 1 ? "point" : "points"} ${side} the approximate pass line.`;
}

/* The lowest domain of the result as one sentence, or null when fewer than two domains were asked or it was perfect. */
/* The domain the result sentence names as the lowest, or null. The page makes it its main button, so the sentence
   and the button never point to different next steps. */
export function lowestDomain(rows: DomainResult[]): DomainResult | null {
  const lowest = rows[0];
  // one domain alone is not "the lowest" of anything
  if (rows.length < 2 || !lowest || !canPractise(lowest)) return null;
  return lowest;
}

export function lowestDomainSentence(rows: DomainResult[], isStartHint: boolean): string | null {
  const lowest = lowestDomain(rows);
  if (!lowest) return null;
  const counts = `${lowest.correct} of ${lowest.total} correct`;
  return isStartHint
    ? `Start with ${lowest.domain}: ${counts}, your lowest domain.`
    : `Your lowest domain is ${lowest.domain} with ${counts}.`;
}
