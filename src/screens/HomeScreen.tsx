/* Start page: one card per catalog with Practice, or Resume for a paused round */
import { useMemo, useState } from "react";
import { Bar } from "../components/parts";
import { useApp } from "../context";
import { examRemainingMs } from "../exam";
import { pausedExamOf } from "../exam-flow";
import { useCatalogActions } from "../hooks/use-catalog-actions";
import { useExamActions } from "../hooks/use-exam-actions";
import { examCountdown, formatDuration } from "../lib/format";
import { backupReminderText } from "../more-flow";
import { daysToExam } from "../lib/dates";
import { countCompleted, percent } from "../quiz";
import { pausedRoundOf } from "../round-flow";
import { CONFIG } from "../config";
import { canDiagnose, computeStats, isNewLearner, type CatalogStats } from "../stats";
import { clearRun, loadBackupInfo, loadHistory } from "../storage";
import type { Catalog, Exam, Round } from "../types";

interface CatalogEntry {
  catalog: Catalog;
  stats: CatalogStats;
  paused: Round | null;
  exam: Exam | null;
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

function ExamCounter({ days }: { days: number }) {
  const { figure, label } = examCountdown(days);
  return (
    <p className="exam-counter" role="status">
      {figure ? (
        <>
          <span className="exam-counter-figure">{figure}</span>{" "}
        </>
      ) : null}
      <span>{label}</span>
    </p>
  );
}

export function HomeScreen() {
  const { state, taskStatements, dispatch, navigate, confirm } = useApp();
  const examActions = useExamActions();
  const { removeCatalog } = useCatalogActions();
  const [version, setVersion] = useState(0); // raised after a paused round is discarded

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

  // A learner who has not started yet gets the diagnostic as the way in; later it is a quiet extra
  const diagnosable = entries.find(({ catalog, stats }) => canDiagnose(catalog, stats));
  const hasDiagnostic = diagnosable !== undefined;
  const canStartWithDiagnostic =
    diagnosable !== undefined &&
    isNewLearner(diagnosable.stats) &&
    !diagnosable.paused &&
    !diagnosable.exam;

  const [now] = useState(() => Date.now()); // the page is drawn again on every visit
  const days = daysToExam(state.settings.examDate, now);
  const [reminder] = useState(() =>
    backupReminderText({
      isEnabled: state.settings.backupReminder,
      lastExportAt: loadBackupInfo().lastExportAt,
      answerCount: loadHistory().length,
      now,
    }),
  );

  function openBackupSettings() {
    navigate({ name: "settings" });
    // The screen change scrolls to the top first, so scroll to the section afterwards
    window.setTimeout(
      () => document.getElementById("settings-data")?.scrollIntoView?.({ block: "start" }),
      0,
    );
  }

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

  async function removeImportedCatalog(catalog: Catalog) {
    if (await removeCatalog(catalog)) navigate({ name: "home" }, "Catalog removed.");
  }

  async function discard(catalog: Catalog) {
    const question = "Discard the paused round? Answers already given stay in your statistics.";
    if (!(await confirm(question, { confirmLabel: "Discard" }))) return;
    clearRun(catalog.id);
    setVersion((value) => value + 1);
  }

  return (
    <section className="screen">
      <div className="home-head">
        <div>
          <h1 className="home-title">
            CCAR-F <strong>Study</strong>
          </h1>
          <p className="home-subtitle">
            Learn in short rounds. Your progress is saved in this browser.
          </p>
          {canStartWithDiagnostic ? (
            <p className="home-subtitle">
              Not sure where to begin? {CONFIG.DIAGNOSTIC_QUESTIONS} questions across the domains
              show which ones to practise first.
            </p>
          ) : null}
          {days !== null ? (
            <ExamCounter days={days} />
          ) : (
            <button
              className="link-button"
              type="button"
              onClick={() => navigate({ name: "settings" })}
            >
              Set exam date
            </button>
          )}
        </div>
        <div className="home-buttons">
          {canStartWithDiagnostic ? (
            <button
              className="button"
              type="button"
              onClick={() => navigate({ name: "diagnostic" })}
            >
              Start with a Diagnostic
            </button>
          ) : null}
          {hasDiagnostic && !canStartWithDiagnostic ? (
            <button
              className="button secondary"
              type="button"
              onClick={() => navigate({ name: "diagnostic" })}
            >
              Diagnostic
            </button>
          ) : null}
        </div>
      </div>

      {reminder ? (
        <p className="backup-reminder">
          {reminder}.{" "}
          <button className="link-button" type="button" onClick={openBackupSettings}>
            Back up now
          </button>
        </p>
      ) : null}
      {state.notice ? (
        <p className="notice" role="status">
          {state.notice}
        </p>
      ) : null}
      <div className="catalog-list">
        {entries.length === 0 ? <p>No catalogs found.</p> : null}
        {entries.map(({ catalog, stats, paused, exam }, index) => (
          // The first catalog is the main one: it gets the card with the domain colours as its rim
          <article className={`catalog${index === 0 ? " catalog-hero" : ""}`} key={catalog.id}>
            <div className="catalog-head">
              <h2>
                {catalog.title}
                {catalog.imported ? (
                  <>
                    {" "}
                    <span className="tag-imported">Imported</span>
                  </>
                ) : null}
              </h2>
              <p className="catalog-meta">
                {catalog.questions.length} questions · {stats.coverage.seen} practiced
                {stats.weakDomains.length > 0 ? ` · ${stats.weakDomains.length} weak area(s)` : ""}
              </p>
            </div>
            <div className="catalog-body">
              <p className="catalog-description">{catalog.description}</p>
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
                    onClick={async () => {
                      if (await examActions.discard(catalog)) {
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
                      className={`button${exam || canStartWithDiagnostic ? " secondary" : ""}`}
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
                      onClick={() => removeImportedCatalog(catalog)}
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
