/* Practice: the task statements of the Exam Guide, grouped by domain. A row is one tap to practise that task
   statement; the study note is the second action. */
import { CONFIG, DOMAIN_NAMES, TASK_MIN_ANSWERS } from "../config";
import { groupStatementsByDomain, weakestStatement } from "../stats";
import type { StatementStats } from "../stats";
import { Icon } from "./Icon";
import { Bar, BelowTargetBadge, WeakBadge } from "./parts";

interface TaskListProps {
  statements: StatementStats[];
  hasNote: (taskId: string) => boolean;
  onPractice: (taskId: string) => void;
  onNote: (taskId: string) => void;
}

function rateText(item: StatementStats): string {
  const answers = `${item.allTime.total} ${item.allTime.total === 1 ? "answer" : "answers"}`;
  return item.hasData && item.allTime.rate !== null
    ? `${item.allTime.rate} % · ${answers}`
    : answers;
}

function TaskRow({
  item,
  isWeakest,
  hasNote,
  onPractice,
  onNote,
}: { item: StatementStats; isWeakest: boolean } & Omit<TaskListProps, "statements">) {
  return (
    <li className="task-row">
      <button
        className="task-main"
        type="button"
        aria-label={`Practice task statement ${item.id}: ${item.title}`}
        onClick={() => onPractice(item.id)}
      >
        <span className="task-head">
          <span className="task-id">{item.id}</span>
          <span className="task-title">{item.title}</span>
          {isWeakest ? <WeakBadge /> : item.isWeak ? <BelowTargetBadge /> : null}
        </span>
        {item.hasData && item.allTime.rate !== null ? (
          <Bar percent={item.allTime.rate} />
        ) : (
          <div className="bar" />
        )}
        <span className="task-facts">
          <span>{rateText(item)}</span>
          <span>
            {item.safe} of {item.questions} learned
          </span>
          <span className="task-go">
            Practice <Icon name="next" />
          </span>
        </span>
      </button>
      {hasNote(item.id) ? (
        <button
          className="button ghost task-note"
          type="button"
          title="Notes"
          aria-label={`Notes for task ${item.id}`}
          onClick={() => onNote(item.id)}
        >
          <Icon name="book" />
        </button>
      ) : null}
    </li>
  );
}

export function TaskList({ statements, hasNote, onPractice, onNote }: TaskListProps) {
  const groups = groupStatementsByDomain(statements);
  if (groups.length === 0) return null;
  const weakest = weakestStatement(statements);
  return (
    <details className="task-details panel">
      <summary>By task statement ({statements.length})</summary>
      <p className="hint">
        Your rate over all answers, shown from {TASK_MIN_ANSWERS} answers. Learned: answered right
        and rated Sure about {CONFIG.SAFE_BOX - 1} times in a row since the last mistake.
      </p>
      {groups.map((group) => (
        // The domain of the weakest task statement opens by itself, so its one red label is not missed
        <details
          className="task-group"
          key={group.domain}
          open={group.statements.some((item) => item === weakest)}
        >
          <summary>
            <span className="domain-name" data-domain={group.domain}>
              {group.domain}
            </span>
            <span className="task-group-name">{DOMAIN_NAMES[group.domain]}</span>
            <span className="task-group-count">
              {group.weakCount > 0 ? `${group.weakCount} below target · ` : ""}
              {group.statements.length}
            </span>
          </summary>
          <ul className="task-list">
            {group.statements.map((item) => (
              <TaskRow
                key={item.id}
                item={item}
                isWeakest={item === weakest}
                hasNote={hasNote}
                onPractice={onPractice}
                onNote={onNote}
              />
            ))}
          </ul>
        </details>
      ))}
    </details>
  );
}
