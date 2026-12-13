import { describe, expect, it } from "vitest";
import { catalogForTask, matchesFilter, taskStatementOf } from "./focus";
import { TEST_TASK_STATEMENTS, makeCatalog, makeQuestion } from "./test-helpers";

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

describe("catalogForTask", () => {
  const forTask = (id: string, taskStatement: string) => makeQuestion(id, { taskStatement });

  it("returns the catalog with the most questions of the task statement", () => {
    const small = makeCatalog([forTask("a", "1.1")], { id: "small" });
    const big = makeCatalog([forTask("b", "1.1"), forTask("c", "1.1")], { id: "big" });
    expect(catalogForTask("1.1", [small, big], TEST_TASK_STATEMENTS)).toEqual({
      catalog: big,
      count: 2,
    });
  });

  it("returns null when no catalog has a question of the task statement", () => {
    const catalog = makeCatalog([forTask("a", "1.1")]);
    expect(catalogForTask("1.2", [catalog], TEST_TASK_STATEMENTS)).toBeNull();
  });

  it("skips imported catalogs and catalogs made from another one", () => {
    const imported = makeCatalog([forTask("a", "1.1")], { id: "imported", imported: true });
    const derived = makeCatalog([forTask("b", "1.1")], { id: "derived", progressId: "core" });
    expect(catalogForTask("1.1", [imported, derived], TEST_TASK_STATEMENTS)).toBeNull();
  });
});
