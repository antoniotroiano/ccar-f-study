/* Statistics: ready indicator, rates per domain, recent rounds and exams of each source catalog,
   and the questions the learner reported */
import { useMemo, useReducer } from "react";
import { BackLink, Bar, WeakBadge } from "../components/parts";
import { CONFIG, DOMAINS, DOMAIN_NAMES, EXAM } from "../config";
import { useApp } from "../context";
import { isExamPassed } from "../exam";
import { downloadText } from "../lib/download";
import { formatTableRate, rateNote } from "../lib/format";
import { percent } from "../quiz";
import { listReported, reportedFileContent, reportedFileName } from "../reported";
import { computeStats, type CatalogStats, type Light } from "../stats";
import { loadFlags, removeFlag } from "../storage";
import type { Catalog, ExamResult } from "../types";

const LIGHT_LABELS: Record<Light, string> = {
  green: "On target",
  amber: "Close",
  red: "Below target",
  none: "Not enough data",
};

function dateText(time: number): string {
  const date = new Date(time);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString();
}

function Mark({ isOk }: { isOk: boolean }) {
  return <>{isOk ? "✓" : "✗"}</>;
}

function ReadyIndicator({ stats }: { stats: CatalogStats }) {
  const { ready } = stats;
  return (
    <div className={`ready ${ready.isReady ? "ready-yes" : "ready-no ready-hero"}`}>
      <h3>Ready indicator: {ready.isReady ? "green" : "not yet"}</h3>
      <div className="ready-body">
        <ul>
          <li>
            <Mark isOk={ready.allGreen} /> Every domain at {CONFIG.READY_TARGET} % or more over its
            last {CONFIG.LAST_ANSWERS_WINDOW} answers
          </li>
          <li>
            <Mark isOk={ready.coverageOk} /> At least {CONFIG.READY_COVERAGE} % of the questions
            answered once (now {stats.coverage.percent} %)
          </li>
          <li>
            <Mark isOk={ready.examsOk} /> Your last {EXAM.READY_EXAM_COUNT} timed exam simulations
            at {EXAM.PASS_PERCENT} % or more (approximate threshold)
          </li>
        </ul>
        <p className="hint">
          Orientation only, not a forecast. It is based on this app&apos;s questions. The real exam
          passes at 720 of 1000 points on a scaled score, which is not the same as{" "}
          {EXAM.PASS_PERCENT} % correct.
        </p>
      </div>
    </div>
  );
}

function examNote(entry: ExamResult): string {
  const domains = DOMAINS.flatMap((domain) => {
    const counts = entry.perDomain[domain];
    return counts ? [`${domain} ${percent(counts.correct, counts.total)} %`] : [];
  }).join(" · ");
  const threshold = isExamPassed(entry.correct, entry.total) ? " · above ≈" : " · below ≈";
  const mode =
    entry.mode === "untimed" ? " · no time limit" : entry.mode === "review" ? " · review mode" : "";
  return `${domains}${threshold}${EXAM.PASS_PERCENT} %${entry.timedOut ? " · time ran out" : ""}${mode}`;
}

