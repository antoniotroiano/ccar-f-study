/* Diagnostic page: the saved last result per catalog, or the offer to take it */
import { useMemo, useState } from "react";
import { DiagnosticCards } from "../components/DiagnosticCards";
import { BackLink, Bar } from "../components/parts";
import { CONFIG } from "../config";
import { useApp } from "../context";
import { useResumeRound } from "../hooks/use-resume-round";
import { useStartRound } from "../hooks/use-start-round";
import { isDiagnosticStale } from "../learning";
import { formatAge, formatCheckedDate } from "../lib/format";
import { countCompleted, percent } from "../quiz";
import { pausedDiagnosticOf } from "../round-flow";
import { canDiagnose, computeStats } from "../stats";
import { loadDiagnostics } from "../storage";

export function DiagnosticScreen() {
  const { state, taskStatements, navigate } = useApp();
  const startRound = useStartRound();
  const resumeRound = useResumeRound();
  const [now] = useState(() => Date.now()); // the page is drawn again on every visit
  const entries = useMemo(() => {
    const saved = loadDiagnostics();
    return state.catalogs
      .filter((catalog) =>
        canDiagnose(
          catalog,
          computeStats(catalog, { allCatalogs: state.catalogs, taskStatements }),
        ),
      )
      .map((catalog) => ({
        catalog,
        result: saved[catalog.id],
        paused: pausedDiagnosticOf(catalog),
      }));
  }, [state.catalogs, taskStatements]);

  function openPractice(catalogId = state.catalogs[0]?.id) {
    navigate(catalogId ? { name: "catalog", catalogId } : { name: "home" });
  }

  return (
    <section className="screen diagnostic-screen">
      <header className="result-head">
        <div className="result-bar">
          <BackLink label="Home" onClick={() => navigate({ name: "home" })} />
          <h1>Diagnostic</h1>
        </div>
      </header>
      {entries.length === 0 ? (
        <p>
          A diagnostic needs a catalog with several domains, and none is available.{" "}
          <button className="link-button" type="button" onClick={() => openPractice()}>
            Pick a round on the Practice page
          </button>
        </p>
      ) : null}
      {entries.map(({ catalog, result, paused }) => {
        const isStale = result !== undefined && isDiagnosticStale(result.t, now);
        const startDiagnostic = (className: string, label: string) => (
          <button
            className={className}
            type="button"
            onClick={() => startRound(catalog, "all", CONFIG.DIAGNOSTIC_QUESTIONS, "diagnostic")}
          >
            {label}
          </button>
        );
        const replaceHint = (
          <p className="hint">
            Finishing replaces the saved result. You can pause the round and come back to it.
          </p>
        );
        const ResultHeading = entries.length > 1 ? "h3" : "h2";
        return (
          <section key={catalog.id}>
            {entries.length > 1 ? <h2>{catalog.title}</h2> : null}
            {paused ? (
              <div className="paused-run">
                <div className="paused-label">
                  <span>Paused diagnostic</span>
                  <span>
                    {countCompleted(paused)} of {paused.questions.length} done
                  </span>
                </div>
                <Bar percent={percent(countCompleted(paused), paused.questions.length)} />
                <div className="button-row">
                  <button className="button" type="button" onClick={() => resumeRound(catalog)}>
                    Resume diagnostic
                  </button>
                </div>
              </div>
            ) : null}
            {result ? (
              <>
                <p className="diagnostic-age">
                  <span className="diagnostic-age-when">Taken {formatAge(result.t, now)}</span>
                  <span className="diagnostic-age-date">
                    {formatCheckedDate(new Date(result.t).toISOString())}
                  </span>
                </p>
                <p className="hint">
                  It shows how you did then, not how you do now: practise, then take it again.
                </p>
                {isStale ? (
                  <div className="diagnostic-stale">
                    <p>
                      <strong>See where you stand now.</strong> This result is more than{" "}
                      {CONFIG.DIAGNOSTIC_STALE_DAYS} days old, so the advice below may no longer
                      fit.
                    </p>
                    <div className="button-row">
                      {startDiagnostic(
                        `button${paused ? " secondary" : ""}`,
                        "Take the diagnostic again",
                      )}
                    </div>
                    {replaceHint}
                  </div>
                ) : null}
                <ResultHeading>Where to start</ResultHeading>
                <DiagnosticCards
                  perDomain={result.perDomain}
                  onPractice={(domain) =>
                    startRound(catalog, domain, state.settings.length, "mixed")
                  }
                  leadAction
                  isStale={isStale}
                  onOpenPractice={() => openPractice(catalog.id)}
                />
              </>
            ) : (
              <p className="hint">
                Not sure where to start? {CONFIG.DIAGNOSTIC_QUESTIONS} questions across the domains
                show which ones to practise first. The result is saved here, you can take it again
                at any time, and you can pause the round and come back to it.
              </p>
            )}
            {isStale ? null : (
              <div className={`button-row${result ? "" : " diagnostic-start"}`}>
                {startDiagnostic(
                  `button${result || paused ? " secondary" : ""}`,
                  result
                    ? "Take the diagnostic again"
                    : `Start diagnostic (${CONFIG.DIAGNOSTIC_QUESTIONS} questions)`,
                )}
              </div>
            )}
            {result && !isStale ? replaceHint : null}
          </section>
        );
      })}
    </section>
  );
}
