/* The practice question inside a study note: which questions belong to a task statement and which one comes next.
   Nothing is answered or stored here. */
import { catalogForTask, taskStatementOf, type TaskStatements } from "./focus";
import type { Catalog, Question } from "./types";

export interface TopicQuestions {
  catalog: Catalog;
  questions: Question[];
}

// The questions of a task statement in the catalog that has the most of them, or null when there are none
export function questionsForTask(
  taskId: string,
  catalogs: Catalog[],
  taskStatements: TaskStatements,
): TopicQuestions | null {
  const found = catalogForTask(taskId, catalogs, taskStatements);
  if (!found) return null;
  const questions = found.catalog.questions.filter(
    (question) => taskStatementOf(question, taskStatements) === taskId,
  );
  return { catalog: found.catalog, questions };
}

// A random question that is not the current one (when there is another); null for an empty list
export function pickQuestion(
  questions: Question[],
  currentId: string | null,
  random: () => number = Math.random,
): Question | null {
  const candidates = questions.filter((question) => question.id !== currentId);
  const pool = candidates.length > 0 ? candidates : questions;
  return pool[Math.floor(random() * pool.length)] ?? null;
}
