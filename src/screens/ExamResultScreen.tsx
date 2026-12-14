/* Result of a submitted exam: score, pass threshold, notes on how comparable it is, pace, domains, review.
   The answers are already counted in the statistics when this page shows. */
import { Bar, ScoreRing } from "../components/parts";
import { ReviewItem } from "../components/ReviewItem";
import { DOMAINS, EXAM } from "../config";
import { useApp } from "../context";
import { formatDuration } from "../lib/format";
import { percent } from "../quiz";
import type { ExamScore } from "../types";

function PaceSummary({ score }: { score: ExamScore }) {
  const { pace } = score;
  if (score.mode !== "timed" || pace.averageMs <= 0) return null;
  const planSeconds = (EXAM.MINUTES * 60) / EXAM.QUESTIONS;
  const slowest = pace.slowest
    .map((item) => `question ${item.number} (${formatDuration(item.ms / 1000)})`)
    .join(", ");
  return (
    <div className="pace-summary">
      <h2>Pace</h2>
      <p className="hint">
        Average {formatDuration(pace.averageMs / 1000)} per question, the plan is{" "}
        {formatDuration(planSeconds)}. Slowest: {slowest}.
        {pace.markedCount > 0
          ? ` Questions you marked took ${formatDuration(pace.markedMs / 1000)} in total (${pace.markedCount}).`
          : ""}{" "}
        Compare a close result with this: it shows whether time or knowledge was the problem.
      </p>
    </div>
  );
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
  const { state, navigate } = useApp();
  const finished = state.finishedExam;
  if (!finished) {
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
  const { exam, score } = finished;

  return (
    <section className="screen result-screen">
      {score.timedOut ? (
        <p className="notice" role="status">
          Time ran out, so the exam was submitted automatically.
        </p>
      ) : null}
      <div className="result-hero">
        <h1>Exam: {exam.catalog.title}</h1>
        <div className="result-hero-body">
          <div className="result-hero-summary">
            <ScoreRing percent={score.percent} />
            <p>
              {score.correct} of {score.total} correct
              <br />
              {score.unanswered} not answered · {formatDuration(score.durationSeconds)} used
            </p>
          </div>
          <div className="button-row">
            <button className="button" type="button" onClick={() => navigate({ name: "home" })}>
              Back to catalogs
            </button>
          </div>
        </div>
      </div>
      <div className={`ready ${score.isAbovePass ? "ready-yes" : "ready-no"}`}>
        <h3>
          {score.isAbovePass ? "Above" : "Below"} the approximate pass threshold of{" "}
          {EXAM.PASS_PERCENT} %
        </h3>
        <div className="ready-body">
          <p className="hint">
            Approximation only. The real exam passes at 720 of 1000 points on a scaled score, and
            the conversion from correct answers is not known.
          </p>
        </div>
      </div>
      <ModeNote mode={score.mode} />
      {score.wasPaused ? (
        <p className="notice" role="status">
          You paused this exam. The real exam cannot be paused, so compare this result with care.
        </p>
      ) : null}
      <PaceSummary score={score} />
      <div className="two-col">
        <div>
          <h2>By domain</h2>
          <ul className="domain-list">
            {DOMAINS.map((domain) => {
              const entry = score.perDomain[domain];
              if (!entry) return null;
              const rate = percent(entry.correct, entry.total);
              return (
                <li className="domain-row" key={domain}>
                  <span className="domain-name" data-domain={domain}>
                    {domain}
                  </span>
                  <Bar percent={rate} />
                  <span className="domain-score">
                    {entry.correct}/{entry.total} · {rate} %
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="hint">Wrong answers are now in box 1 of your learning progress.</p>
        </div>
        <div>
          <h2>Review wrong and unanswered questions</h2>
          {score.wrongQuestions.length === 0 ? (
            <p className="notice">No wrong answers. Well done!</p>
          ) : (
            score.wrongQuestions.map((item) => (
              <ReviewItem
                key={item.question.id}
                catalog={exam.catalog}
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
