/* Diagnostic page: the saved last result per catalog, or the offer to take it */
import { useMemo } from "react";
import { DiagnosticCards } from "../components/DiagnosticCards";
import { BackLink } from "../components/parts";
import { CONFIG } from "../config";
import { useApp } from "../context";
import { useStartRound } from "../hooks/use-start-round";
import { formatCheckedDate } from "../lib/format";
import { canDiagnose, computeStats } from "../stats";
import { loadDiagnostics } from "../storage";

export function DiagnosticScreen() {
  const { state, taskStatements, navigate } = useApp();
  const startRound = useStartRound();
  const entries = useMemo(() => {
    const saved = loadDiagnostics();
    return state.catalogs
      .filter((catalog) =>
        canDiagnose(
          catalog,
          computeStats(catalog, { allCatalogs: state.catalogs, taskStatements }),
        ),
      )
      .map((catalog) => ({ catalog, result: saved[catalog.id] }));
  }, [state.catalogs, taskStatements]);

  return (
    <section className="screen">
      <BackLink label="Catalogs" onClick={() => navigate({ name: "home" })} />
      <h1 className="page-title">Diagnostic</h1>
      {entries.length === 0 ? <p>No catalog with several domains found.</p> : null}
      {entries.map(({ catalog, result }) => (
        <section key={catalog.id}>
          {entries.length > 1 ? <h2>{catalog.title}</h2> : null}
          {result ? (
            <>
              <p className="hint">
                Last taken on {formatCheckedDate(new Date(result.t).toISOString())}. It shows how
                you did then, not how you do now: practise, then take it again.
              </p>
              <DiagnosticCards
                perDomain={result.perDomain}
                onPractice={(domain) => startRound(catalog, domain, state.settings.length, "mixed")}
              />
            </>
          ) : (
            <p className="hint">
              Not sure where to start? {CONFIG.DIAGNOSTIC_QUESTIONS} questions across the domains
              show which ones to practise first. The result is saved here, and you can take it again
              at any time.
            </p>
          )}
          <div className="button-row">
            <button
              className={`button${result ? " secondary" : ""}`}
              type="button"
              onClick={() => startRound(catalog, "all", CONFIG.DIAGNOSTIC_QUESTIONS, "diagnostic")}
            >
              {result
                ? "Take the diagnostic again"
                : `Start diagnostic (${CONFIG.DIAGNOSTIC_QUESTIONS} questions)`}
            </button>
          </div>
        </section>
      ))}
    </section>
  );
}
