/* How far the learner is with the study notes. Nothing is stored: the numbers come from the answers in progress,
   because the app does not know whether a note was read. The page says "seen" (answered once, as on Home) and
   "complete" for it, never "read" or "covered". A topic is covered when every question of the task statement was answered at least once. */
import type { StatementStats } from "./stats";

export type TopicState = "new" | "started" | "covered";

export interface TopicStatus {
  state: TopicState;
  seen: number;
  questions: number;
}

export interface NotesProgress {
  topics: number;
  covered: number;
  seenQuestions: number;
  questions: number;
}

// A task statement without questions can never be covered, so it stays "new"
export function topicStatus(statement: StatementStats | undefined): TopicStatus {
  const seen = statement?.seen ?? 0;
  const questions = statement?.questions ?? 0;
  if (seen === 0) return { state: "new", seen, questions };
  return { state: seen >= questions ? "covered" : "started", seen, questions };
}

// The status of each topic of one domain (ids like "1.3") against the stats of the catalog that holds their questions
export function topicStatuses(
  topicIds: string[],
  statements: StatementStats[],
): Record<string, TopicStatus> {
  const byId = new Map(statements.map((statement) => [statement.id, statement]));
  return Object.fromEntries(topicIds.map((id) => [id, topicStatus(byId.get(id))]));
}

// Sums for the head of the page: covered topics and seen questions of the whole domain
export function notesProgress(topicIds: string[], statements: StatementStats[]): NotesProgress {
  const progress: NotesProgress = {
    topics: topicIds.length,
    covered: 0,
    seenQuestions: 0,
    questions: 0,
  };
  for (const status of Object.values(topicStatuses(topicIds, statements))) {
    if (status.state === "covered") progress.covered += 1;
    progress.seenQuestions += status.seen;
    progress.questions += status.questions;
  }
  return progress;
}

// "New", "3 of 6 seen" or "All seen" (the number of questions is shown next to it)
export function statusLabel(status: TopicStatus): string {
  if (status.state === "covered") return "All seen";
  if (status.state === "started") return `${status.seen} of ${status.questions} seen`;
  return "New";
}
