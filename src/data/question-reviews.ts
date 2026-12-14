/* Which questions of the core catalog had a second AI review, and when. A question without an entry is
   "not independently checked yet". Never add an entry for a review that did not happen. */
import type { Catalog, QuestionReview } from "../types";

export const QUESTION_REVIEWS: Record<string, QuestionReview> = {};

export function reviewOf(catalog: Catalog, question: { id: string }): QuestionReview | undefined {
  if (catalog.imported) return undefined;
  return QUESTION_REVIEWS[question.id];
}
