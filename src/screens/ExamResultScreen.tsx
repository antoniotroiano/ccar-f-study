/* Result of a submitted exam: score, pass threshold, notes on how comparable it is, pace, domains, review.
   The answers are already counted in the statistics when this page shows. */
import { ResultDomains } from "../components/ResultDomains";
import { ResultHero } from "../components/ResultHero";
import { ReviewList } from "../components/ReviewList";
import { EXAM } from "../config";
import { useApp } from "../context";
import { useStartRound } from "../hooks/use-start-round";
import { formatDuration } from "../lib/format";
import {
  domainResults,
  examHeadline,
  isPaceWorthShowing,
  lowestDomain,
  lowestDomainSentence,
  mistakesToPractise,
  passGapSentence,
  scrollToReview,
} from "../result-actions";
import { loadProgress } from "../storage";
import type { ExamScore } from "../types";

function PaceSummary({ score }: { score: ExamScore }) {
  const { pace } = score;
  const answered = score.total - score.unanswered;
  if (score.mode !== "timed" || !isPaceWorthShowing(pace, answered)) return null;
  const planSeconds = (EXAM.MINUTES * 60) / EXAM.QUESTIONS;
  const slowest = pace.slowest
    .map((item) => `question ${item.number} (${formatDuration(item.ms / 1000)})`)
    .join(", ");
  const marked =
    pace.markedCount > 0
      ? ` Marked questions took ${formatDuration(pace.markedMs / 1000)} (${pace.markedCount}).`
      : "";
  return (
    <p className="hint pace-summary">
      Pace: {formatDuration(pace.averageMs / 1000)} per question, the plan is{" "}
      {formatDuration(planSeconds)}. Slowest: {slowest}.{marked}
    </p>
  );
}

function reviewHeading(count: number): string {
  if (count === 0) return "Review wrong and unanswered questions";
  return `Review ${count} ${count === 1 ? "question" : "questions"}`;
}

function ModeNote({ mode }: { mode: ExamScore["mode"] }) {
  if (mode === "timed") return null;
  return (
    <p className="notice" role="status">
      {mode === "review"
        ? "Review mode: you saw every explanation as you went, so this result is not comparable with a timed exam."
        : "No time limit: this result is not comparable with a timed exam."}
    </p>
  );
}

export function ExamResultScreen() {
  const { state, navigate, taskStatements } = useApp();
  const startRound = useStartRound();
  const finished = state.finishedExam;
  if (!finished) {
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
  const { exam, score } = finished;
  const domainRows = domainResults(score.perDomain);
  // Below the pass line the sentence says "Start with Dn", so the filled button starts that domain
  const startDomain = score.isAbovePass ? undefined : lowestDomain(domainRows)?.domain;
  // the exam is already saved, so its wrong answers sit in box 1
  const mistakeCount = mistakesToPractise(exam.catalog, loadProgress(), taskStatements);

  return (
    <section className="screen result-screen">
      {score.timedOut ? (
        <p className="notice" role="status">
          Time ran out, so the exam was submitted automatically.
        </p>
      ) : null}
      <ResultHero
        percent={score.percent}
        headline={examHeadline(score.isAbovePass)}
        correct={score.correct}
        outOf={score.total}
        passMark={EXAM.PASS_PERCENT}
        facts={[
          <span key="catalog">{exam.catalog.title}</span>,
          <span key="wrong">
            <b>{score.wrong - score.unanswered}</b> wrong
          </span>,
          <span key="unanswered">
            <b>{score.unanswered}</b> not answered
          </span>,
          <span key="used">
            <b>{formatDuration(score.durationSeconds)}</b> used
          </span>,
        ]}
        say={[
          passGapSentence(score.correct, score.total, score.isAbovePass),
          lowestDomainSentence(domainRows, !score.isAbovePass),
        ]
          .filter(Boolean)
          .join(" ")}
        hint="Orientation only. The real exam passes at 720 of 1000 points on a scaled score, which is not the same as 72 % correct."
        onBack={() => navigate({ name: "home" })}
      >
        {startDomain ? (
          <button
            className="button"
            type="button"
            onClick={() => startRound(exam.catalog, startDomain, state.settings.length, "mixed")}
          >
            Practice {startDomain}
          </button>
        ) : null}
        {mistakeCount === 0 ? null : (
          <button
            className={`button${startDomain ? " link" : ""}`}
            type="button"
            onClick={() => startRound(exam.catalog, "all", state.settings.length, "mistakes")}
          >
            Practice my mistakes ({mistakeCount})
          </button>
        )}
        <button
          className={`button${mistakeCount === 0 && !startDomain ? "" : " link"}`}
          type="button"
          onClick={() => navigate({ name: "catalog", catalogId: exam.catalog.id })}
        >
          Back to Practice
        </button>
        <button className="button link" type="button" onClick={() => navigate({ name: "stats" })}>
          See stats
        </button>
        {score.wrongQuestions.length === 0 ? null : (
          <button className="button link" type="button" onClick={scrollToReview}>
            Review {score.wrongQuestions.length}
          </button>
        )}
      </ResultHero>
      <ModeNote mode={score.mode} />
      {score.wasPaused ? (
        <p className="notice" role="status">
          You paused this exam. The real exam cannot be paused, so compare this result with care.
        </p>
      ) : null}
      <div className="two-col">
        <div className="result-start">
          <h2>By domain</h2>
          <ResultDomains
            rows={domainRows}
            onPractice={(domain) =>
              startRound(exam.catalog, domain, state.settings.length, "mixed")
            }
          />
          <p className="hint">Wrong answers are now in box 1 of your learning progress.</p>
          <PaceSummary score={score} />
        </div>
        <ReviewList
          className="result-review"
          catalog={exam.catalog}
          entries={score.wrongQuestions}
          heading={reviewHeading}
          emptyText="No wrong answers. Well done!"
        />
      </div>
    </section>
  );
}
