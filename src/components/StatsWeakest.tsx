/* Stats: the task statements with the lowest rate, so the learner sees where the next round pays most. Each row
   leads on to a round of that task statement and to its study note. Only shown for a catalog with exam rounds. */
import type { CSSProperties } from "react";
import { CONFIG, TASK_MIN_ANSWERS } from "../config";
import { useApp } from "../context";
import { LEARN } from "../data/learn";
import { TASK_PREFIX } from "../focus";
import { useStartRound } from "../hooks/use-start-round";
import { noteDomainOf } from "../search";
import type { StatementStats } from "../stats";
import { weakestStatementsView } from "../stats-view";
import type { Catalog } from "../types";
import { StatsMeter } from "./StatsMeter";

export function StatsWeakest({
  catalog,
  statements,
}: {
  catalog: Catalog;
  statements: StatementStats[];
}) {
  const { state, navigate } = useApp();
  const startRound = useStartRound();
  const view = weakestStatementsView(statements);

  if (view.kind === "too-few") {
    return (
      <p className="hint">
        Too few answers to rank task statements yet. A task statement needs {TASK_MIN_ANSWERS}{" "}
        answers.
      </p>
    );
  }
  if (view.kind === "none-weak") {
    return <p className="hint">No task statement is under {CONFIG.WEAK_THRESHOLD} % right now.</p>;
  }
  return (
    <ol className="stats-weakest">
      {view.statements.map((item) => {
        const domain = `D${item.id.split(".")[0]}`;
        const rate = item.allTime.rate ?? 0;
        return (
          <li
            key={item.id}
            className="stats-weakest-item"
            style={{ "--domain": `var(--d${item.id.split(".")[0]})` } as CSSProperties}
          >
            <span className="stats-weakest-code">{domain}</span>
            <span className="stats-weakest-title">
              <strong>Task {item.id}</strong>
              {item.title ? ` · ${item.title}` : ""}
            </span>
            <span className="stats-weakest-rate">{rate} %</span>
            <StatsMeter
              percent={rate}
              label={`${rate} percent over ${item.allTime.total} answers, target ${CONFIG.READY_TARGET}`}
              mark={CONFIG.READY_TARGET}
            />
            <span className="stats-weakest-count">{item.allTime.total} answers</span>
            <span className="stats-weakest-actions">
              <button
                className="link-button"
                type="button"
                onClick={() =>
                  void startRound(catalog, TASK_PREFIX + item.id, state.settings.length, "mixed")
                }
              >
                Practise
              </button>
              {noteDomainOf(item.id, LEARN) ? (
                <button
                  className="link-button"
                  type="button"
                  onClick={() => navigate({ name: "learn", taskId: item.id })}
                >
                  Note
                </button>
              ) : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
