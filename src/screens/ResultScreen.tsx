/* Result of a finished learning round: score, domains, boxes, weak areas and the wrong answers to review.
   The round is already counted and saved when this page shows. */
import { useMemo } from "react";
import { DiagnosticCards } from "../components/DiagnosticCards";
import { ResultDomains } from "../components/ResultDomains";
import { ResultHero } from "../components/ResultHero";
import { ReviewList } from "../components/ReviewList";
import { CONFIG } from "../config";
import { useApp } from "../context";
import { useStartRound } from "../hooks/use-start-round";
import {
  domainResults,
  mistakesToPractise,
  roundDomainCounts,
  scrollToReview,
  weakAreasVerdict,
  learningLine,
  lowestDomain,
  confidenceLine,
  lowestDomainSentence,
} from "../result-actions";
import { diagnosticAdvice } from "../learning";
import { loadProgress } from "../storage";
import { computeStats } from "../stats";
import type { FinishedRound } from "../app-state";

function reviewHeading(count: number): string {
  if (count === 0) return "Review wrong answers";
  return `Review ${count} wrong ${count === 1 ? "answer" : "answers"}`;
}

function diagnosticSentence(startDomains: string[]): string | undefined {
  if (startDomains.length === 0) return undefined;
  return `Start with ${startDomains.join(" and ")}. Only a few questions per domain, so this is a rough guide.`;
}

