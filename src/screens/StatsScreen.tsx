/* Statistics: how far the main catalog is from ready, rates per domain, the task statement map and exams. Other catalogs
   keep their own statistics, folded below. The questions the learner reported close the page. */
import { useMemo, useState } from "react";
import { ExamList } from "../components/StatsHistory";
import { ReportedQuestions } from "../components/ReportedQuestions";
import { StatsDeck } from "../components/StatsDeck";
import { StatsDomains } from "../components/StatsDomains";
import { StatsBadges } from "../components/StatsBadges";
import { StatsHeatmap } from "../components/StatsHeatmap";
import { StatsKinds } from "../components/StatsKinds";
import { StatsGlossary } from "../components/StatsGlossary";
import { StatsPanel } from "../components/StatsPanel";
import { CONFIG } from "../config";
import { useApp } from "../context";
import { READY_CRITERIA_TOTAL, readyCriteriaMet } from "../home-focus";
import { computeStats, isNewLearner, type CatalogStats } from "../stats";
import type { Catalog } from "../types";

function percentText(rate: number | null): string {
  return rate === null ? "–" : `${rate} %`;
}

// Rates per domain, then the lists of rounds and exams. Used for the main catalog and for a folded one, whose
// headings sit one level lower.
function StatsDetails({
  catalog,
  stats,
  level,
}: {
  catalog: Catalog;
  stats: CatalogStats;
  level: 3 | 4;
}) {
  const Heading = level === 3 ? "h3" : "h4";
  if (level === 4 && isNewLearner(stats)) {
    return <p className="hint">Nothing answered yet.</p>;
  }
  const hasAnswers = stats.domains.some((item) => item.recent.total > 0);
  return (
    <>
      <section className="stats-section">
        <Heading>
          By <strong>domain</strong>
        </Heading>
        {hasAnswers ? (
          <>
            <p className="hint">Last {CONFIG.LAST_ANSWERS_WINDOW} answers per domain.</p>
            <StatsDomains domains={stats.domains} catalog={catalog} />
            <p className="stats-legend">
              <span className="stats-legend-tick" aria-hidden="true" />
              <span>
                Target {CONFIG.READY_TARGET}&nbsp;%. Weak area: the lowest rate among the domains
                under the target.
              </span>
            </p>
          </>
        ) : (
          <p className="hint">Your rate per domain appears after your first answers.</p>
        )}
      </section>
      {level === 3 && !catalog.fixedRound ? (
        <section className="stats-section">
          <Heading>
            Rate per <strong>task statement</strong>
          </Heading>
          <StatsHeatmap catalog={catalog} statements={stats.statements} />
        </section>
      ) : null}
      {level === 3 && !catalog.fixedRound ? (
        <div className="stats-history-pair">
          <section className="stats-section">
            <Heading>
              By <strong>question type</strong>
            </Heading>
            <StatsKinds catalog={catalog} />
          </section>
          <section className="stats-section">
            <Heading>
              <strong>Glossary</strong> progress
            </Heading>
            <StatsGlossary />
          </section>
        </div>
      ) : null}
      <div className="stats-history-pair">
        <section className="stats-section">
          <Heading>
            Mock <strong>exams</strong>
          </Heading>
          <ExamList exams={stats.exams} catalog={catalog} />
        </section>
        {level === 3 && !catalog.fixedRound ? (
          <section className="stats-section">
            <Heading>
              <strong>Badges</strong>
            </Heading>
            <StatsBadges />
          </section>
        ) : null}
      </div>
    </>
  );
}

// A catalog besides the main one: a short summary, its full statistics one click away
function MoreCatalog({ catalog, stats }: { catalog: Catalog; stats: CatalogStats }) {
  const [isOpen, setIsOpen] = useState(false);
  const detailsId = `stats-more-${catalog.id}`;
  // a small catalog has one fixed round and no exam, so it can never meet the exam criteria
  const hasCriteria = !catalog.fixedRound;
  return (
    <article className="stats-more">
      <h3>{catalog.title}</h3>
      <p className="hint">{catalog.questions.length} questions · its own statistics</p>
      <dl className="stats-mini">
        <div>
          <dt>Last {CONFIG.LAST_ANSWERS_WINDOW} answers</dt>
          <dd>{percentText(stats.overall.recent.rate)}</dd>
        </div>
        <div>
          <dt>Questions seen</dt>
          <dd>
            {stats.coverage.seen} <small>/ {stats.coverage.total}</small>
          </dd>
        </div>
        {hasCriteria ? (
          <div>
            <dt>Criteria met</dt>
            <dd>
              {readyCriteriaMet(stats)} <small>/ {READY_CRITERIA_TOTAL}</small>
            </dd>
          </div>
        ) : null}
      </dl>
      {hasCriteria ? (
        <p className="hint">Criteria met are the readiness criteria at the top of this page.</p>
      ) : null}
      <button
        className="link-button"
        type="button"
        aria-expanded={isOpen}
        aria-controls={detailsId}
        onClick={() => setIsOpen((value) => !value)}
      >
        {isOpen ? "Hide statistics" : "Show statistics"}
      </button>
      {isOpen ? (
        <div id={detailsId}>
          <StatsDetails catalog={catalog} stats={stats} level={4} />
        </div>
      ) : null}
    </article>
  );
}

export function StatsScreen() {
  const { state, taskStatements } = useApp();
  // Catalogs made from another one share its statistics, so only the source catalogs are listed
  const entries = useMemo(
    () =>
      state.catalogs
        .filter((catalog) => !catalog.progressId)
        .map((catalog) => ({
          catalog,
          stats: computeStats(catalog, { allCatalogs: state.catalogs, taskStatements }),
        })),
    [state.catalogs, taskStatements],
  );
  // The first catalog is the main one, as on Home
  const [main, ...others] = entries;

  return (
    <section className="screen home-screen stats-screen">
      {main ? <StatsDeck stats={main.stats} /> : <h1 className="page-title">Stats</h1>}
      {main ? (
        <>
          <StatsPanel catalog={main.catalog} stats={main.stats} />
          <StatsDetails catalog={main.catalog} stats={main.stats} level={3} />
        </>
      ) : null}
      {others.length > 0 ? (
        <section className="stats-others" aria-labelledby="stats-others-title">
          <h2 id="stats-others-title">More catalogs</h2>
          {others.map(({ catalog, stats }) => (
            <MoreCatalog key={catalog.id} catalog={catalog} stats={stats} />
          ))}
        </section>
      ) : null}
      <ReportedQuestions />
    </section>
  );
}
