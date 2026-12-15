/* Stats: the heatmap of the 30 task statements. A cell opens a line below with the title, the rate and the way on to
   a round of that task statement and its study note. The weakest task statement is open from the start, so the way
   to practise it is there without a click. */
import { useState } from "react";
import { CONFIG, TASK_MIN_ANSWERS } from "../config";
import { useApp } from "../context";
import { LEARN } from "../data/learn";
import { TASK_PREFIX } from "../focus";
import { useStartRound } from "../hooks/use-start-round";
import { noteDomainOf } from "../search";
import type { StatementStats } from "../stats";
import { heatmapRows, weakestStatements } from "../stats-view";
import type { Catalog } from "../types";
import { HeatmapGrid } from "./HeatmapCells";

export function StatsHeatmap({
  catalog,
  statements,
}: {
  catalog: Catalog;
  statements: StatementStats[];
}) {
  const { state, navigate } = useApp();
  const startRound = useStartRound();
  const [selectedId, setSelectedId] = useState<string | null>(
    () => weakestStatements(statements, 1)[0]?.id ?? null,
  );
  const rows = heatmapRows(statements);
  if (rows.length === 0) return null;
  const selected = rows.flatMap((row) => row.cells).find((cell) => cell.id === selectedId);

  return (
    <div className="heat-card">
      <p className="hint">
        All answers, target {CONFIG.READY_TARGET}&nbsp;%. Choose a task statement.
      </p>
      <HeatmapGrid rows={rows} selectedId={selected?.id ?? null} onSelect={setSelectedId} />
      <p className="heat-legend">
        <span>
          <i className="heat-key" aria-hidden="true" />A stronger colour is a higher rate
        </span>
        <span>
          <i className="heat-key is-none" aria-hidden="true" />– fewer than {TASK_MIN_ANSWERS}{" "}
          answers
        </span>
        <span className="heat-below">▾ under {CONFIG.READY_TARGET}&nbsp;%</span>
      </p>
      {selected ? (
        <div className="heat-detail" role="status">
          <p>
            <strong>Task {selected.id}</strong>
            {selected.title ? ` · ${selected.title}` : ""}
          </p>
          <p className="hint">
            {selected.rate === null ? (
              `Too few answers yet (${selected.answers} of ${TASK_MIN_ANSWERS}).`
            ) : (
              <>
                <strong>{selected.rate}&nbsp;%</strong> over {selected.answers} answers
                {selected.state === "below" ? `, below the target of ${CONFIG.READY_TARGET} %` : ""}
              </>
            )}
          </p>
          <div className="heat-actions">
            <button
              className="link-button"
              type="button"
              onClick={() =>
                void startRound(catalog, TASK_PREFIX + selected.id, state.settings.length, "mixed")
              }
            >
              Practise
            </button>
            {noteDomainOf(selected.id, LEARN) ? (
              <button
                className="link-button"
                type="button"
                onClick={() => navigate({ name: "learn", taskId: selected.id })}
              >
                Note
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
