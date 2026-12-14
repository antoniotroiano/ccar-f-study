/* Start page: one card per catalog with Practice, or Resume for a paused round */
import { useMemo, useState } from "react";
import { MoreSection } from "../components/MoreSection";
import { Bar } from "../components/parts";
import { useApp } from "../context";
import { examRemainingMs } from "../exam";
import { pausedExamOf } from "../exam-flow";
import { useExamActions } from "../hooks/use-exam-actions";
import { examCounterText, formatDuration } from "../lib/format";
import { daysToExam } from "../lib/dates";
import { removeImported, removeQuestion, type ImportReport } from "../more-flow";
import { countCompleted, percent } from "../quiz";
import { pausedRoundOf } from "../round-flow";
import { canDiagnose, computeStats, type CatalogStats } from "../stats";
import { clearRun, loadBackupInfo } from "../storage";
import { APP_VERSION } from "../version";
import type { Catalog, Exam, Round } from "../types";

const MAX_ERRORS_SHOWN = 12;
const MAX_WARNINGS_SHOWN = 6;

interface CatalogEntry {
  catalog: Catalog;
  stats: CatalogStats;
  paused: Round | null;
  exam: Exam | null;
}

function ReportBox({ report }: { report: ImportReport }) {
  const list = (items: string[], limit: number) => (
    <ul>
      {items.slice(0, limit).map((item) => (
        <li key={item}>{item}</li>
      ))}
      {items.length > limit ? <li>…and {items.length - limit} more.</li> : null}
    </ul>
  );
  const hasErrors = report.errors.length > 0;
  return (
    <div className={`import-report ${hasErrors ? "failed" : "done"}`} role="status">
      <strong>{report.title}</strong>
      {hasErrors ? (
        <>
          <p>Nothing was imported. Fix these problems and try again:</p>
          {list(report.errors, MAX_ERRORS_SHOWN)}
        </>
      ) : null}
      {report.warnings.length > 0 ? (
        <>
          <p>Details:</p>
          {list(report.warnings, MAX_WARNINGS_SHOWN)}
        </>
      ) : null}
    </div>
  );
}

function RunningExam({ exam, now }: { exam: Exam; now: number }) {
  const remaining = examRemainingMs(exam, now);
  return (
    <div className="paused-run exam-running">
      <div className="paused-label">
        <span>{exam.pausedAt === null ? "Exam in progress" : "Exam paused"}</span>
        <span>
          {Number.isFinite(remaining)
            ? `${formatDuration(remaining / 1000)} left`
            : "no time limit"}
        </span>
      </div>
    </div>
  );
}

