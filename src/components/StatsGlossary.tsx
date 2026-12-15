/* Stats: how far the learner is in the glossary. It stands apart from the exam figures on purpose: term answers are
   never counted in the history, the domain rates or the readiness. The numbers come from the boxes of the terms. */
import type { CSSProperties } from "react";
import { DOMAIN_NAMES } from "../config";
import { useApp } from "../context";
import { GLOSSARY } from "../data/glossary";
import { glossaryDomainProgress, glossaryProgress } from "../glossary";
import { loadProgress } from "../storage";
import { StatsMeter } from "./StatsMeter";

function percentOf(count: number, total: number): number {
  return total === 0 ? 0 : Math.round((count / total) * 100);
}

export function StatsGlossary() {
  const { navigate } = useApp();
  const progress = loadProgress();
  const total = glossaryProgress(GLOSSARY, progress);
  const rows = glossaryDomainProgress(GLOSSARY, progress);
  if (total.total === 0) return null;
  return (
    <div className="stats-glossary">
      <p className="stats-glossary-total">
        <strong>{total.seen}</strong> of {total.total} terms seen · <strong>{total.safe}</strong>{" "}
        safe
      </p>
      {total.seen === 0 ? (
        <p className="hint">No term practised yet. A term is safe from box 4 up.</p>
      ) : (
        <ul className="stats-glossary-rows">
          {rows.map((row) => (
            <li
              key={row.domain}
              style={{ "--domain": `var(--d${row.domain.slice(1)})` } as CSSProperties}
            >
              <span className="stats-glossary-code">{row.domain}</span>
              <span className="stats-glossary-name">{DOMAIN_NAMES[row.domain]}</span>
              <span className="stats-glossary-count">
                {row.seen} / {row.total} seen · {row.safe} safe
              </span>
              <StatsMeter
                percent={percentOf(row.seen, row.total)}
                label={`${row.seen} of ${row.total} terms seen, ${row.safe} safe`}
              />
            </li>
          ))}
        </ul>
      )}
      <button className="link-button" type="button" onClick={() => navigate({ name: "glossary" })}>
        Practise terms
      </button>
    </div>
  );
}
