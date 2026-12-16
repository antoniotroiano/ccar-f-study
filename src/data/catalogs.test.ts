import { describe, expect, it } from "vitest";
import { DOMAINS } from "../config";
import { validateCatalogJson } from "../catalog-import";
import legacyIds from "./legacy-ids.json";
import { BUILT_IN_CATALOGS } from "./catalogs";
import { CORE_CATALOG } from "./core";
import { DOMAIN_CATALOGS } from "./core-domains";
import { EXAM_GUIDE_SAMPLES } from "./exam-guide-samples";
import { TASK_STATEMENTS } from "./task-statements";

const EXPECTED_CORE_QUESTIONS = 284;
const EXPECTED_SAMPLE_QUESTIONS = 12;
const EXPECTED_TASK_STATEMENTS = 30;

// legacy-ids.json holds the ids the old app had. Progress is stored under them, so they must never change.
const legacyCatalogs: Record<string, { progressId?: string; questionIds: string[] }> =
  legacyIds.catalogs;

describe("built-in catalogs", () => {
  it("lists the core catalog, five domain catalogs and the samples", () => {
    expect(BUILT_IN_CATALOGS.map((catalog) => catalog.id)).toEqual(Object.keys(legacyCatalogs));
  });

  it("has unique catalog ids", () => {
    const ids = BUILT_IN_CATALOGS.map((catalog) => catalog.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(BUILT_IN_CATALOGS.map((catalog) => [catalog.id, catalog] as const))(
    "%s keeps the question ids and progressId of the old app",
    (id, catalog) => {
      // New questions may be added (0.7.0 grows the catalog), but every old id stays, in its old order.
      const legacyQuestionIds = legacyCatalogs[id]?.questionIds ?? [];
      const legacySet = new Set(legacyQuestionIds);
      const keptIds = catalog.questions
        .map((question) => question.id)
        .filter((questionId) => legacySet.has(questionId));
      expect(keptIds).toEqual(legacyQuestionIds);
      expect(catalog.progressId).toBe(legacyCatalogs[id]?.progressId);
    },
  );

  it.each(BUILT_IN_CATALOGS.map((catalog) => [catalog.id, catalog] as const))(
    "%s passes the import validation (valid answers, no repeated ids)",
    (_id, catalog) => {
      const { errors } = validateCatalogJson(catalog);
      expect(errors).toEqual([]);
    },
  );

  it.each(BUILT_IN_CATALOGS.map((catalog) => [catalog.id, catalog] as const))(
    "%s only names scenarios and task statements that exist",
    (_id, catalog) => {
      const scenarioIds = (catalog.scenarios ?? []).map((scenario) => scenario.id);
      for (const question of catalog.questions) {
        if (question.scenario) expect(scenarioIds).toContain(question.scenario);
        if (question.taskStatement) expect(TASK_STATEMENTS).toHaveProperty(question.taskStatement);
      }
    },
  );
});

describe("core catalog", () => {
  it("has 284 questions with unique ids", () => {
    expect(CORE_CATALOG.questions).toHaveLength(EXPECTED_CORE_QUESTIONS);
    expect(new Set(CORE_CATALOG.questions.map((question) => question.id)).size).toBe(
      EXPECTED_CORE_QUESTIONS,
    );
  });

  it("has six scenarios and no progressId of its own", () => {
    expect(CORE_CATALOG.scenarios).toHaveLength(6);
    expect(CORE_CATALOG.progressId).toBeUndefined();
  });

  it("names a task statement of the Exam Guide in every source", () => {
    for (const question of CORE_CATALOG.questions) {
      const task = /Task Statement (\d\.\d+)$/.exec(question.source?.label ?? "")?.[1];
      expect(task, question.id).toBeDefined();
      expect(TASK_STATEMENTS, question.id).toHaveProperty(task ?? "");
    }
  });

  it("gives every question a verbatim source quote and a link", () => {
    for (const question of CORE_CATALOG.questions) {
      expect(question.source?.quote?.length, question.id).toBeGreaterThan(0);
      expect(question.source?.url, question.id).toMatch(/^https:\/\//);
    }
  });
});

describe("domain catalogs", () => {
  it("has one catalog per domain that shares progress with the core catalog", () => {
    expect(DOMAIN_CATALOGS).toHaveLength(DOMAINS.length);
    for (const catalog of DOMAIN_CATALOGS) {
      expect(catalog.progressId).toBe(CORE_CATALOG.id);
      expect(catalog.noExam).toBe(true);
    }
  });

  it("holds exactly the questions of its domain", () => {
    DOMAIN_CATALOGS.forEach((catalog, index) => {
      const domain = DOMAINS[index];
      expect(catalog.questions.length).toBeGreaterThan(0);
      expect(catalog.questions.every((question) => question.domain === domain)).toBe(true);
    });
  });

  it("covers every core question exactly once", () => {
    const total = DOMAIN_CATALOGS.reduce((sum, catalog) => sum + catalog.questions.length, 0);
    expect(total).toBe(EXPECTED_CORE_QUESTIONS);
  });

  it("uses the same question objects as the core catalog, no copies", () => {
    for (const catalog of DOMAIN_CATALOGS) {
      for (const question of catalog.questions) {
        expect(CORE_CATALOG.questions).toContain(question);
      }
    }
  });
});

describe("Exam Guide samples", () => {
  it("has the 12 sample questions as a fixed round", () => {
    expect(EXAM_GUIDE_SAMPLES.questions).toHaveLength(EXPECTED_SAMPLE_QUESTIONS);
    expect(EXAM_GUIDE_SAMPLES.fixedRound).toBe(true);
  });

  it("numbers the source of each question from 1 to 12", () => {
    const numbers = EXAM_GUIDE_SAMPLES.questions.map((question) =>
      Number(/Sample question (\d+)$/.exec(question.source?.label ?? "")?.[1]),
    );
    expect(numbers).toEqual(Array.from({ length: EXPECTED_SAMPLE_QUESTIONS }, (_, i) => i + 1));
  });
});

describe("task statements", () => {
  it("has the 30 ids of the old app, with a title each", () => {
    expect(Object.keys(TASK_STATEMENTS)).toEqual(legacyIds.taskStatements);
    expect(Object.keys(TASK_STATEMENTS)).toHaveLength(EXPECTED_TASK_STATEMENTS);
    for (const title of Object.values(TASK_STATEMENTS)) expect(title.length).toBeGreaterThan(0);
  });
});
