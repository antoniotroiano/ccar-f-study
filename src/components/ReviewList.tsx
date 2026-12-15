/* The review of a result: a heading with the count, filter chips when they narrow the list, then one fold-out per
   question. The filter lives in the screen only; nothing is stored. */
import { useState } from "react";
import { filterReview, reviewChips, type ReviewEntry } from "../result-actions";
import type { Catalog } from "../types";
import { ReviewItem } from "./ReviewItem";

interface ReviewListProps {
  catalog: Catalog;
  entries: ReviewEntry[];
  heading: (count: number) => string;
  emptyText: string;
  className?: string;
}

export function ReviewList({ catalog, entries, heading, emptyText, className }: ReviewListProps) {
  const [filter, setFilter] = useState("all");
  const chips = reviewChips(entries);
  const shown = filterReview(entries, filter);

  return (
    <div id="review" className={className}>
      <h2>{heading(entries.length)}</h2>
      {entries.length === 0 ? <p className="notice">{emptyText}</p> : null}
      {chips.length > 1 ? (
        <div className="choice-group review-filter" role="group" aria-label="Filter the review">
          {chips.map((chip) => (
            <button
              key={chip.value}
              className="choice"
              type="button"
              aria-pressed={chip.value === filter}
              onClick={() => setFilter(chip.value)}
            >
              {chip.label} {chip.count}
            </button>
          ))}
        </div>
      ) : null}
      {filter === "all" ? null : (
        <p className="hint" role="status">
          Showing {shown.length} of {entries.length}
        </p>
      )}
      {shown.map((entry) => (
        <ReviewItem
          key={`${entry.question.id}-${entry.question.repeatNumber}`}
          catalog={catalog}
          question={entry.question}
          selected={entry.selected}
        />
      ))}
    </div>
  );
}
