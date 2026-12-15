/* The cells of the heatmap: one row per domain, one cell per task statement. Colour is the domain colour and only its
   strength follows the rate, so the number and the mark below the target say the rest. Used large on the Stats page
   and small (no numbers, not interactive) on Home. */
import type { CSSProperties } from "react";
import { heatCellLabel, type HeatRow } from "../stats-view";

const CELLS_PER_ROW = 7; // the most task statements a domain has, so every row has the same column width

function rowStyle(domain: string): CSSProperties {
  return { "--domain": `var(--d${domain.slice(1)})` } as CSSProperties;
}

export function HeatmapMini({ rows }: { rows: HeatRow[] }) {
  return (
    <div className="heat-mini" aria-hidden="true">
      {rows.map((row) => (
        <div key={row.domain} style={rowStyle(row.domain)}>
          <em>{row.domain}</em>
          <span className="heat-mini-cells">
            {row.cells.map((cell) => (
              <i
                key={cell.id}
                data-state={cell.state}
                style={{ "--s": cell.strength } as CSSProperties}
              />
            ))}
            {Array.from({ length: CELLS_PER_ROW - row.cells.length }, (_, index) => (
              <i key={`gap-${index}`} className="is-gap" />
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

export function HeatmapGrid({
  rows,
  selectedId,
  onSelect,
}: {
  rows: HeatRow[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const ids = rows.flatMap((row) => row.cells.map((cell) => cell.id));
  // One tab stop: the chosen cell, or the first one. The arrow keys move between the cells.
  const tabId = selectedId !== null && ids.includes(selectedId) ? selectedId : ids[0];

  function move(event: React.KeyboardEvent<HTMLElement>, rowIndex: number, cellIndex: number) {
    const step: Record<string, [number, number]> = {
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
    };
    const delta = step[event.key];
    if (!delta) return;
    event.preventDefault();
    const targetRow = rows[rowIndex + delta[0]];
    const target = targetRow?.cells[Math.min(cellIndex + delta[1], targetRow.cells.length - 1)];
    if (!target || (delta[0] === 0 && cellIndex + delta[1] < 0)) return;
    document.getElementById(`heat-${target.id}`)?.focus();
  }

  return (
    <div className="heat" role="group" aria-label="Rate per task statement">
      {rows.map((row, rowIndex) => (
        <div className="heat-row" key={row.domain} style={rowStyle(row.domain)}>
          <span className="heat-code">{row.domain}</span>
          <div className="heat-cells">
            {row.cells.map((cell, cellIndex) => (
              <button
                key={cell.id}
                id={`heat-${cell.id}`}
                className="heat-cell"
                type="button"
                data-state={cell.state}
                aria-pressed={cell.id === selectedId}
                aria-label={heatCellLabel(cell)}
                tabIndex={cell.id === tabId ? 0 : -1}
                style={{ "--s": cell.strength } as CSSProperties}
                onClick={() => onSelect(cell.id)}
                onKeyDown={(event) => move(event, rowIndex, cellIndex)}
              >
                <b>{cell.id}</b>
                <span>{cell.rate === null ? "–" : cell.rate}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
