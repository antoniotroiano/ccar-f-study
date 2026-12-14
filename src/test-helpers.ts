/* Builders for tests: small catalogs and rounds without the real question data. */
import { DOMAINS } from "./config";
import type { Domain } from "./config";
import type { TaskStatements } from "./focus";
import type { Catalog, HistoryEntry, Question } from "./types";

// Matcher for getByText when a sentence is split over several elements (a large number and its label).
// It finds the innermost element whose whole text matches, so parents of that element do not count twice.
export function wholeText(pattern: string | RegExp) {
  const matches = (element: Element | null) => {
    const text = element?.textContent ?? "";
    return typeof pattern === "string" ? text === pattern : pattern.test(text);
  };
  return (_content: string, element: Element | null) =>
    matches(element) && !Array.from(element?.children ?? []).some(matches);
}

export function makeQuestion(id: string, overrides: Partial<Question> = {}): Question {
  return {
    id,
    domain: "D1",
    question: `Question ${id}?`,
    options: ["option 0", "option 1", "option 2", "option 3"],
    correct: [0],
    optionExplanations: ["why 0", "why 1", "why 2", "why 3"],
    docs: [],
    ...overrides,
  };
}

export function makeCatalog(questions: Question[], overrides: Partial<Catalog> = {}): Catalog {
  return { id: "test", title: "Test", description: "", questions, ...overrides };
}

// perDomain questions per domain, domains D1 to D5, scenarios s1 to s6 handed out in turn
export function makeFullCatalog(perDomain = 22, overrides: Partial<Catalog> = {}): Catalog {
  const questions: Question[] = [];
  let counter = 0;
  for (const domain of DOMAINS) {
    for (let i = 0; i < perDomain; i++) {
      questions.push(
        makeQuestion(`${domain.toLowerCase()}-${i}`, {
          domain,
          scenario: `s${(counter++ % 6) + 1}`,
        }),
      );
    }
  }
  return makeCatalog(questions, overrides);
}

export const TEST_TASK_STATEMENTS: TaskStatements = {
  "1.1": "First statement",
  "1.2": "Second statement",
};

export function makeHistory(
  catalogId: string,
  domain: Domain,
  correctFlags: boolean[],
  startAt = 1,
): HistoryEntry[] {
  return correctFlags.map((correct, index) => ({
    t: startAt + index,
    catalogId,
    questionId: `${domain}-q${index}`,
    domain,
    correct,
    mode: "learn",
  }));
}
