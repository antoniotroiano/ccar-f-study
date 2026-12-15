/* Stats: the finished exam simulations of a catalog as a short list. An exam bar carries a tick at the approximate
   pass line and its verdict comes first, because it is what the learner looks for. The weakest domain of an exam leads on to a round in it. */
import { EXAM } from "../config";
import { useApp } from "../context";
import { isExamPassed } from "../exam";
import { useStartRound } from "../hooks/use-start-round";
import { formatShortDate } from "../lib/format";
import { examDomainRates, weakestExamDomain } from "../stats-view";
import type { Catalog, ExamResult } from "../types";
import { StatsMeter } from "./StatsMeter";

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
  if (exams.length === 0) return <p className="hint">No mock exams yet.</p>;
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
