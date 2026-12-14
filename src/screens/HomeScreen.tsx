/* Start page: one card per catalog with Practice, or Resume for a paused round */
import { Fragment, useMemo, useState } from "react";
import { HomeDomains } from "../components/HomeDomains";
import { Bar } from "../components/parts";
import { useApp } from "../context";
import { examRemainingMs } from "../exam";
import { pausedExamOf } from "../exam-flow";
import { useCatalogActions } from "../hooks/use-catalog-actions";
import { useExamActions } from "../hooks/use-exam-actions";
import { useStartRound } from "../hooks/use-start-round";
import { READY_CRITERIA_TOTAL, nextStep, readyCriteriaMet } from "../home-focus";
import type { NextStep } from "../home-focus";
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

const DIAGNOSTIC_HINT = `Not sure where to begin? ${CONFIG.DIAGNOSTIC_QUESTIONS} questions across the domains show which ones to practise first.`;

function labelOf(step: NextStep): string {
  if (step.kind === "diagnostic") return "Start with a Diagnostic";
  if (step.kind === "domain") return `Start a ${step.domain} round`;
  return "Practice";
}

function hintOf(step: NextStep): string {
  if (step.kind === "diagnostic") return DIAGNOSTIC_HINT;
  if (step.kind === "domain") return step.reason;
  return "Every domain has been seen. Pick a focus on the catalog page.";
}

// The big numbers of the main panel: questions seen and how many conditions of the ready indicator are met
function HomeFigures({ stats }: { stats: CatalogStats }) {
  return (
    <dl className="home-figures">
      <div>
        <dt>Seen</dt>
        <dd>
          <span className="home-figure">{stats.coverage.seen}</span>
          <span className="home-figure-of"> / {stats.coverage.total}</span>
        </dd>
      </div>
      <div>
        <dt>Ready criteria</dt>
        <dd>
          <span className="home-figure">{readyCriteriaMet(stats)}</span>
          <span className="home-figure-of"> / {READY_CRITERIA_TOTAL}</span>
        </dd>
      </div>
    </dl>
  );
}

export function HomeScreen() {
  const { state, taskStatements, dispatch, navigate, confirm } = useApp();
  const examActions = useExamActions();
  const startRound = useStartRound();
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

  function openSettingsSection(sectionId: string) {
    navigate({ name: "settings" });
    // The screen change scrolls to the top first, so scroll to the section afterwards
    window.setTimeout(
      () => document.getElementById(sectionId)?.scrollIntoView?.({ block: "start" }),
      0,
    );
  }

  function runStep(catalog: Catalog, step: NextStep) {
    if (step.kind === "diagnostic") navigate({ name: "diagnostic" });
    else if (step.kind === "domain")
      void startRound(catalog, step.domain, state.settings.length, "mixed");
    else navigate({ name: "catalog", catalogId: catalog.id });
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
    <section className="screen home-screen">
      <div className="home-deck">
        <h1 className="home-title">
          CCAR-F <strong>Study</strong>
        </h1>
        <p className="home-subtitle">Short rounds, saved in this browser.</p>
        {days !== null ? (
          <ExamCounter days={days} />
        ) : (
          <button
            className="home-exam-chip"
            type="button"
            onClick={() => navigate({ name: "settings" })}
          >
            Set exam date
          </button>
        )}
      </div>

      <div className="catalog-list">
        {entries.length === 0 ? <p>No catalogs found.</p> : null}
        {entries.map(({ catalog, stats, paused, exam }, index) => {
          // The first catalog is the main one: its panel carries the figures, the next step and the domains
          const isMain = index === 0;
          const startsWithDiagnostic =
            canStartWithDiagnostic && diagnosable?.catalog.id === catalog.id;
          const step = nextStep(stats, startsWithDiagnostic);
          return (
            <Fragment key={catalog.id}>
              {index === 1 ? <h2 className="home-more-title">More catalogs</h2> : null}
              <article className={`catalog${isMain ? " home-panel" : ""}`}>
                <div className="catalog-main">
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
                      {stats.weakDomains.length > 0
                        ? ` · ${stats.weakDomains.length} weak area(s)`
                        : ""}
                    </p>
                  </div>
                  {isMain ? <HomeFigures stats={stats} /> : null}
                  <div className="catalog-body">
                    {isMain && !paused && !exam ? (
                      <p className="home-hint">{hintOf(step)}</p>
                    ) : null}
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
                        <button
                          className="button ghost"
                          type="button"
                          onClick={() => discard(catalog)}
                        >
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
                        {isMain && !paused && !exam ? (
                          <button
                            className="button"
                            type="button"
                            onClick={() => runStep(catalog, step)}
                          >
                            {labelOf(step)}
                          </button>
                        ) : null}
                        {paused ? null : (
                          <button
                            className={`button${isMain && !exam && step.kind !== "practice" ? " ghost" : exam || (isMain && startsWithDiagnostic) ? " secondary" : ""}`}
                            type="button"
                            onClick={() => navigate({ name: "catalog", catalogId: catalog.id })}
                          >
                            Practice
                          </button>
                        )}
                        {isMain && hasDiagnostic && !startsWithDiagnostic && !paused ? (
                          <button
                            className="button secondary"
                            type="button"
                            onClick={() => navigate({ name: "diagnostic" })}
                          >
                            Diagnostic
                          </button>
                        ) : null}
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
                    {isMain && hasDiagnostic && !startsWithDiagnostic && paused ? (
                      <div className="button-row">
                        <button
                          className="button secondary"
                          type="button"
                          onClick={() => navigate({ name: "diagnostic" })}
                        >
                          Diagnostic
                        </button>
                      </div>
                    ) : null}
                    {isMain ? null : <p className="catalog-description">{catalog.description}</p>}
                  </div>
                </div>
                {isMain ? <HomeDomains domains={stats.domains} /> : null}
                {isMain ? (
                  <p className="catalog-description home-description">{catalog.description}</p>
                ) : null}
              </article>
            </Fragment>
          );
        })}
        <button
          className="catalog-add"
          type="button"
          onClick={() => openSettingsSection("settings-catalogs")}
        >
          <span className="catalog-add-plus" aria-hidden="true">
            +
          </span>
          <span>Add a catalog</span>
        </button>
      </div>
      {reminder ? (
        <p className="backup-reminder">
          {reminder}.{" "}
          <button
            className="link-button"
            type="button"
            onClick={() => openSettingsSection("settings-data")}
          >
            Back up now
          </button>
        </p>
      ) : null}
      {state.notice ? (
        <p className="notice" role="status">
          {state.notice}
        </p>
      ) : null}
    </section>
  );
}
