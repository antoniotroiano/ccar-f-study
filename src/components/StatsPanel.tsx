/* Main panel of the Stats page: the rate of the last answers with its trend, and the one sentence about what to do
   next (the weakest domain, or how to start). The note says what the numbers are not. */
import { CONFIG, EXAM } from "../config";
import { useApp } from "../context";
import { useStartRound } from "../hooks/use-start-round";
import type { CatalogStats } from "../stats";
import { firstTopicOf, focusSummary } from "../stats-view";
import type { Catalog } from "../types";
import { TrendLine } from "./TrendLine";

function percentText(rate: number | null): string {
  return rate === null ? "–" : String(rate);
}

export function StatsPanel({ catalog, stats }: { catalog: Catalog; stats: CatalogStats }) {
  const { state, navigate } = useApp();
  const startRound = useStartRound();
  const summary = focusSummary(stats);
  const { recent, allTime } = stats.overall;

  return (
    <article className="stats-panel">
      <h2 className="stats-panel-title">{catalog.title}</h2>
      <div className="stats-rates">
        {recent.total > 0 || allTime.total > 0 ? (
          <dl className="stats-figures">
            <div>
              <dt>Last {CONFIG.LAST_ANSWERS_WINDOW} answers</dt>
              <dd>
                <span className="stats-figure">{percentText(recent.rate)}</span>
                {recent.rate === null ? null : <span className="stats-figure-of">%</span>}
              </dd>
            </div>
            {allTime.total > 0 ? (
              <div>
                <dt>All time</dt>
                <dd>
                  <span className="stats-figure-small">{percentText(allTime.rate)}</span>
                  {allTime.rate === null ? null : <span className="stats-figure-of">%</span>}
                  <span className="stats-figure-note">
                    {allTime.total} answer{allTime.total === 1 ? "" : "s"}
                  </span>
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}
        <TrendLine trend={stats.trend} />
      </div>
      <div className="stats-next">
        {summary.kind === "weak" ? (
          <>
            <p>
              <strong>{summary.domain} is your weakest domain</strong> at {summary.rate} %,{" "}
              {summary.pointsBelow} point{summary.pointsBelow === 1 ? "" : "s"} under target.
            </p>
            <div className="button-row">
              <button
                className="button"
                type="button"
                onClick={() =>
                  void startRound(catalog, summary.domain, state.settings.length, "mixed")
                }
              >
                Practice {summary.domain}
              </button>
              <button
                className="link-button"
                type="button"
                onClick={() => navigate({ name: "learn", taskId: firstTopicOf(summary.domain) })}
              >
                Study notes {summary.domain}
              </button>
            </div>
          </>
        ) : null}
        {summary.kind === "steady" ? (
          <>
            <p>
              <strong>No weak area right now.</strong> Keep practising to hold your rates.
            </p>
            <div className="button-row">
              <button
                className="button"
                type="button"
                onClick={() => navigate({ name: "catalog", catalogId: catalog.id })}
              >
                Practice
              </button>
            </div>
          </>
        ) : null}
        {summary.kind === "empty" ? (
          <>
            <p>
              <strong>Nothing to measure yet.</strong> A first round shows where you stand.
            </p>
            <div className="button-row">
              <button
                className="button"
                type="button"
                onClick={() => navigate({ name: "catalog", catalogId: catalog.id })}
              >
                Start a round
              </button>
            </div>
          </>
        ) : null}
        <p className="hint">
          Orientation only, not a forecast. It is based on this app&apos;s questions. The real exam
          passes at 720 of 1000 points on a scaled score, which is not the same as{" "}
          {EXAM.PASS_PERCENT} % correct.
        </p>
      </div>
    </article>
  );
}
