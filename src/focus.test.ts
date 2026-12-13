import { describe, expect, it } from "vitest";
import { matchesFilter, taskStatementOf } from "./focus";
import { TEST_TASK_STATEMENTS, makeQuestion } from "./test-helpers";

describe("taskStatementOf", () => {
  it("prefers the taskStatement field", () => {
    const question = makeQuestion("a", {
      taskStatement: "1.2",
      source: { label: "Task Statement 1.1" },
    });
    expect(taskStatementOf(question, TEST_TASK_STATEMENTS)).toBe("1.2");
  });

  it("falls back to the label of the source", () => {
    const question = makeQuestion("a", { source: { label: "Exam Guide, Task Statement 1.1" } });
    expect(taskStatementOf(question, TEST_TASK_STATEMENTS)).toBe("1.1");
  });

  it("returns null for an id that is not a known task statement", () => {
    expect(
      taskStatementOf(makeQuestion("a", { taskStatement: "9.9" }), TEST_TASK_STATEMENTS),
    ).toBeNull();
    expect(taskStatementOf(makeQuestion("a"), TEST_TASK_STATEMENTS)).toBeNull();
  });
});

describe("matchesFilter", () => {
  const question = makeQuestion("a", { domain: "D2", scenario: "s3", taskStatement: "1.1" });

  it("matches everything for all", () => {
    expect(matchesFilter(question, "all", TEST_TASK_STATEMENTS)).toBe(true);
  });

  it("matches a domain, a scenario and a task statement", () => {
    expect(matchesFilter(question, "D2", TEST_TASK_STATEMENTS)).toBe(true);
    expect(matchesFilter(question, "D1", TEST_TASK_STATEMENTS)).toBe(false);
    expect(matchesFilter(question, "scenario:s3", TEST_TASK_STATEMENTS)).toBe(true);
    expect(matchesFilter(question, "scenario:s1", TEST_TASK_STATEMENTS)).toBe(false);
    expect(matchesFilter(question, "task:1.1", TEST_TASK_STATEMENTS)).toBe(true);
    expect(matchesFilter(question, "task:1.2", TEST_TASK_STATEMENTS)).toBe(false);
  });
});