function StatsSection({ catalog, stats }: { catalog: Catalog; stats: CatalogStats }) {
  return (
    <article className="stats-section">
      <h2>{catalog.title}</h2>
      <div className="stats-top">
        <div>
          <ReadyIndicator stats={stats} />
        </div>
        <div>
          <div className="stat-pair">
            <div className="stat">
              <span className="stat-value">
                {stats.overall.recent.total === 0 ? "–" : `${stats.overall.recent.rate} %`}
              </span>
              <span className="stat-label">Last {CONFIG.LAST_ANSWERS_WINDOW} answers</span>
            </div>
            <div className="stat">
              <span className="stat-value">
                {stats.overall.allTime.total === 0 ? "–" : `${stats.overall.allTime.rate} %`}
              </span>
              <span className="stat-label">All answers ({stats.overall.allTime.total})</span>
            </div>
          </div>
          <p className="coverage">
            <strong>Coverage:</strong> {stats.coverage.seen} of {stats.coverage.total} questions
            answered at least once
          </p>
          <Bar percent={stats.coverage.percent} />
        </div>
      </div>
      <div className="stats-blocks">
        <div className="stats-block">
          <h3>By domain</h3>
          <table className="stats-table">
            <thead>
              <tr>
                <th>Domain</th>
                <th>Last {CONFIG.LAST_ANSWERS_WINDOW}</th>
                <th>All</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {stats.domains.map((item) => (
                <tr key={item.domain}>
                  <th scope="row">
                    <span className="chip" data-domain={item.domain}>
                      {item.domain}
                    </span>
                    <span className="stats-domain-name">{DOMAIN_NAMES[item.domain]}</span>
                  </th>
                  <td title={rateNote(item.recent)}>{formatTableRate(item.recent)}</td>
                  <td title={rateNote(item.allTime)}>{formatTableRate(item.allTime)}</td>
                  <td>
                    <span className={`light light-${item.light}`}>
                      <span className="dot" />
                      {LIGHT_LABELS[item.light]}
                    </span>
                    {item.isWeak ? (
                      <>
                        {" "}
                        <WeakBadge />
                      </>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="stats-block">
          <h3>Recent rounds</h3>
          {stats.rounds.length === 0 ? (
            <p className="hint">No finished rounds yet.</p>
          ) : (
            <ul className="round-list">
              {stats.rounds.map((entry, index) => (
                <li key={`${entry.t}-${index}`}>
                  <span className="round-date">{dateText(entry.t)}</span>
                  <Bar percent={entry.percent} />
                  <span className="round-score">
                    {entry.correct}/{entry.length} · {entry.percent} %
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="stats-block">
          <h3>Exam simulations</h3>
          {stats.exams.length === 0 ? (
            <p className="hint">No exam simulations yet.</p>
          ) : (
            <ul className="round-list">
              {stats.exams.map((entry, index) => (
                <li key={`${entry.t}-${index}`}>
                  <span className="round-date">{dateText(entry.t)}</span>
                  <Bar percent={entry.percent} />
                  <span className="round-score">
                    {entry.correct}/{entry.total} · {entry.percent} %
                  </span>
                  <span className="exam-domains">{examNote(entry)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </article>
  );
}

function ReportedQuestions() {
  const { state } = useApp();
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const list = listReported(loadFlags(), state.catalogs);

  if (list.length === 0) {
    return (
      <>
        <h2>Reported questions</h2>
        <p className="hint">
          None yet. After answering a question, use &quot;Report a problem with this question&quot;
          when something seems off.
        </p>
      </>
    );
  }
  return (
    <>
      <h2>Reported questions</h2>
      <p className="hint">
        Download the list and share it, so that these questions can be checked against the sources.
      </p>
      <div className="button-row">
        <button
          className="button secondary"
          type="button"
          onClick={() => downloadText(reportedFileName(Date.now()), reportedFileContent(list))}
        >
          Download list
        </button>
      </div>
      <ul className="reported-list">
        {list.map(({ flag, question }) => (
          <li className="reported-item" key={`${flag.catalogId}::${flag.questionId}`}>
            <p className="reported-meta">
              <strong>{flag.questionId}</strong> · {dateText(flag.t)}
            </p>
            {question ? (
              <p className="reported-question">{question.question}</p>
            ) : (
              <p className="hint">This question is no longer in the catalog.</p>
            )}
            {flag.note ? <p className="reported-note">{flag.note}</p> : null}
            <button
              className="button ghost"
              type="button"
              onClick={() => {
                removeFlag(flag.catalogId, flag.questionId);
                refresh();
              }}
            >
              Remove report
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function StatsScreen() {
  const { state, taskStatements, navigate } = useApp();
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

  return (
    <section className="screen">
      <BackLink label="Home" onClick={() => navigate({ name: "home" })} />
      <h1 className="page-title">Statistics</h1>
      {entries.map(({ catalog, stats }) => (
        <StatsSection key={catalog.id} catalog={catalog} stats={stats} />
      ))}
      <ReportedQuestions />
    </section>
  );
}
