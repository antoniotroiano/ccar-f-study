/* The list of the Browse page: one fold per domain, a heading per task statement, one row per question.
   A row opens in place on a phone. Where the question has its own pane (wide screens) the row only picks it. */
import { DOMAIN_NAMES } from "../config";
import { browseStatus, type BrowseDomainGroup, type BrowseItem } from "../browse";
import type { Catalog } from "../types";
import { BrowseQuestion } from "./BrowseQuestion";
import { Icon } from "./Icon";

export function StatusText({ item }: { item: BrowseItem }) {
  const status = browseStatus(item);
  return (
    <>
      {status.kind === "mistake" ? (
        <span className="browse-status">
          <span aria-hidden="true">✕</span> In box 1
        </span>
      ) : null}
      {status.kind === "box" ? <span>Box {status.box}</span> : null}
      {status.kind === "new" ? <span>New</span> : null}
      {item.isStarred ? (
        <span className="browse-status">
          <span aria-hidden="true">★</span> Starred
        </span>
      ) : null}
    </>
  );
}

interface BrowseListProps {
  catalog: Catalog;
  groups: BrowseDomainGroup[];
  taskTitles: Record<string, string>;
  openId: string | null;
  hasPane: boolean;
  onOpen: (questionId: string | null) => void;
  onStarChange: () => void;
}

export function BrowseList({
  catalog,
  groups,
  taskTitles,
  openId,
  hasPane,
  onOpen,
  onStarChange,
}: BrowseListProps) {
  return (
    <>
      {groups.map((group) => (
        <details key={group.domain} className="browse-domain" data-domain={group.domain} open>
          <summary>
            <span className="browse-code">{group.domain}</span>
            <span className="browse-domain-name">{DOMAIN_NAMES[group.domain]}</span>
            <span className="browse-count">{group.count}</span>
            <Icon name="down" />
          </summary>
          {group.tasks.map((task) => (
            <section
              key={task.taskId ?? "other"}
              aria-label={task.taskId ? `Task ${task.taskId}` : "Other"}
            >
              <h3 className="browse-task">
                {task.taskId ? `Task ${task.taskId}` : "Other"}
                {task.taskId && taskTitles[task.taskId] ? ` · ${taskTitles[task.taskId]}` : ""}
              </h3>
              <ul className="browse-rows">
                {task.rows.map(({ item, position }) => {
                  const id = item.question.id;
                  const isOpen = openId === id;
                  return (
                    <li key={id}>
                      <button
                        className="browse-row"
                        type="button"
                        aria-expanded={hasPane ? undefined : isOpen}
                        aria-current={hasPane && isOpen ? "true" : undefined}
                        onClick={() => onOpen(hasPane || !isOpen ? id : null)}
                      >
                        <span className="browse-no">{position}</span>
                        <span className="browse-stem">{item.question.question}</span>
                        {hasPane ? <span /> : <Icon name="down" />}
                        <span className="browse-meta">
                          <StatusText item={item} />
                        </span>
                      </button>
                      {!hasPane && isOpen ? (
                        <div className="browse-body">
                          <BrowseQuestion
                            catalog={catalog}
                            question={item.question}
                            onStarChange={onStarChange}
                          />
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </details>
      ))}
    </>
  );
}