export function HomeScreen() {
  const { state, taskStatements, dispatch, navigate } = useApp();
  const examActions = useExamActions();
  const [version, setVersion] = useState(0); // raised after a paused round is discarded
  const [report, setReport] = useState<ImportReport | null>(null);

  const entries = useMemo<CatalogEntry[]>(
    // Catalogs made from another one share its progress, so only the source catalogs are listed
    () =>
      state.catalogs
        .filter((catalog) => !catalog.progressId)
        .map((catalog) => ({
          catalog,
          stats: computeStats(catalog, { allCatalogs: state.catalogs, taskStatements }),
          paused: pausedRoundOf(catalog),
          exam: pausedExamOf(catalog),
        })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- version forces a new read of storage
    [state.catalogs, taskStatements, version],
  );

  const [now] = useState(() => Date.now()); // the page is drawn again on every visit
  const days = daysToExam(state.settings.examDate, now);

  function resume(catalog: Catalog) {
    const round = pausedRoundOf(catalog);
    if (!round) {
      clearRun(catalog.id);
      navigate(
        { name: "home" },
        "The paused round no longer matches the catalog and was discarded.",
      );
      return;
    }
    dispatch({ type: "startRound", round });
  }

  function removeCatalog(catalog: Catalog) {
    const hasBackup = loadBackupInfo().lastExportAt !== null;
    if (!window.confirm(removeQuestion(catalog, hasBackup))) return;
    dispatch({ type: "setCatalogs", catalogs: removeImported(catalog, state.catalogs) });
    setReport(null);
    navigate({ name: "home" }, "Catalog removed.");
  }

  function discard(catalog: Catalog) {
    if (
      !window.confirm("Discard the paused round? Answers already given stay in your statistics.")
    ) {
      return;
    }
    clearRun(catalog.id);
    setVersion((value) => value + 1);
  }

  return (
    <section className="screen">
      <div className="home-head">
        <div>
          <h1 className="home-title">CCAR-F Study</h1>
          <p className="home-subtitle">
            Learn in short rounds. Your progress is saved in this browser.
          </p>
          {days !== null ? (
            <p className="exam-counter" role="status">
              {examCounterText(days)}
            </p>
          ) : null}
        </div>
        <div className="home-buttons">
          <button
            className="button secondary home-quick-link"
            type="button"
            onClick={() => navigate({ name: "learn", taskId: null })}
          >
            Study notes
          </button>
          {entries.some(({ catalog, stats }) => canDiagnose(catalog, stats)) ? (
            <button
              className="button secondary"
              type="button"
              onClick={() => navigate({ name: "diagnostic" })}
            >
              Diagnostic
            </button>
          ) : null}
          <button
            className="button secondary home-quick-link"
            type="button"
            onClick={() => navigate({ name: "cards" })}
          >
            Flashcards
          </button>
          <button
            className="button secondary home-quick-link"
            type="button"
            onClick={() => navigate({ name: "stats" })}
          >
            Statistics
          </button>
        </div>
      </div>
      {report ? <ReportBox report={report} /> : null}
      {state.notice ? (
        <p className="notice" role="status">
          {state.notice}
        </p>
      ) : null}
      <div className="catalog-list">
        {entries.length === 0 ? <p>No catalogs found.</p> : null}
        {entries.map(({ catalog, stats, paused, exam }) => (
          <article className="catalog" key={catalog.id}>
            <h2>
              {catalog.title}
              {catalog.imported ? (
                <>
                  {" "}
                  <span className="tag-imported">Imported</span>
                </>
              ) : null}
            </h2>
            <p>{catalog.description}</p>
            <p className="catalog-meta">
              {catalog.questions.length} questions · {stats.coverage.seen} practiced
              {stats.weakDomains.length > 0 ? ` · ${stats.weakDomains.length} weak area(s)` : ""}
            </p>
            {paused ? (
              <div className="paused-run">
                <div className="paused-label">
                  <span>Paused round</span>
                  <span>
                    {countCompleted(paused)} of {paused.questions.length} done
                  </span>
                </div>
                <Bar percent={percent(countCompleted(paused), paused.questions.length)} />
              </div>
            ) : null}
            {paused ? (
              <div className="button-row">
                <button
                  className={`button${exam ? " secondary" : ""}`}
                  type="button"
                  onClick={() => resume(catalog)}
                >
                  Resume
                </button>
                <button
                  className="button secondary"
                  type="button"
                  onClick={() => navigate({ name: "catalog", catalogId: catalog.id })}
                >
                  New round
                </button>
                <button className="button ghost" type="button" onClick={() => discard(catalog)}>
                  Discard
                </button>
              </div>
            ) : null}
            {exam ? <RunningExam exam={exam} now={now} /> : null}
            {exam ? (
              <div className="button-row">
                <button
                  className="button"
                  type="button"
                  onClick={() => examActions.resume(catalog)}
                >
                  Resume exam
                </button>
                <button
                  className="button ghost"
                  type="button"
                  onClick={() => {
                    if (examActions.discard(catalog)) {
                      setVersion((value) => value + 1);
                      navigate({ name: "home" }, "Exam discarded.");
                    }
                  }}
                >
                  Discard exam
                </button>
              </div>
            ) : null}
            {!paused || catalog.imported ? (
              <div className="button-row">
                {paused ? null : (
                  <button
                    className={`button${exam ? " secondary" : ""}`}
                    type="button"
                    onClick={() => navigate({ name: "catalog", catalogId: catalog.id })}
                  >
                    Practice
                  </button>
                )}
                {catalog.imported ? (
                  <button
                    className="button ghost"
                    type="button"
                    onClick={() => removeCatalog(catalog)}
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            ) : null}
          </article>
        ))}
      </div>
      <MoreSection onReport={setReport} />
      <p className="app-version">CCAR-F Study · version {APP_VERSION}</p>
    </section>
  );
}
