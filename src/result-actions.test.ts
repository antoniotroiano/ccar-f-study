import { describe, expect, it } from "vitest";
import type { Domain } from "./config";
import {
  learningLine,
  canPractise,
  confidenceLine,
  examHeadline,
  isPaceWorthShowing,
  lowestDomain,
  lowestDomainSentence,
  passGapSentence,
  weakAreasVerdict,
  domainResults,
  filterReview,
  reviewChips,
  reviewStatus,
  roundDomainCounts,
  type ReviewEntry,
} from "./result-actions";
import type { DomainStats } from "./stats";
import type { ExamPace, RoundQuestion } from "./types";

describe("domainResults", () => {
  it("puts the weakest domain first", () => {
    const rows = domainResults({
      D1: { correct: 3, total: 4 },
      D2: { correct: 1, total: 4 },
      D3: { correct: 4, total: 4 },
    });
    expect(rows.map((row) => row.domain)).toEqual(["D2", "D1", "D3"]);
    expect(rows[0]).toEqual({ domain: "D2", correct: 1, total: 4, rate: 25 });
  });

  it("keeps the order D1 to D5 for equal rates", () => {
    const rows = domainResults({ D4: { correct: 1, total: 2 }, D2: { correct: 2, total: 4 } });
    expect(rows.map((row) => row.domain)).toEqual(["D2", "D4"]);
  });

  it("puts the domain with more questions first on equal rates", () => {
    const rows = domainResults({ D1: { correct: 0, total: 1 }, D4: { correct: 0, total: 3 } });
    expect(rows.map((row) => row.domain)).toEqual(["D4", "D1"]);
  });

  it("leaves out a domain without questions and handles an empty result", () => {
    expect(domainResults({ D1: { correct: 0, total: 0 } })).toEqual([]);
    expect(domainResults({})).toEqual([]);
  });

  it("rates a domain with no right answer as 0", () => {
    expect(domainResults({ D5: { correct: 0, total: 3 } })[0]?.rate).toBe(0);
  });
});

describe("roundDomainCounts", () => {
  it("turns right and wrong into right and total", () => {
    expect(
      roundDomainCounts({ D1: { correct: 2, wrong: 1 }, D3: { correct: 0, wrong: 2 } }),
    ).toEqual({
      D1: { correct: 2, total: 3 },
      D3: { correct: 0, total: 2 },
    });
  });
});

describe("canPractise", () => {
  it("is false for a perfect domain and true otherwise", () => {
    expect(canPractise({ domain: "D1", correct: 3, total: 3, rate: 100 })).toBe(false);
    expect(canPractise({ domain: "D1", correct: 2, total: 3, rate: 67 })).toBe(true);
  });
});

function entry(domain: Domain, selected: number[] | null, correctCount = 1): ReviewEntry {
  const options = Array.from({ length: 4 }, (_, index) => ({
    text: `Option ${index}`,
    isCorrect: index < correctCount,
  }));
  return {
    question: {
      id: `${domain}-${selected?.join("") ?? "none"}`,
      domain,
      options,
    } as unknown as RoundQuestion,
    selected,
  };
}

describe("reviewStatus", () => {
  it("is unanswered without a choice", () => {
    expect(reviewStatus(entry("D1", null))).toBe("unanswered");
    expect(reviewStatus(entry("D1", []))).toBe("unanswered");
  });

  it("is incomplete when fewer answers than required were chosen", () => {
    expect(reviewStatus(entry("D1", [0], 2))).toBe("incomplete");
  });

  it("is wrong for a full but wrong choice", () => {
    expect(reviewStatus(entry("D1", [3]))).toBe("wrong");
    expect(reviewStatus(entry("D1", [2, 3], 2))).toBe("wrong");
  });
});

describe("filterReview", () => {
  const entries = [entry("D1", [3]), entry("D2", null), entry("D1", [0], 2)];

  it("keeps everything for all", () => {
    expect(filterReview(entries, "all")).toHaveLength(3);
  });

  it("counts an incomplete answer as wrong", () => {
    expect(filterReview(entries, "wrong")).toHaveLength(2);
  });

  it("finds the unanswered ones and a domain", () => {
    expect(filterReview(entries, "unanswered")).toHaveLength(1);
    expect(filterReview(entries, "D1")).toHaveLength(2);
  });

  it("returns an empty list for a domain without entries and keeps the order", () => {
    expect(filterReview(entries, "D5")).toEqual([]);
    expect(filterReview(entries, "D1")).toEqual([entries[0], entries[2]]);
  });
});

describe("reviewChips", () => {
  it("has only All for an empty list", () => {
    expect(reviewChips([])).toEqual([{ value: "all", label: "All", count: 0 }]);
  });

  it("has only All when every entry is wrong and from one domain", () => {
    expect(reviewChips([entry("D1", [3]), entry("D1", [2])]).map((chip) => chip.value)).toEqual([
      "all",
    ]);
  });

  it("offers status and domain chips that narrow the list", () => {
    const chips = reviewChips([entry("D1", [3]), entry("D2", null), entry("D2", [3])]);
    expect(chips.map((chip) => `${chip.value}:${chip.count}`)).toEqual([
      "all:3",
      "wrong:2",
      "unanswered:1",
      "D1:1",
      "D2:2",
    ]);
  });
});

