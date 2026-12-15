import { describe, expect, it } from "vitest";
import { daysSince, daysToExam, isValidDateString, localDateString } from "./dates";

describe("isValidDateString", () => {
  it("accepts a real calendar day", () => {
    expect(isValidDateString("2026-12-31")).toBe(true);
    expect(isValidDateString("2028-02-29")).toBe(true);
  });

  it("rejects days that do not exist and wrong formats", () => {
    expect(isValidDateString("2026-02-31")).toBe(false);
    expect(isValidDateString("2027-02-29")).toBe(false);
    expect(isValidDateString("2026-13-01")).toBe(false);
    expect(isValidDateString("2026-1-1")).toBe(false);
    expect(isValidDateString(null)).toBe(false);
  });
});

describe("daysToExam", () => {
  const now = new Date(2026, 11, 13, 23, 30).getTime();

  it("counts calendar days, not 24-hour blocks", () => {
    expect(daysToExam("2026-12-14", now)).toBe(1);
    expect(daysToExam("2026-12-13", now)).toBe(0);
  });

  it("is negative when the exam day has passed", () => {
    expect(daysToExam("2026-12-10", now)).toBe(-3);
  });

  it("returns null without a valid date", () => {
    expect(daysToExam(null, now)).toBeNull();
    expect(daysToExam("2026-02-31", now)).toBeNull();
  });
});

describe("localDateString", () => {
  it("formats the local day with leading zeros", () => {
    expect(localDateString(new Date(2026, 0, 5, 10).getTime())).toBe("2026-01-05");
  });
});

describe("daysSince", () => {
  const now = new Date(2026, 11, 15, 0, 5).getTime();

  it("counts calendar days, not 24-hour blocks", () => {
    expect(daysSince(new Date(2026, 11, 14, 23, 55).getTime(), now)).toBe(1);
    expect(daysSince(new Date(2026, 11, 15, 0, 1).getTime(), now)).toBe(0);
  });

  it("gives a negative count for a time ahead and null for an invalid time", () => {
    expect(daysSince(new Date(2026, 11, 17, 9).getTime(), now)).toBe(-2);
    expect(daysSince(Number.NaN, now)).toBeNull();
  });
});
