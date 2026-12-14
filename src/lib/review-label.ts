/* The one line under an explanation that says how well a question was checked. It claims a review only
   when there is an entry with a valid date. */
import type { QuestionReview } from "../types";
import { isValidDateString } from "./dates";

export const NOT_CHECKED_LABEL = "Not independently checked yet";

export function reviewLabel(
  review: QuestionReview | undefined,
  formatDate: (isoDate: string) => string,
): string {
  if (!review || !isValidDateString(review.at)) return NOT_CHECKED_LABEL;
  const date = formatDate(review.at);
  if (!date) return NOT_CHECKED_LABEL;
  return `Second AI review of ${date}: no objections`;
}
