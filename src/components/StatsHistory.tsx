/* Stats: the finished rounds and exam simulations of a catalog as two short lists. The rounds start with a summary
   and show the newest few. An exam bar carries a tick at the approximate pass line and its verdict comes first,
   because it is what the learner looks for. The weakest domain of an exam leads on to a round in it. */
import { useState } from "react";
import { CONFIG, EXAM } from "../config";
import { useApp } from "../context";
import { isExamPassed } from "../exam";
import { useStartRound } from "../hooks/use-start-round";
import { formatShortDate } from "../lib/format";
import { examDomainRates, roundsSummary, weakestExamDomain } from "../stats-view";
import type { Catalog, ExamResult, RoundRecord } from "../types";
import { StatsMeter } from "./StatsMeter";

function changeText(change: number | null): string {
  if (change === null || change === 0) return "";
  const points = Math.abs(change);
  return `, ${change > 0 ? "up" : "down"} ${points} point${points === 1 ? "" : "s"} on the rounds before`;
}

export function RoundList({ rounds }: { rounds: RoundRecord[] }) {
  const [isAllShown, setIsAllShown] = useState(false);
  if (rounds.length === 0) return <p className="hint">No finished rounds yet.</p>;
  const summary = roundsSummary(rounds, CONFIG.ROUNDS_FIRST_SHOWN);
  const canFold = rounds.length > CONFIG.ROUNDS_FIRST_SHOWN;
  const shown = isAllShown ? rounds : rounds.slice(0, CONFIG.ROUNDS_FIRST_SHOWN);
  return (
    <>
      {summary ? (
        <p className="stats-history-summary">
          Average <strong>{summary.average}&nbsp;%</strong> over the last {summary.count} rounds
          {changeText(summary.change)}
        </p>
      ) : null}
      <ul className="stats-history" id="stats-rounds">
        {shown.map((entry, index) => (
          <li key={`${entry.t}-${index}`}>
            <span className="stats-history-date">{formatShortDate(entry.t)}</span>
            <StatsMeter percent={entry.percent} label={`${entry.percent} percent correct`} />
            <span className="stats-history-score">
              {entry.correct}/{entry.length} · {entry.percent} %
            </span>
          </li>
        ))}
      </ul>
      {canFold ? (
        <button
          className="link-button"
          type="button"
          aria-expanded={isAllShown}
          aria-controls="stats-rounds"
          onClick={() => setIsAllShown((value) => !value)}
        >
          {isAllShown ? "Show fewer rounds" : `Show all ${rounds.length} rounds`}
        </button>
      ) : null}
    </>
  );
}

function examExtras(entry: ExamResult): string[] {
  const extras: string[] = [];
  if (entry.timedOut) extras.push("time ran out");
  if (entry.mode === "untimed") extras.push("no time limit");
  if (entry.mode === "review") extras.push("review mode");
  return extras;
}

function ExamDomains({ entry, catalog }: { entry: ExamResult; catalog: Catalog }) {
  const { state } = useApp();
  const startRound = useStartRound();
  const rates = examDomainRates(entry);
  const lowest = weakestExamDomain(entry);
  if (rates.length === 0) return null;
  return (
    <ul className="stats-exam-domains">
      {rates.map((item) => (
        <li key={item.domain} className={item.domain === lowest ? "is-lowest" : undefined}>
          {item.domain} <strong>{item.rate}&nbsp;%</strong>
          {item.domain === lowest ? (
            <>
              {" "}
              · lowest{" "}
              {catalog.fixedRound ? null : (
                <button
                  className="link-button"
                  type="button"
                  onClick={() =>
                    void startRound(catalog, item.domain, state.settings.length, "mixed")
                  }
                >
                  Practice {item.domain}
                </button>
              )}
            </>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function ExamList({ exams, catalog }: { exams: ExamResult[]; catalog: Catalog }) {
  if (exams.length === 0) return <p className="hint">No exam simulations yet.</p>;
  return (
    <ul className="stats-history">
      {exams.map((entry, index) => {
        const isPassed = isExamPassed(entry.correct, entry.total);
        return (
          <li key={`${entry.t}-${index}`}>
            <span className="stats-history-date">{formatShortDate(entry.t)}</span>
            <StatsMeter
              percent={entry.percent}
              label={`${entry.percent} percent correct, pass line about ${EXAM.PASS_PERCENT}`}
              mark={EXAM.PASS_PERCENT}
            />
            <span className="stats-history-score">
              {entry.correct}/{entry.total} · {entry.percent} %
            </span>
            <span className="stats-history-note">
              <strong>
                {isPassed ? "Above" : "Below"} ≈{EXAM.PASS_PERCENT} %
              </strong>
              {examExtras(entry).map((part) => ` · ${part}`)}
            </span>
            <ExamDomains entry={entry} catalog={catalog} />
          </li>
        );
      })}
    </ul>
  );
}
