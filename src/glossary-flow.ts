/* The glossary and the storage: the only place where a term answer is written. */
import { gradeTerm } from "./glossary";
import { loadProgress, saveProgress } from "./storage";

// Saves the first answer of a term. Returns false when the browser does not let the app store it.
export function recordTermAnswer(termId: string, knew: boolean, now: number = Date.now()): boolean {
  const progress = loadProgress();
  gradeTerm(progress, termId, knew, now);
  return saveProgress(progress);
}
