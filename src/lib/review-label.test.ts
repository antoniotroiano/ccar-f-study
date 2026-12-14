import { describe, expect, it } from "vitest";
import { NOT_CHECKED_LABEL, reviewLabel } from "./review-label";

const formatDate = (isoDate: string) => `formatted ${isoDate}`;

describe("reviewLabel", () => {
  it("says not checked without an entry", () => {
    expect(reviewLabel(undefined, formatDate)).toBe(NOT_CHECKED_LABEL);
  });

  it("names the date of the second AI review", () => {
    expect(reviewLabel({ at: "2026-12-14" }, formatDate)).toBe(
      "Second AI review of formatted 2026-12-14: no objections",
    );
  });

  it("never says 'verified' or 'checked by a person'", () => {
    const label = reviewLabel({ at: "2026-12-14" }, formatDate);
    expect(label).not.toMatch(/verified|by a person/i);
  });

  it.each(["", "14.12.2026", "2026-02-31", "not a date"])(
    "falls back to not checked for the date %j",
    (at) => {
      expect(reviewLabel({ at }, formatDate)).toBe(NOT_CHECKED_LABEL);
    },
  );

  it("falls back to not checked when the date cannot be formatted", () => {
    expect(reviewLabel({ at: "2026-12-14" }, () => "")).toBe(NOT_CHECKED_LABEL);
  });
});
