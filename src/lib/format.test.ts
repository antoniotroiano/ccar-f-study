import { describe, expect, it } from "vitest";
import { tallyCounts } from "../stats";
import {
  belowTargetText,
  describePausedRound,
  describeRound,
  examCountdown,
  formatAge,
  formatCheckedDate,
  formatDuration,
  formatRate,
  formatShortDate,
  formatExamDay,
  formatStorageSize,
  formatTableRate,
  joinLetters,
  letterOf,
} from "./format";

describe("formatDuration", () => {
  it("shows minutes and seconds below an hour", () => {
    expect(formatDuration(125)).toBe("2:05");
    expect(formatDuration(0)).toBe("0:00");
  });

  it("shows hours from one hour on", () => {
    expect(formatDuration(3725)).toBe("1:02:05");
    expect(formatDuration(7200)).toBe("2:00:00");
  });

  it("rounds down and never shows a negative time", () => {
    expect(formatDuration(59.9)).toBe("0:59");
    expect(formatDuration(-5)).toBe("0:00");
  });
});

describe("formatRate", () => {
  it("shows a dash without answers", () => {
    expect(formatRate(tallyCounts(0, 0), false)).toBe("–");
  });

  it("asks for more data below the minimum when a minimum is required", () => {
    expect(formatRate(tallyCounts(3, 5), true)).toBe("not enough data");
    expect(formatRate(tallyCounts(3, 5), false)).toBe("60 %");
  });

  it("shows the rate from the minimum on", () => {
    expect(formatRate(tallyCounts(8, 10), true)).toBe("80 %");
  });
});

describe("joinLetters", () => {
  it("joins one, two and three letters", () => {
    expect(joinLetters(["A"])).toBe("A");
    expect(joinLetters(["A", "C"])).toBe("A and C");
    expect(joinLetters(["A", "B", "D"])).toBe("A, B and D");
  });

  it("returns nothing for an empty list", () => {
    expect(joinLetters([])).toBe("");
  });
});

describe("letterOf", () => {
  it("maps positions to letters", () => {
    expect(letterOf(0)).toBe("A");
    expect(letterOf(5)).toBe("F");
  });

  it("gives a question mark for a position without a letter", () => {
    expect(letterOf(9)).toBe("?");
  });
});

describe("examCountdown", () => {
  it("gives the number of days and its label while the exam is ahead", () => {
    expect(examCountdown(12)).toEqual({ figure: "12", label: "days to your exam" });
  });

  it("says tomorrow for one day left", () => {
    expect(examCountdown(1)).toEqual({ figure: "1", label: "day to your exam (tomorrow)" });
  });

  it("has no number on the day of the exam", () => {
    expect(examCountdown(0)).toEqual({ figure: null, label: "Your exam is today" });
  });

  it("has no number once the date has passed", () => {
    expect(examCountdown(-3)).toEqual({ figure: null, label: "Your exam date has passed" });
  });
});

describe("formatCheckedDate", () => {
  it("formats an ISO date", () => {
    expect(formatCheckedDate("2026-10-20")).toBe("20 Oct 2026");
  });

  it("returns nothing for a broken date", () => {
    expect(formatCheckedDate("nope")).toBe("");
  });
});

describe("formatTableRate", () => {
  it("shows a dash without answers", () => {
    expect(formatTableRate(tallyCounts(0, 0))).toBe("–");
  });

  it("shows a dash with too few answers", () => {
    expect(formatTableRate(tallyCounts(3, 5))).toBe("–");
  });

  it("shows the rate with enough answers", () => {
    expect(formatTableRate(tallyCounts(8, 10))).toBe("80 %");
  });
});

describe("describeRound", () => {
  it("names the size of a full round", () => {
    expect(describeRound(40, 10, false)).toBe("This round has 10 questions.");
  });

  it("names the focus of the round", () => {
    expect(describeRound(40, 10, false, "D3")).toBe("This round has 10 questions in D3.");
  });

  it("says why a round is shorter than chosen", () => {
    expect(describeRound(6, 6, true)).toBe("Only 6 questions available here, so this round has 6.");
  });

  it("uses the singular for one question", () => {
    expect(describeRound(1, 1, true)).toBe("Only 1 question available here, so this round has 1.");
  });

  it("asks for another focus when nothing is available", () => {
    expect(describeRound(0, 0, true)).toBe(
      "No questions in this focus yet. Choose another domain.",
    );
  });
});

