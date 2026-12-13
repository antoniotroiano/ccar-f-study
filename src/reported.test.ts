import { describe, expect, it } from "vitest";
import { listReported, reportedFileContent, reportedFileName } from "./reported";
import { makeCatalog, makeQuestion } from "./test-helpers";
import type { FlagEntry } from "./types";

const catalog = makeCatalog([makeQuestion("q1"), makeQuestion("q2")], { id: "c1" });

function flag(questionId: string, t: number, catalogId = "c1"): FlagEntry {
  return { catalogId, questionId, note: `note ${questionId}`, t };
}

describe("listReported", () => {
  it("puts the newest report first", () => {
    const list = listReported({ a: flag("q1", 10), b: flag("q2", 20) }, [catalog]);
    expect(list.map((item) => item.flag.questionId)).toEqual(["q2", "q1"]);
  });

  it("finds the question of a report", () => {
    const [item] = listReported({ a: flag("q1", 10) }, [catalog]);
    expect(item?.question?.id).toBe("q1");
  });

  it("keeps a report whose question left the catalog", () => {
    const list = listReported({ a: flag("gone", 10), b: flag("q1", 5, "other") }, [catalog]);
    expect(list).toHaveLength(2);
    expect(list.every((item) => item.question === null)).toBe(true);
  });

  it("returns an empty list without reports", () => {
    expect(listReported({}, [catalog])).toEqual([]);
  });
});

describe("reportedFileContent", () => {
  it("lists the catalog, question, time and note of each report", () => {
    const list = listReported({ a: flag("q1", Date.UTC(2026, 11, 13)) }, [catalog]);
    expect(JSON.parse(reportedFileContent(list))).toEqual([
      {
        catalogId: "c1",
        questionId: "q1",
        reportedAt: "2026-12-13T00:00:00.000Z",
        note: "note q1",
        question: "Question q1?",
      },
    ]);
  });

  it("writes null for a question that left the catalog", () => {
    const list = listReported({ a: flag("gone", 1) }, [catalog]);
    expect(JSON.parse(reportedFileContent(list))[0].question).toBeNull();
  });
});

describe("reportedFileName", () => {
  it("carries the day", () => {
    expect(reportedFileName(Date.UTC(2026, 11, 13, 12))).toBe("reported-questions-2026-12-13.json");
  });
});
