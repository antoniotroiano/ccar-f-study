/* Home, wide screens only: where the learner stands. The three conditions of the ready indicator, the heatmap in
   small and the way to the full map. It shows data that the Stats page has too, so a phone does without it. */
import { useApp } from "../context";
import type { CatalogStats } from "../stats";
import { heatmapRows, readyCriteria } from "../stats-view";
import { HeatmapMini } from "./HeatmapCells";

export function HomeStand({ stats }: { stats: CatalogStats }) {
  const { navigate } = useApp();
  const rows = heatmapRows(stats.statements);
  return (
    <aside className="home-stand" aria-labelledby="home-stand-title">
      <h2 id="home-stand-title">
        Where you <strong>stand</strong>
      </h2>
      <ul className="stand-list">
        {readyCriteria(stats).map((item) => (
          <li key={item.text} data-met={item.isMet}>
            <span className="stand-mark" aria-hidden="true">
              {item.isMet ? "✓" : "○"}
            </span>
            <span>
              <strong>{item.figure}</strong> {item.text}
              {item.missing ? <small className="hint"> Open: {item.missing}</small> : null}
              <span className="sr-only">{item.isMet ? " (met)" : " (not met yet)"}</span>
            </span>
          </li>
        ))}
      </ul>
      {rows.length > 0 ? <HeatmapMini rows={rows} /> : null}
      <button className="link-button" type="button" onClick={() => navigate({ name: "stats" })}>
        Full map on Stats
      </button>
      <p className="hint">A guide based on this app’s questions, no promise for the real exam.</p>
    </aside>
  );
}