describe("describePausedRound", () => {
  it("is empty for a mixed round over everything", () => {
    expect(describePausedRound("all", "mixed", [])).toBe("");
  });

  it("names a domain, a task statement and a scenario", () => {
    expect(describePausedRound("D3", "mixed", [])).toBe("D3");
    expect(describePausedRound("task:1.3", "mixed", [])).toBe("Task 1.3");
    expect(describePausedRound("scenario:b", "mixed", ["a", "b"])).toBe("S2");
  });

  it("falls back to Scenario when the scenario is unknown", () => {
    expect(describePausedRound("scenario:x", "mixed", ["a"])).toBe("Scenario");
  });

  it("puts the mode in front and says mistakes happen in a place", () => {
    expect(describePausedRound("D1", "mistakes", [])).toBe("Mistakes in D1");
    expect(describePausedRound("all", "weak", [])).toBe("Below target");
    expect(describePausedRound("D2", "weak", [])).toBe("Below target · D2");
    expect(describePausedRound("all", "mistakes", [])).toBe("Mistakes");
    expect(describePausedRound("D1", "starred", [])).toBe("Starred in D1");
    expect(describePausedRound("all", "starred", [])).toBe("Starred");
  });
});

describe("formatShortDate", () => {
  it("shows day and month in English", () => {
    expect(formatShortDate(Date.UTC(2026, 11, 14, 12))).toBe("14 Dec");
  });

  it("returns nothing for an invalid time", () => {
    expect(formatShortDate(Number.NaN)).toBe("");
  });
});

describe("formatExamDay", () => {
  it("writes the day, short month and year", () => {
    expect(formatExamDay("2027-01-14")).toBe("14 Jan 2027");
  });

  it("keeps the day at the start and end of a year", () => {
    expect(formatExamDay("2026-12-31")).toBe("31 Dec 2026");
    expect(formatExamDay("2027-01-01")).toBe("1 Jan 2027");
  });

  it("gives an empty text for something that is not a day", () => {
    expect(formatExamDay("")).toBe("");
    expect(formatExamDay("soon")).toBe("");
  });
});

describe("formatStorageSize", () => {
  it("shows nothing stored as 0 KB", () => {
    expect(formatStorageSize(0)).toBe("0 KB");
  });

  it("says Under 1 KB instead of 0.0 KB for a small amount", () => {
    expect(formatStorageSize(1)).toBe("Under 1 KB");
    expect(formatStorageSize(1023)).toBe("Under 1 KB");
  });

  it("shows kilobytes with one decimal from 1 KB up", () => {
    expect(formatStorageSize(1024)).toBe("1.0 KB");
    expect(formatStorageSize(2560)).toBe("2.5 KB");
  });
});

describe("formatAge", () => {
  const now = new Date(2026, 11, 15, 12).getTime();
  const daysBefore = (days: number, hour = 12) => new Date(2026, 11, 15 - days, hour).getTime();

  it("says today and yesterday by calendar day, not by 24 hours", () => {
    expect(formatAge(daysBefore(0, 0), now)).toBe("today");
    expect(formatAge(new Date(2026, 11, 14, 23, 59).getTime(), now)).toBe("yesterday");
  });

  it("counts days up to 13 days", () => {
    expect(formatAge(daysBefore(3), now)).toBe("3 days ago");
    expect(formatAge(daysBefore(13), now)).toBe("13 days ago");
  });

  it("counts weeks from 14 days, months from 60 days", () => {
    expect(formatAge(daysBefore(14), now)).toBe("2 weeks ago");
    expect(formatAge(daysBefore(59), now)).toBe("8 weeks ago");
    expect(formatAge(daysBefore(60), now)).toBe("2 months ago");
    expect(formatAge(daysBefore(364), now)).toBe("12 months ago");
  });

  it("says over a year from 365 days", () => {
    expect(formatAge(daysBefore(365), now)).toBe("over a year ago");
  });

  it("treats a time ahead of the clock as today and an invalid time as empty", () => {
    expect(formatAge(daysBefore(-2), now)).toBe("today");
    expect(formatAge(Number.NaN, now)).toBe("");
  });
});

describe("belowTargetText", () => {
  it("uses the singular for one domain", () => {
    expect(belowTargetText(1)).toBe("1 domain below target");
  });

  it("uses the plural for several domains", () => {
    expect(belowTargetText(5)).toBe("5 domains below target");
  });
});
