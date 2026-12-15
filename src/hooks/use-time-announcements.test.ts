import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createExam } from "../exam";
import { makeFullCatalog } from "../test-helpers";
import { announcementText, useTimeAnnouncements } from "./use-time-announcements";

const MINUTE = 60_000;
const catalog = makeFullCatalog(20, { id: "test", title: "Test" });

function run(mode: "timed" | "untimed", nows: number[]) {
  const exam = createExam(catalog, 0, false, mode);
  const announce = vi.fn();
  const { rerender } = renderHook(({ now }) => useTimeAnnouncements(exam, now, announce), {
    initialProps: { now: nows[0]! },
  });
  nows.slice(1).forEach((now) => rerender({ now }));
  return announce;
}

describe("useTimeAnnouncements", () => {
  it("says nothing while plenty of time is left", () => {
    expect(run("timed", [0, 60 * MINUTE])).not.toHaveBeenCalled();
  });

  it("announces ten minutes once", () => {
    const announce = run("timed", [100 * MINUTE, 110 * MINUTE, 111 * MINUTE]);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith("10 minutes left.");
  });

  it("announces ten minutes and then one minute", () => {
    const announce = run("timed", [110 * MINUTE, 119 * MINUTE + 5000]);
    expect(announce.mock.calls).toEqual([["10 minutes left."], ["1 minute left."]]);
  });

  it("announces only the closest point when the exam is resumed in the last minute", () => {
    const announce = run("timed", [119 * MINUTE + 30_000]);
    expect(announce.mock.calls).toEqual([["1 minute left."]]);
  });

  it("says nothing in an exam without a time limit", () => {
    expect(run("untimed", [0, 500 * MINUTE])).not.toHaveBeenCalled();
  });

  it("words one minute in the singular", () => {
    expect(announcementText(1)).toBe("1 minute left.");
    expect(announcementText(10)).toBe("10 minutes left.");
  });
});
