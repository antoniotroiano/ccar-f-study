import type { Catalog, Question } from "./types";

/* The focus of a round is one string: "all", a domain ("D1"), a scenario ("scenario:s3")
   or a task statement ("task:1.2"). */
export const SCENARIO_PREFIX = "scenario:";
export const TASK_PREFIX = "task:";

// Task statement ids with their titles, for example { "1.1": "Design agentic loops ..." }
export type TaskStatements = Record<string, string>;

// Task statement id ("1.2") of a question; the field taskStatement wins, the label "Task Statement 1.2"
// is the fallback (core catalog). Ids that are not in the list of task statements give null.
export function taskStatementOf(question: Question, taskStatements: TaskStatements): string | null {
  const fromLabel = /Task Statement (\d\.\d+)/.exec(question.source?.label ?? "")?.[1];
  const id = question.taskStatement || fromLabel;
  return id && id in taskStatements ? id : null;
}

export function matchesFilter(
  question: Question,
  filter: string,
  taskStatements: TaskStatements,
): boolean {
  if (filter === "all") return true;
  if (filter.startsWith(TASK_PREFIX)) {
    return taskStatementOf(question, taskStatements) === filter.slice(TASK_PREFIX.length);
  }
  if (filter.startsWith(SCENARIO_PREFIX)) {
    return question.scenario === filter.slice(SCENARIO_PREFIX.length);
  }
  return question.domain === filter;
}

// The built-in catalog with the most questions of a task statement (the core catalog), or null when none has any.
// Imported catalogs and catalogs made from another one are left out: their questions are not the exam ones.
export function catalogForTask(
  taskId: string,
  catalogs: Catalog[],
  taskStatements: TaskStatements,
): { catalog: Catalog; count: number } | null {
  let best: { catalog: Catalog; count: number } | null = null;
  for (const catalog of catalogs) {
    if (catalog.imported || catalog.progressId) continue;
    const count = catalog.questions.filter(
      (question) => taskStatementOf(question, taskStatements) === taskId,
    ).length;
    if (count > (best?.count ?? 0)) best = { catalog, count };
  }
  return best;
}
