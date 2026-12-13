import { describe, expect, it } from "vitest";
import { TEST_TASK_STATEMENTS, makeCatalog, makeQuestion } from "./test-helpers";
import { pickQuestion, questionsForTask } from "./topic-question";

const ONE = makeQuestion("a", { taskStatement: "1.1" });
const TWO = makeQuestion("b", { taskStatement: "1.1" });
const OTHER = makeQuestion("c", { taskStatement: "1.2" });

describe("questionsForTask", () => {
  const catalog = makeCatalog([ONE, TWO, OTHER]);

  it("returns only the questions of the task statement", () => {
    const result = questionsForTask("1.1", [catalog], TEST_TASK_STATEMENTS);
    expect(result?.questions.map((question) => question.id)).toEqual(["a", "b"]);
    expect(result?.catalog).toBe(catalog);
  });

  it("returns null when no question belongs to the task statement", () => {
    expect(questionsForTask("1.3", [catalog], TEST_TASK_STATEMENTS)).toBeNull();
    expect(questionsForTask("1.1", [], TEST_TASK_STATEMENTS)).toBeNull();
  });

  it("skips imported catalogs", () => {
    const imported = makeCatalog([ONE], { imported: true });
    expect(questionsForTask("1.1", [imported], TEST_TASK_STATEMENTS)).toBeNull();
  });
});

describe("pickQuestion", () => {
  it("returns null for no questions", () => {
    expect(pickQuestion([], null)).toBeNull();
  });

  it("returns the only question, even when it is the current one", () => {
    expect(pickQuestion([ONE], null)?.id).toBe("a");
    expect(pickQuestion([ONE], "a")?.id).toBe("a");
  });

  it("picks by the random value", () => {
    expect(pickQuestion([ONE, TWO], null, () => 0)?.id).toBe("a");
    expect(pickQuestion([ONE, TWO], null, () => 0.99)?.id).toBe("b");
  });

  it("does not repeat the current question when there is another", () => {
    expect(pickQuestion([ONE, TWO], "a", () => 0)?.id).toBe("b");
    expect(pickQuestion([ONE, TWO], "b", () => 0.99)?.id).toBe("a");
  });
});
