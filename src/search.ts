/* Search over the study notes and the question explanations. It only reads: nothing is answered or saved.
   All words of the search text must appear (in any order, any case) in the same note or question. */
import { DOMAINS } from "./config";
import type { Domain } from "./config";
import { LEARN_EXTRA } from "./data/learn-extra";
import type { Catalog, Question, TopicExtras } from "./types";

export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_MAX_QUESTIONS = 30;

// Starting points for the empty search page; a test checks that each one finds a study note
export const SEARCH_EXAMPLES = ["prompt caching", "tool_choice", "MCP", "hooks"];

/* The parts of a study note that are searched. The full note type comes with the study notes in a later step. */
export interface SearchableTopic {
  id: string;
  title: string;
  points: string[];
  traps: { wrong: string; why: string }[];
  current?: string | null;
}

export type SearchableNotes = Partial<Record<Domain, { topics: SearchableTopic[] }>>;

export interface SearchResults {
  topics: { domain: Domain; id: string; title: string }[];
  questions: { catalog: Catalog; question: Question; isStemMatch: boolean }[];
  moreQuestions: number; // matches beyond the shown limit
}

// Domain of the study note for a task statement id ("3.2" -> "D3"), or null when there is no note
export function noteDomainOf(taskId: string, notes: SearchableNotes): Domain | null {
  const domain = `D${taskId.charAt(0)}` as Domain;
  const hasTopic = notes[domain]?.topics.some((topic) => topic.id === taskId);
  return hasTopic ? domain : null;
}

function extrasText(extras: TopicExtras | undefined): string {
  if (!extras) return "";
  const deepDive = (extras.deepDive?.sections ?? []).flatMap((section) => [
    section.heading,
    ...section.paragraphs,
  ]);
  const buildIt = extras.buildIt;
  const build = buildIt
    ? [
        buildIt.goal,
        ...buildIt.outcomes,
        ...buildIt.steps.flatMap((step) => [step.action, step.why, step.expected, step.hint]),
      ]
    : [];
  return [...deepDive, ...build].join(" ");
}

function noteText(topic: SearchableTopic, extras: Record<string, TopicExtras>): string {
  return [
    topic.title,
    ...topic.points,
    ...topic.traps.map((trap) => `${trap.wrong} ${trap.why}`),
    topic.current ?? "",
    extrasText(extras[topic.id]),
  ].join(" ");
}

function questionText(question: Question): string {
  return [question.question, question.explanation ?? "", ...question.optionExplanations].join(" ");
}

function searchWords(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

// Whether a question holds all words of the text (stem, explanations). A text that is too short matches everything,
// so the list of the Browse page does not empty while the first letter is typed.
export function questionMatches(question: Question, query: string): boolean {
  if (query.trim().length < SEARCH_MIN_LENGTH) return true;
  const lower = questionText(question).toLowerCase();
  return searchWords(query).every((word) => lower.includes(word));
}

// Returns null while the text is too short
export function searchContent(
  query: string,
  notes: SearchableNotes,
  catalogs: Catalog[],
  extras: Record<string, TopicExtras> = LEARN_EXTRA,
): SearchResults | null {
  if (query.trim().length < SEARCH_MIN_LENGTH) return null;
  const words = searchWords(query);
  const matches = (text: string) => {
    const lower = text.toLowerCase();
    return words.every((word) => lower.includes(word));
  };

  const topics: SearchResults["topics"] = [];
  for (const domain of DOMAINS) {
    for (const topic of notes[domain]?.topics ?? []) {
      if (matches(noteText(topic, extras)))
        topics.push({ domain, id: topic.id, title: topic.title });
    }
  }

  // catalogs made from another one hold the same question objects, so they are skipped
  const questions: SearchResults["questions"] = [];
  for (const catalog of catalogs) {
    if (catalog.progressId) continue;
    for (const question of catalog.questions) {
      if (!matches(questionText(question))) continue;
      // a hit found only through the explanation says so, otherwise it looks like a random question
      questions.push({ catalog, question, isStemMatch: matches(question.question) });
    }
  }
  return {
    topics,
    questions: questions.slice(0, SEARCH_MAX_QUESTIONS),
    moreQuestions: Math.max(0, questions.length - SEARCH_MAX_QUESTIONS),
  };
}
