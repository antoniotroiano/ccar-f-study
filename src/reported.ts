/* Questions the learner reported as possibly wrong, and the file they can share to have them checked */
import type { Catalog, FlagEntry, Question } from "./types";

export interface ReportedQuestion {
  flag: FlagEntry;
  question: Question | null; // null when the question left the catalog
}

// Newest report first
export function listReported(
  flags: Record<string, FlagEntry>,
  catalogs: Catalog[],
): ReportedQuestion[] {
  return Object.values(flags)
    .map((flag) => ({
      flag,
      question:
        catalogs
          .find((catalog) => catalog.id === flag.catalogId)
          ?.questions.find((item) => item.id === flag.questionId) ?? null,
    }))
    .sort((a, b) => b.flag.t - a.flag.t);
}

// Enough context to re-check each reported question against the sources
export function reportedFileContent(list: ReportedQuestion[]): string {
  return JSON.stringify(
    list.map(({ flag, question }) => ({
      catalogId: flag.catalogId,
      questionId: flag.questionId,
      reportedAt: new Date(flag.t).toISOString(),
      note: flag.note,
      question: question ? question.question : null,
    })),
    null,
    2,
  );
}

export function reportedFileName(now: number): string {
  return `reported-questions-${new Date(now).toISOString().slice(0, 10)}.json`;
}
