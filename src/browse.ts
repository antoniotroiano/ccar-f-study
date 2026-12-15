/* What the Browse page shows: every question of the main catalog with its status, grouped by domain and task
   statement, narrowed by a filter and a search text. Nothing here is stored or answered. */
import { DOMAINS, type Domain } from "./config";
import { taskStatementOf, type TaskStatements } from "./focus";
import { questionMatches } from "./search";
import { dataId, isBookmarked, progressEntry } from "./storage";
import type { Catalog, ProgressMap, Question } from "./types";

export type BrowseFilter = "all" | "mistakes" | "starred" | Domain;

export const BROWSE_FILTERS: BrowseFilter[] = ["all", "mistakes", "starred", ...DOMAINS];

export interface BrowseItem {
  question: Question;
  taskId: string | null;
  box: number; // 0 = never answered
  isStarred: boolean;
}

export interface BrowseRow {
  item: BrowseItem;
  position: number; // 1-based, in the order shown
}

export interface BrowseTaskGroup {
  taskId: string | null; // null: questions without a known task statement
  rows: BrowseRow[];
}

export interface BrowseDomainGroup {
  domain: Domain;
  count: number;
  tasks: BrowseTaskGroup[];
}

export type BrowseStatus = { kind: "mistake" } | { kind: "box"; box: number } | { kind: "new" };

/* The catalog the page shows: the first built-in or imported catalog that holds its own questions. Catalogs made
   from another one share its questions, and a fixed round (the Exam Guide samples) is not put on show. */
export function browseCatalogOf(catalogs: Catalog[]): Catalog | null {
  return catalogs.find((catalog) => !catalog.progressId && !catalog.fixedRound) ?? null;
}

export function browseItems(
  catalog: Catalog,
  progress: ProgressMap,
  taskStatements: TaskStatements,
): BrowseItem[] {
  const key = dataId(catalog);
  return catalog.questions.map((question) => ({
    question,
    taskId: taskStatementOf(question, taskStatements),
    box: progressEntry(progress, key, question.id).box,
    isStarred: isBookmarked(progress, key, question.id),
  }));
}

export function browseStatus(item: BrowseItem): BrowseStatus {
  if (item.box === 1) return { kind: "mistake" };
  if (item.box > 1) return { kind: "box", box: item.box };
  return { kind: "new" };
}

function matchesFilter(item: BrowseItem, filter: BrowseFilter): boolean {
  switch (filter) {
    case "all":
      return true;
    case "mistakes":
      return item.box === 1;
    case "starred":
      return item.isStarred;
    default:
      return item.question.domain === filter;
  }
}

export function filterBrowse(
  items: BrowseItem[],
  filter: BrowseFilter,
  query: string,
): BrowseItem[] {
  return items.filter(
    (item) => matchesFilter(item, filter) && questionMatches(item.question, query),
  );
}

// The number on each chip: how many questions the filter holds, whatever the search text says
export function browseCounts(items: BrowseItem[]): Record<BrowseFilter, number> {
  const counts = {} as Record<BrowseFilter, number>;
  for (const filter of BROWSE_FILTERS) {
    counts[filter] = items.filter((item) => matchesFilter(item, filter)).length;
  }
  return counts;
}

function compareTasks(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a.localeCompare(b, "en", { numeric: true });
}

// Domains in exam order, task statements in order, questions in catalog order. The positions run through the whole list.
export function groupBrowse(items: BrowseItem[]): BrowseDomainGroup[] {
  let position = 0;
  const groups: BrowseDomainGroup[] = [];
  for (const domain of DOMAINS) {
    const own = items.filter((item) => item.question.domain === domain);
    if (own.length === 0) continue;
    const taskIds = [...new Set(own.map((item) => item.taskId))].sort(compareTasks);
    const tasks = taskIds.map((taskId) => ({
      taskId,
      rows: own
        .filter((item) => item.taskId === taskId)
        .map((item) => ({ item, position: ++position })),
    }));
    groups.push({ domain, count: own.length, tasks });
  }
  return groups;
}
