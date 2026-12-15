import { describe, expect, it } from "vitest";
import { notesProgress, statusLabel, topicStatus, topicStatuses } from "./notes-status";
import type { StatementStats } from "./stats";

function statement(id: string, questions: number, seen: number): StatementStats {
  return {
    id,
    title: `Task ${id}`,
    questions,
    seen,
    safe: 0,
    allTime: { correct: 0, total: 0, rate: null, exact: null },
    hasData: false,
    isWeak: false,
  };
}

describe("topicStatus", () => {
  it("is new when no question was answered", () => {
    expect(topicStatus(statement("1.1", 6, 0))).toEqual({ state: "new", seen: 0, questions: 6 });
  });

  it("is started when some questions were answered", () => {
    expect(topicStatus(statement("1.1", 6, 3)).state).toBe("started");
  });

  it("is covered when every question was answered", () => {
    expect(topicStatus(statement("1.1", 6, 6)).state).toBe("covered");
  });

  it("is started with one question left", () => {
    expect(topicStatus(statement("1.1", 6, 5)).state).toBe("started");
  });

  it("is covered with a single question that was answered", () => {
    expect(topicStatus(statement("1.1", 1, 1)).state).toBe("covered");
  });

  it("stays new for a task statement without questions", () => {
    expect(topicStatus(statement("1.1", 0, 0))).toEqual({ state: "new", seen: 0, questions: 0 });
  });

  it("stays new when the statement is unknown", () => {
    expect(topicStatus(undefined)).toEqual({ state: "new", seen: 0, questions: 0 });
  });
});

describe("notesProgress", () => {
  const statements = [statement("1.1", 6, 6), statement("1.2", 4, 1), statement("1.3", 5, 0)];

  it("sums covered topics and seen questions", () => {
    expect(notesProgress(["1.1", "1.2", "1.3"], statements)).toEqual({
      topics: 3,
      covered: 1,
      seenQuestions: 7,
      questions: 15,
    });
  });

  it("counts a topic without a statement as a topic but not as covered", () => {
    expect(notesProgress(["1.1", "1.4"], statements)).toEqual({
      topics: 2,
      covered: 1,
      seenQuestions: 6,
      questions: 6,
    });
  });

  it("ignores statements of other topics", () => {
    expect(notesProgress(["1.2"], statements).questions).toBe(4);
  });

  it("returns zeros for a domain without topics", () => {
    expect(notesProgress([], statements)).toEqual({
      topics: 0,
      covered: 0,
      seenQuestions: 0,
      questions: 0,
    });
  });

  it("returns zeros for fresh progress", () => {
    const fresh = statements.map((item) => ({ ...item, seen: 0 }));
    expect(notesProgress(["1.1", "1.2", "1.3"], fresh).covered).toBe(0);
  });
});

describe("topicStatuses", () => {
  it("gives every topic of the list a status, also one without a statement", () => {
    const result = topicStatuses(["1.1", "1.9"], [statement("1.1", 2, 2)]);
    expect(result["1.1"]?.state).toBe("covered");
    expect(result["1.9"]?.state).toBe("new");
  });

  it("returns an empty record for no topics", () => {
    expect(topicStatuses([], [statement("1.1", 2, 2)])).toEqual({});
  });
});

describe("statusLabel", () => {
  it("names each state", () => {
    expect(statusLabel(topicStatus(statement("1.1", 6, 0)))).toBe("New");
    expect(statusLabel(topicStatus(statement("1.1", 6, 3)))).toBe("3 of 6 practised");
    expect(statusLabel(topicStatus(statement("1.1", 6, 6)))).toBe("All practised");
  });
});
