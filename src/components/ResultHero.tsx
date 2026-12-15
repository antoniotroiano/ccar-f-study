/* Head of a result page (round, diagnostic, exam): the back link and page title every secondary page has, then the
   score as a big numeral with its sentence, a thin bar (with the pass line for an exam) and the actions. No card, no rim, no
   glow. The colour of a domain is not used here: the score is not a domain. */
import type { ReactNode } from "react";
import { BackLink } from "./parts";

interface ResultHeroProps {
  percent: number;
  headline: string;
  correct: number;
  outOf: number;
  passMark?: number; // percent, only for an exam
  facts: ReactNode[]; // short facts under the bar, such as "27 wrong"
  say?: string;
  hint?: string;
  onBack: () => void;
  children: ReactNode; // the actions
}

export function ResultHero({
  percent,
  headline,
  correct,
  outOf,
  passMark,
  facts,
  say,
  hint,
  onBack,
  children,
}: ResultHeroProps) {
  const label = `Score ${percent} percent${passMark === undefined ? "" : `, pass line ${passMark} percent`}`;
  return (
    <header className="result-head">
      <BackLink label="Home" onClick={onBack} />
      <h1 className="page-title">
        <strong>Result</strong>
      </h1>
      <div className="result-hero">
        <div className="result-numeral" role="img" aria-label={label}>
          <span aria-hidden="true">
            {percent}
            <small>%</small>
          </span>
        </div>
        <h2 className="result-headline">{headline}</h2>
        <p className="result-figure">
          <span className="result-count">{correct}</span>{" "}
          <span className="result-of">/ {outOf} correct</span>
        </p>
        <div className="result-meter" aria-hidden="true">
          <i style={{ width: `${percent}%` }} />
          {passMark === undefined ? null : <u style={{ left: `${passMark}%` }} />}
        </div>
        {passMark === undefined ? null : (
          <div className="result-meter-label" aria-hidden="true">
            <span style={{ left: `${passMark}%` }}>Pass line {passMark} %</span>
          </div>
        )}
        <p className="result-facts">
          {facts.map((fact, index) => (
            <span key={index}>{fact}</span>
          ))}
        </p>
      </div>
      {say ? <p className="result-say">{say}</p> : null}
      {hint ? <p className="hint result-hint">{hint}</p> : null}
      <div className="result-actions">{children}</div>
    </header>
  );
}
