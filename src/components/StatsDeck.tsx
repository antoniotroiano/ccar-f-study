/* Head of the Stats page: the dark deck of the page (like Home) with the title and how far the main catalog is
   from ready. The three conditions are named with their own numbers, so "1 of 3" is never a bare verdict, and the
   domains still missing are named in the first one. */
import { READY_CRITERIA_TOTAL, readyCriteriaMet } from "../home-focus";
import type { CatalogStats } from "../stats";
import { readyCriteria } from "../stats-view";

export function StatsDeck({ stats }: { stats: CatalogStats }) {
  return (
    <div className="home-deck stats-deck">
      <h1 className="home-title stats-title">
        Your <strong>progress</strong>
      </h1>
      <div className="stats-deck-body">
        <p className="stats-criteria-count">
          <span className="stats-criteria-figure">{readyCriteriaMet(stats)}</span>
          <span className="stats-criteria-of"> / {READY_CRITERIA_TOTAL}</span>
          <span> readiness criteria met</span>
        </p>
        <ul className="stats-criteria">
          {readyCriteria(stats).map((item) => (
            <li key={item.text}>
              <span className="sr-only">{item.isMet ? "Met: " : "Not met: "}</span>
              <strong>{item.figure}</strong> {item.text}
              {item.missing ? (
                <span className="stats-criteria-missing"> · Missing {item.missing}</span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
