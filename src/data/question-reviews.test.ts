import { describe, expect, it } from "vitest";
import { isValidDateString } from "../lib/dates";
import { CORE_CATALOG } from "./core";
import { QUESTION_REVIEWS, reviewOf } from "./question-reviews";

const coreIds = new Set(CORE_CATALOG.questions.map((question) => question.id));

describe("question reviews", () => {
  it("only names questions of the core catalog", () => {
    const unknown = Object.keys(QUESTION_REVIEWS).filter((id) => !coreIds.has(id));
    expect(unknown).toEqual([]);
  });

  it("uses real calendar dates", () => {
    const invalid = Object.entries(QUESTION_REVIEWS)
      .filter(([, review]) => !isValidDateString(review.at))
      .map(([id]) => id);
    expect(invalid).toEqual([]);
  });
});

describe("reviewOf", () => {
  const question = CORE_CATALOG.questions[0]!;

  it("finds the entry of a built-in question", () => {
    QUESTION_REVIEWS[question.id] = { at: "2026-12-14" };
    try {
      expect(reviewOf(CORE_CATALOG, question)).toEqual({ at: "2026-12-14" });
    } finally {
      delete QUESTION_REVIEWS[question.id];
    }
  });

  it("returns nothing for a question without an entry", () => {
    expect(reviewOf(CORE_CATALOG, { id: "does-not-exist" })).toBeUndefined();
  });

  it("returns nothing for an imported catalog, even when the id matches", () => {
    QUESTION_REVIEWS[question.id] = { at: "2026-12-14" };
    try {
      expect(reviewOf({ ...CORE_CATALOG, imported: true }, question)).toBeUndefined();
    } finally {
      delete QUESTION_REVIEWS[question.id];
    }
  });
});
