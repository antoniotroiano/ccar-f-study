/* What the start page recommends next. Pure logic over the statistics, nothing is stored. */
import { CONFIG, DOMAIN_NAMES } from "./config";
import type { Domain } from "./config";
import { canDiagnose, isNewLearner } from "./stats";
import type { CatalogStats, DomainStats } from "./stats";
import type { Catalog } from "./types";

export type NextStep =
  | { kind: "diagnostic"; hasResult: boolean } // a saved result changes the words, not the place it leads to
  | { kind: "domain"; domain: Domain; name: string; reason: string }
  | { kind: "practice" };

// Lowest recent rate first; the caller only passes domains that count as weak, so every rate is known
export function weakestDomain(domains: DomainStats[]): DomainStats | null {
  const rated = domains.filter((item) => item.recent.exact !== null);
  if (rated.length === 0) return null;
  return rated.reduce((lowest, item) =>
    (item.recent.exact ?? 100) < (lowest.recent.exact ?? 100) ? item : lowest,
  );
}

// The domain with the smallest share of questions seen, or null when every domain is fully seen
function leastSeenDomain(domains: DomainStats[]): DomainStats | null {
  const open = domains.filter((item) => item.coverage.percent < 100);
  if (open.length === 0) return null;
  return open.reduce((lowest, item) =>
    item.coverage.percent < lowest.coverage.percent ? item : lowest,
  );
}

// The diagnostic is the way in for a learner who has not started and has nothing paused or running
export function shouldStartWithDiagnostic(
  catalog: Catalog,
  stats: CatalogStats,
  hasRunInProgress: boolean,
): boolean {
  return canDiagnose(catalog, stats) && isNewLearner(stats) && !hasRunInProgress;
}

const DIAGNOSTIC_HINT = `Not sure where to begin? ${CONFIG.DIAGNOSTIC_QUESTIONS} questions across the domains show which ones to practise first.`;

const DIAGNOSTIC_SAVED_HINT =
  "Your diagnostic result is saved. See which domains to practise first.";

export function stepLabel(step: NextStep): string {
  if (step.kind === "diagnostic")
    return step.hasResult ? "See your diagnostic" : "Start with a Diagnostic";
  if (step.kind === "domain") return `Start a ${step.domain} round`;
  return "Practice";
}

export function stepHint(step: NextStep): string {
  if (step.kind === "diagnostic") return step.hasResult ? DIAGNOSTIC_SAVED_HINT : DIAGNOSTIC_HINT;
  if (step.kind === "domain") return step.reason;
  return "Every domain has been seen. Pick a focus on the catalog page.";
}

// A learner who has not started gets the diagnostic (or its saved result). Later: the weakest domain, else the least seen one.
export function nextStep(
  stats: CatalogStats,
  startsWithDiagnostic: boolean,
  hasDiagnosticResult = false,
): NextStep {
  if (startsWithDiagnostic) return { kind: "diagnostic", hasResult: hasDiagnosticResult };

  const weak = weakestDomain(stats.weakDomains);
  if (weak) {
    return {
      kind: "domain",
      domain: weak.domain,
      name: DOMAIN_NAMES[weak.domain],
      reason: `${weak.domain} is your weakest area: ${weak.recent.rate} % correct over your last ${weak.recent.total} answers.`,
    };
  }

  const unseen = leastSeenDomain(stats.domains);
  if (unseen) {
    return {
      kind: "domain",
      domain: unseen.domain,
      name: DOMAIN_NAMES[unseen.domain],
      reason: `${unseen.domain} has the fewest questions seen so far: ${unseen.coverage.percent} % of ${unseen.coverage.total}.`,
    };
  }
  return { kind: "practice" };
}

export const READY_CRITERIA_TOTAL = 3;

// How many of the three conditions of the ready indicator are met (all domains green, enough covered, exams passed)
export function readyCriteriaMet(stats: CatalogStats): number {
  const { allGreen, coverageOk, examsOk } = stats.ready;
  return [allGreen, coverageOk, examsOk].filter(Boolean).length;
}
