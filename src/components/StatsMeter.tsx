/* A bar with a name for screen readers and an optional tick, used for the rates on the Stats page.
   The fill colour comes from the domain class of the parent (or ink without one). */
import type { CSSProperties } from "react";

export function StatsMeter({
  percent,
  label,
  mark,
}: {
  percent: number;
  label: string; // what the bar says in words, e.g. "65 percent, target 70"
  mark?: number; // position of the tick in percent: the target or the pass line
}) {
  return (
    <span
      className={`stats-meter${mark === undefined ? "" : " has-mark"}`}
      role="img"
      aria-label={label}
      style={mark === undefined ? undefined : ({ "--mark": `${mark}%` } as CSSProperties)}
    >
      <span className="stats-meter-fill" style={{ width: `${percent}%` }} />
    </span>
  );
}