function ResultBody({ finished }: { finished: FinishedRound }) {
  const { state, taskStatements, navigate } = useApp();
  const startRound = useStartRound();
  const { round, results, boxes } = finished;
  const isDiagnostic = round.mode === "diagnostic";
  const stats = useMemo(
    () => computeStats(round.catalog, { allCatalogs: state.catalogs, taskStatements }),
    [round.catalog, state.catalogs, taskStatements],
  );

  const domainRows = useMemo(
    () => domainResults(roundDomainCounts(results.perDomain)),
    [results.perDomain],
  );
  // the round is already saved, so its wrong answers are counted in box 1
  const mistakeCount = useMemo(
    () => mistakesToPractise(round.catalog, loadProgress(), taskStatements),
    [round.catalog, taskStatements],
  );
  const weakVerdict = weakAreasVerdict(stats);
  const boxText = learningLine(boxes);
  const confidenceText = confidenceLine(results.ratingCounts);
  // the diagnostic names its own start domains, so the head and the cards say the same thing
  const diagnosticStart = isDiagnostic ? diagnosticAdvice(results.perDomain).start : [];
  // The sentence and the filled button name the same next step: the diagnostic's first domain, else the lowest one
  const firstStart = isDiagnostic ? diagnosticStart[0]?.domain : lowestDomain(domainRows)?.domain;
  const heroSentence = isDiagnostic
    ? diagnosticSentence(diagnosticStart.map((item) => item.domain))
    : (lowestDomainSentence(domainRows, true) ??
      (results.wrong + results.guessed === 0
        ? "Every question was right. Try a timed exam or a scenario round next."
        : undefined));
  const practiseDomain = (domain: string) =>
    startRound(round.catalog, domain, state.settings.length, "mixed");

  return (
    <section className="screen result-screen">
      <ResultHero
        percent={results.percent}
        headline={isDiagnostic ? "Diagnostic complete" : "Round complete"}
        correct={results.correct}
        outOf={results.total}
        facts={[
          <span key="catalog">{round.catalog.title}</span>,
          <span key="wrong">
            <b>{results.wrong}</b> wrong
          </span>,
          ...(results.guessed
            ? [
                <span key="guessed">
                  <b>{results.guessed}</b> guessed (counts as not correct)
                </span>,
              ]
            : []),
        ]}
        say={heroSentence}
        onBack={() => navigate({ name: "home" })}
      >
        {firstStart ? (
          <button
            className="button"
            type="button"
            onClick={() => startRound(round.catalog, firstStart, state.settings.length, "mixed")}
          >
            Practice {firstStart}
          </button>
        ) : null}
        {isDiagnostic || mistakeCount === 0 ? null : (
          <button
            className={`button${firstStart ? " link" : ""}`}
            type="button"
            onClick={() => startRound(round.catalog, "all", state.settings.length, "mistakes")}
          >
            Practice my mistakes ({mistakeCount})
          </button>
        )}
        {isDiagnostic ? null : (
          <button
            className={`button${mistakeCount === 0 && !firstStart ? "" : " link"}`}
            type="button"
            onClick={() =>
              startRound(round.catalog, round.domainFilter, round.requestedLength, round.mode)
            }
          >
            Next round
          </button>
        )}
        <button
          className={`button${isDiagnostic && !firstStart ? "" : " link"}`}
          type="button"
          onClick={() => navigate({ name: "catalog", catalogId: round.catalog.id })}
        >
          Back to Practice
        </button>
        <button className="button link" type="button" onClick={() => navigate({ name: "stats" })}>
          See stats
        </button>
        {results.wrongQuestions.length === 0 ? null : (
          <button className="button link" type="button" onClick={scrollToReview}>
            Review {results.wrongQuestions.length} wrong
          </button>
        )}
      </ResultHero>
      <div className="two-col">
        <div className="result-start">
          {isDiagnostic ? null : (
            <>
              <h2>By domain</h2>
              <ResultDomains rows={domainRows} onPractice={practiseDomain} />
            </>
          )}
          {isDiagnostic ? (
            <>
              <h2>Where to start</h2>
              <DiagnosticCards
                perDomain={results.perDomain}
                onPractice={(domain) =>
                  startRound(round.catalog, domain, state.settings.length, "mixed")
                }
                onOpenPractice={() => navigate({ name: "catalog", catalogId: round.catalog.id })}
                showsIntro={diagnosticStart.length === 0}
              />
              <div className="button-row">
                <button
                  className="button secondary"
                  type="button"
                  onClick={() =>
                    startRound(round.catalog, "all", CONFIG.DIAGNOSTIC_QUESTIONS, "diagnostic")
                  }
                >
                  Take the diagnostic again
                </button>
              </div>
              <p className="hint result-saved-hint">
                This result is saved on the{" "}
                <button
                  className="link-button"
                  type="button"
                  onClick={() => navigate({ name: "diagnostic" })}
                >
                  Diagnostic page
                </button>
                .
              </p>
            </>
          ) : null}
        </div>
        <ReviewList
          className="result-review"
          catalog={round.catalog}
          entries={results.wrongQuestions}
          heading={reviewHeading}
          emptyText="No wrong answers. Well done!"
        />
        <div className="result-rest">
          <h2>This round</h2>
          {boxText ? <p>{boxText}</p> : null}
          {confidenceText ? <p className="hint">{confidenceText}</p> : null}
          {isDiagnostic ? null : (
            <>
              <h2>Below target</h2>
              {weakVerdict.kind === "weak" ? (
                <ul className="weak-list">
                  {weakVerdict.domains.map((item) => (
                    <li key={item.domain}>
                      <strong>{item.domain}</strong> · {item.recent.rate} % over your last{" "}
                      {item.recent.total} answers
                    </li>
                  ))}
                </ul>
              ) : weakVerdict.kind === "clear" ? (
                <p className="hint">No domain is below target right now.</p>
              ) : (
                <p className="hint">
                  Too few answers to rate a domain yet. A domain is rated after {CONFIG.MIN_ANSWERS}{" "}
                  recent answers.
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export function ResultScreen() {
  const { state, navigate } = useApp();
  if (state.finished) return <ResultBody finished={state.finished} />;
  return (
    <section className="screen">
      <h1 className="page-title">No result to show</h1>
      <div className="button-row">
        <button className="button" type="button" onClick={() => navigate({ name: "home" })}>
          Back to Home
        </button>
      </div>
    </section>
  );
}
