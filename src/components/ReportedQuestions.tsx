/* Stats: the questions the learner reported, folded away because it is a chore and not a result. The section only
   appears once there is a report. The list can be downloaded and shared, so the questions can be checked against
   the sources. Each report names its domain and task statement and leads to the study note. */
import { useReducer, useState } from "react";
import { useApp } from "../context";
import { downloadText } from "../lib/download";
import { formatShortDate } from "../lib/format";
import { listReported, reportedFileContent, reportedFileName } from "../reported";
import type { ReportedQuestion } from "../reported";
import { loadFlags, removeFlag } from "../storage";

const REMOVE_QUESTION = "Remove this report? The question stays in the catalog.";

// "D3 · Task 3.2 · 14 Dec", or the id when the question left the catalog
function metaOf({ flag, question }: ReportedQuestion): string {
  const what = question
    ? [question.domain, question.taskStatement ? `Task ${question.taskStatement}` : null]
    : [flag.questionId];
  return [...what, formatShortDate(flag.t)].filter(Boolean).join(" · ");
}

export function ReportedQuestions() {
  const { state, navigate, confirm } = useApp();
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const [isOpen, setIsOpen] = useState(false);
  const list = listReported(loadFlags(), state.catalogs);
  if (list.length === 0) return null;

  async function remove(item: ReportedQuestion) {
    if (!(await confirm(REMOVE_QUESTION, { confirmLabel: "Remove" }))) return;
    removeFlag(item.flag.catalogId, item.flag.questionId);
    refresh();
  }

  return (
    <section className="stats-reported" aria-labelledby="stats-reported-title">
      <div className="stats-reported-head">
        <h2 id="stats-reported-title">Reported questions · {list.length}</h2>
        <button
          className="link-button"
          type="button"
          aria-expanded={isOpen}
          aria-controls="stats-reported-body"
          onClick={() => setIsOpen((value) => !value)}
        >
          {isOpen ? "Hide reported questions" : "Show reported questions"}
        </button>
      </div>
      {isOpen ? (
        <div id="stats-reported-body">
          <p className="hint">
            Download the list and share it, so that these questions can be checked against the
            sources.
          </p>
          <div className="button-row">
            <button
              className="button secondary"
              type="button"
              onClick={() => downloadText(reportedFileName(Date.now()), reportedFileContent(list))}
            >
              Download list
            </button>
          </div>
          <ul className="reported-list">
            {list.map((item) => {
              const { flag, question } = item;
              const taskId = question?.taskStatement;
              return (
                <li className="reported-item" key={`${flag.catalogId}::${flag.questionId}`}>
                  <p className="reported-meta">
                    <strong>{metaOf(item)}</strong>
                  </p>
                  {question ? (
                    <p className="reported-question">{question.question}</p>
                  ) : (
                    <p className="hint">This question is no longer in the catalog.</p>
                  )}
                  {flag.note ? <p className="reported-note">{flag.note}</p> : null}
                  <div className="reported-actions">
                    {taskId ? (
                      <button
                        className="link-button"
                        type="button"
                        onClick={() => navigate({ name: "learn", taskId })}
                      >
                        Notes for task {taskId}
                      </button>
                    ) : null}
                    <button className="link-button" type="button" onClick={() => void remove(item)}>
                      Remove report
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
