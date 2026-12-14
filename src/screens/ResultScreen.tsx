/* Result of a finished learning round: score, domains, boxes, weak areas and the wrong answers to review.
   The round is already counted and saved when this page shows. */
import { useMemo } from "react";
import { DiagnosticCards } from "../components/DiagnosticCards";
import { Bar, ScoreRing, WeakBadge } from "../components/parts";
import { ReviewItem } from "../components/ReviewItem";
import { CONFIG, DOMAINS } from "../config";
import { useApp } from "../context";
import { useStartRound } from "../hooks/use-start-round";
import { percent } from "../quiz";
import { computeStats } from "../stats";
import type { FinishedRound } from "../app-state";
import type { Rating } from "../config";

const RATING_ORDER: { rating: Rating; label: string }[] = [
  { rating: "again", label: "Wrong" },
  { rating: "guessed", label: "Guessed" },
  { rating: "unsure", label: "Unsure" },
  { rating: "sure", label: "Sure" },
];

function ResultBody({ finished }: { finished: FinishedRound }) {
  const { state, taskStatements, navigate } = useApp();
  const startRound = useStartRound();
  const { round, results, boxes } = finished;
  const isDiagnostic = round.mode === "diagnostic";
  const stats = useMemo(
    () => computeStats(round.catalog, { allCatalogs: state.catalogs, taskStatements }),
    [round.catalog, state.catalogs, taskStatements],
  );

  return (
    <section className="screen result-screen">
      <div className="result-hero">
        <h1>{round.catalog.title}</h1>
        <div className="result-hero-body">
          <div className="result-hero-summary">
            <ScoreRing percent={results.percent} />
            <p>
              {results.correct} correct, {results.wrong} wrong
              {results.guessed ? `, ${results.guessed} guessed` : ""}
              <br />
              {results.total} questions
            </p>
          </div>
          <div className="button-row">
            {isDiagnostic ? null : (
              <button
                className="button"
                type="button"
                onClick={() =>
                  startRound(round.catalog, round.domainFilter, round.requestedLength, round.mode)
                }
              >
                Next round
              </button>
            )}
            <button
              className={`button${isDiagnostic ? "" : " secondary"}`}
              type="button"
              onClick={() => navigate({ name: "home" })}
            >
              Back to catalogs
            </button>
          </div>
        </div>
      </div>
      <div className="two-col">
        <div>
          <h2>By domain</h2>
          <ul className="domain-list">
            {DOMAINS.map((domain) => {
              const entry = results.perDomain[domain];
              if (!entry) return null;
              const total = entry.correct + entry.wrong;
              const score = percent(entry.correct, total);
              return (
                <li className="domain-row" key={domain}>
                  <span className="domain-name" data-domain={domain}>
                    {domain}
                  </span>
                  <Bar percent={score} />
                  <span className="domain-score">
                    {entry.correct}/{total} · {score} %
                  </span>
                </li>
              );
            })}
          </ul>
          {isDiagnostic ? (
            <>
              <h2>Where to start</h2>
              <DiagnosticCards
                perDomain={results.perDomain}
                onPractice={(domain) =>
                  startRound(round.catalog, domain, state.settings.length, "mixed")
                }
              />
              <div className="button-row">
                <button
                  className="button ghost"
                  type="button"
                  onClick={() =>
                    startRound(round.catalog, "all", CONFIG.DIAGNOSTIC_QUESTIONS, "diagnostic")
                  }
                >
                  Take the diagnostic again
                </button>
              </div>
              <p className="hint">This result is saved on the Diagnostic page.</p>
            </>
          ) : null}
          <h2>Where your questions are now</h2>
          <ul className="box-list">
            {Object.entries(boxes).map(([box, count]) => (
              <li className="box-chip" key={box}>
                <span className="box-name">Box {box}</span>
                <strong>{count}</strong>
              </li>
            ))}
          </ul>
          <p className="hint">
            Ratings this round:{" "}
            {RATING_ORDER.map(
              ({ rating, label }) => `${label} ${results.ratingCounts[rating]}`,
            ).join(" · ")}
          </p>
          <h2>Weak areas</h2>
          {stats.weakDomains.length > 0 ? (
            <ul className="weak-list">
              {stats.weakDomains.map((item) => (
                <li key={item.domain}>
                  <WeakBadge /> <strong>{item.domain}</strong> · {item.recent.rate} % over your last{" "}
                  {item.recent.total} answers
                </li>
              ))}
            </ul>
          ) : (
            <p className="hint">No weak areas right now.</p>
          )}
        </div>
        <div>
          <h2>Review wrong answers</h2>
          {results.wrongQuestions.length === 0 ? (
            <p className="notice">No wrong answers. Well done!</p>
          ) : (
            results.wrongQuestions.map((item) => (
              <ReviewItem
                key={`${item.question.id}-${item.question.repeatNumber}`}
                catalog={round.catalog}
                question={item.question}
                selected={item.selected}
              />
            ))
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
          Back to the start page
        </button>
      </div>
    </section>
  );
}