describe("learningLine", () => {
  it("names what the boxes mean instead of the boxes, in learning order", () => {
    expect(learningLine({ 5: 1, 3: 1, 2: 2, 1: 8, 4: 1 })).toBe(
      "After this round: 8 to repeat · 3 in progress · 2 learned.",
    );
  });

  it("leaves out groups without a question", () => {
    expect(learningLine({ 1: 0, 2: 3, 3: 0, 4: 0, 5: 0 })).toBe("After this round: 3 in progress.");
  });

  it("never uses the word box", () => {
    expect(learningLine({ 1: 1, 2: 1, 4: 1 })).not.toMatch(/box/i);
  });

  it("is null when no box has a question", () => {
    expect(learningLine({ 1: 0, 2: 0 })).toBeNull();
    expect(learningLine({})).toBeNull();
  });
});

describe("confidenceLine", () => {
  it("names only the ratings that were used, sure first, and leaves the wrong ones out", () => {
    expect(confidenceLine({ again: 8, guessed: 2, unsure: 0, sure: 3 })).toBe(
      "How sure you were: 3 sure · 2 guessed.",
    );
  });

  it("is null when every answer was wrong", () => {
    expect(confidenceLine({ again: 5, guessed: 0, unsure: 0, sure: 0 })).toBeNull();
  });
});

function domainStats(domain: Domain, recentTotal: number, totalQuestions = 10): DomainStats {
  return {
    domain,
    recent: { correct: 0, total: recentTotal, rate: null, exact: null },
    coverage: { seen: 0, total: totalQuestions, percent: 0 },
  } as unknown as DomainStats;
}

describe("weakAreasVerdict", () => {
  it("lists the weak domains when there are some", () => {
    const weak = domainStats("D1", 20);
    expect(weakAreasVerdict({ domains: [weak], weakDomains: [weak] })).toEqual({
      kind: "weak",
      domains: [weak],
    });
  });

  it("does not claim 'no weak areas' on too few answers", () => {
    const domains = [domainStats("D1", 3), domainStats("D2", 0)];
    expect(weakAreasVerdict({ domains, weakDomains: [] })).toEqual({ kind: "too-few" });
  });

  it("is clear once every domain with questions has enough answers", () => {
    const domains = [domainStats("D1", 10), domainStats("D2", 25)];
    expect(weakAreasVerdict({ domains, weakDomains: [] })).toEqual({ kind: "clear" });
  });

  it("ignores a domain without questions, but a catalog without any question says too few", () => {
    expect(
      weakAreasVerdict({
        domains: [domainStats("D1", 12), domainStats("D5", 0, 0)],
        weakDomains: [],
      }),
    ).toEqual({ kind: "clear" });
    expect(weakAreasVerdict({ domains: [], weakDomains: [] })).toEqual({ kind: "too-few" });
  });
});

describe("isPaceWorthShowing", () => {
  const pace = (averageMs: number): ExamPace => ({
    averageMs,
    slowest: [],
    markedMs: 0,
    markedCount: 0,
  });

  it("needs enough answers", () => {
    expect(isPaceWorthShowing(pace(60000), 4)).toBe(false);
    expect(isPaceWorthShowing(pace(60000), 5)).toBe(true);
  });

  it("hides an average under one second", () => {
    expect(isPaceWorthShowing(pace(400), 30)).toBe(false);
    expect(isPaceWorthShowing(pace(1000), 30)).toBe(true);
  });
});

describe("examHeadline", () => {
  it("names the side of the pass line", () => {
    expect(examHeadline(true)).toBe("Above the pass line");
    expect(examHeadline(false)).toBe("Below the pass line");
  });
});

describe("passGapSentence", () => {
  it("gives the distance in points", () => {
    expect(passGapSentence(33, 60, false)).toBe(
      "17 percentage points below the approximate pass line.",
    );
    expect(passGapSentence(47, 60, true)).toBe(
      "6 percentage points above the approximate pass line.",
    );
  });

  it("says 'just' for less than a point, and uses the exact share (43 of 60 is 71.7 %)", () => {
    expect(passGapSentence(43, 60, false)).toBe("Just below the approximate pass line.");
    expect(passGapSentence(44, 60, true)).toBe(
      "1 percentage point above the approximate pass line.",
    );
  });

  it("copes with an empty exam", () => {
    expect(passGapSentence(0, 0, false)).toBe(
      "72 percentage points below the approximate pass line.",
    );
  });
});

describe("lowestDomainSentence", () => {
  const rows = domainResults({ D3: { correct: 4, total: 13 }, D1: { correct: 9, total: 12 } });

  it("names the lowest domain as a start or as a note", () => {
    expect(lowestDomainSentence(rows, true)).toBe(
      "Start with D3: 4 of 13 correct, your lowest domain.",
    );
    expect(lowestDomainSentence(rows, false)).toBe(
      "Your lowest domain is D3 with 4 of 13 correct.",
    );
  });

  it("is null when only one domain was asked", () => {
    expect(lowestDomainSentence(domainResults({ D1: { correct: 0, total: 3 } }), true)).toBeNull();
  });

  it("is null for no rows and for a perfect lowest domain", () => {
    expect(lowestDomainSentence([], true)).toBeNull();
    expect(lowestDomainSentence(domainResults({ D1: { correct: 3, total: 3 } }), true)).toBeNull();
  });
});

describe("lowestDomain", () => {
  it("is the domain the sentence names, so the main button can start it", () => {
    const rows = domainResults({ D3: { correct: 4, total: 13 }, D1: { correct: 9, total: 12 } });
    expect(lowestDomain(rows)?.domain).toBe("D3");
  });

  it("is null when the sentence names no domain", () => {
    expect(lowestDomain(domainResults({ D1: { correct: 0, total: 3 } }))).toBeNull();
    expect(lowestDomain([])).toBeNull();
  });
});
