import { beforeEach, describe, expect, it } from "vitest";
import { IMPORT_LIMITS, loadImportedCatalogs, validateCatalogJson } from "./catalog-import";
import { saveImportedCatalog, writeJson, KEY_IMPORTED } from "./storage";

function rawQuestion(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "q1",
    domain: "D1",
    question: "What is right?",
    options: ["a", "b", "c", "d"],
    correct: [1],
    ...overrides,
  };
}

function rawCatalog(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { id: "mine", title: "My catalog", questions: [rawQuestion()], ...overrides };
}

beforeEach(() => {
  localStorage.clear();
});

describe("validateCatalogJson: valid input", () => {
  it("accepts a minimal catalog and fills defaults", () => {
    const { catalog, errors } = validateCatalogJson(rawCatalog());
    expect(errors).toEqual([]);
    expect(catalog).toMatchObject({
      id: "mine",
      title: "My catalog",
      description: "",
      scenarios: [],
    });
    expect(catalog?.questions[0]).toMatchObject({
      id: "q1",
      correct: [1],
      optionExplanations: ["", "", "", ""],
      docs: [],
    });
  });

  it("accepts a Select 2 question", () => {
    const { catalog, errors } = validateCatalogJson(
      rawCatalog({ questions: [rawQuestion({ correct: [0, 2] })] }),
    );
    expect(errors).toEqual([]);
    expect(catalog?.questions[0]?.correct).toEqual([0, 2]);
  });

  it("keeps optional fields and trims text", () => {
    const { catalog } = validateCatalogJson(
      rawCatalog({
        title: "  Padded  ",
        basedOn: "Some source",
        createdAt: "2026-10-20",
        scenarios: [{ id: "s1", title: "One", description: "Text" }],
        questions: [
          rawQuestion({
            explanation: "Because.",
            taskStatement: "1.3",
            scenario: "s1",
            source: { label: "Guide", url: "https://example.com/a", quote: "q" },
            docs: [{ label: "Docs", url: "http://example.com" }],
          }),
        ],
      }),
    );
    expect(catalog?.title).toBe("Padded");
    expect(catalog?.basedOn).toBe("Some source");
    expect(catalog?.createdAt).toBe("2026-10-20");
    expect(catalog?.questions[0]).toMatchObject({
      explanation: "Because.",
      taskStatement: "1.3",
      scenario: "s1",
      source: { label: "Guide", url: "https://example.com/a", quote: "q" },
      docs: [{ label: "Docs", url: "http://example.com" }],
    });
  });

  it("drops unknown fields so nothing else reaches storage", () => {
    const { catalog } = validateCatalogJson(
      rawCatalog({ evil: "<script>", questions: [rawQuestion({ html: "<b>x</b>" })] }),
    );
    expect(catalog).not.toHaveProperty("evil");
    expect(catalog?.questions[0]).not.toHaveProperty("html");
  });

  it("keeps special characters and emoji in text", () => {
    const text = 'Quote " <tag> & ümlaut 🚀';
    const { catalog, errors } = validateCatalogJson(
      rawCatalog({ questions: [rawQuestion({ question: text })] }),
    );
    expect(errors).toEqual([]);
    expect(catalog?.questions[0]?.question).toBe(text);
  });
});

describe("validateCatalogJson: errors", () => {
  it("rejects data that is not an object", () => {
    for (const data of [null, [], "text", 5]) {
      const result = validateCatalogJson(data);
      expect(result.catalog).toBeNull();
      expect(result.errors).toHaveLength(1);
    }
  });

  it("reports a missing id, title and questions", () => {
    const { catalog, errors } = validateCatalogJson({});
    expect(catalog).toBeNull();
    expect(errors.join(" ")).toMatch(/id is missing/);
    expect(errors.join(" ")).toMatch(/title is missing/);
    expect(errors.join(" ")).toMatch(/questions must be a list/);
  });

  it("rejects an empty question list", () => {
    expect(validateCatalogJson(rawCatalog({ questions: [] })).catalog).toBeNull();
  });

  it("rejects an id with invalid characters", () => {
    const { errors } = validateCatalogJson(rawCatalog({ id: "bad id!" }));
    expect(errors[0]).toMatch(/id is missing or has characters/);
  });

  it("rejects the id of the glossary, which stores its progress under that name", () => {
    const { catalog, errors } = validateCatalogJson(rawCatalog({ id: "glossary" }));
    expect(catalog).toBeNull();
    expect(errors[0]).toMatch(/glossary/);
  });

  it("rejects an id that a built-in catalog uses", () => {
    const { catalog, errors } = validateCatalogJson(rawCatalog({ id: "core" }), ["core"]);
    expect(catalog).toBeNull();
    expect(errors[0]).toMatch(/used by a built-in catalog/);
  });

  it("rejects a title that is too long", () => {
    const { errors } = validateCatalogJson(
      rawCatalog({ title: "x".repeat(IMPORT_LIMITS.TITLE + 1) }),
    );
    expect(errors[0]).toMatch(/title is too long/);
  });

  it("rejects text fields of the wrong type", () => {
    const { errors } = validateCatalogJson(rawCatalog({ title: 12 }));
    expect(errors).toContain("title must be text.");
  });

  it("rejects more than the maximum number of questions", () => {
    const questions = Array.from({ length: IMPORT_LIMITS.MAX_QUESTIONS + 1 }, (_, index) =>
      rawQuestion({ id: `q${index}` }),
    );
    const { catalog, errors } = validateCatalogJson(rawCatalog({ questions }));
    expect(catalog).toBeNull();
    expect(errors[0]).toMatch(/at most 1000/);
  });

  it("rejects duplicate question ids", () => {
    const { catalog, errors } = validateCatalogJson(
      rawCatalog({ questions: [rawQuestion(), rawQuestion()] }),
    );
    expect(catalog).toBeNull();
    expect(errors[0]).toMatch(/Question 2 \(q1\): this id is used twice/);
  });

  it("rejects duplicate scenario ids", () => {
    const scenario = { id: "s1", title: "T", description: "D" };
    const { errors } = validateCatalogJson(rawCatalog({ scenarios: [scenario, scenario] }));
    expect(errors[0]).toMatch(/used twice/);
  });

  it("rejects a question that is not an object", () => {
    const { errors } = validateCatalogJson(rawCatalog({ questions: ["text"] }));
    expect(errors[0]).toBe("Question 1: must be an object.");
  });

  it("rejects an unknown domain", () => {
    const { errors } = validateCatalogJson(
      rawCatalog({ questions: [rawQuestion({ domain: "D9" })] }),
    );
    expect(errors[0]).toMatch(/domain must be one of D1, D2, D3, D4, D5/);
  });

  it("rejects too few or too many options", () => {
    for (const options of [["a"], ["a", "b", "c", "d", "e", "f", "g"], "abc"]) {
      const { errors } = validateCatalogJson(rawCatalog({ questions: [rawQuestion({ options })] }));
      expect(errors.join(" ")).toMatch(/options must be a list of 2 to 6/);
    }
  });

  it("rejects an empty option text", () => {
    const { catalog } = validateCatalogJson(
      rawCatalog({ questions: [rawQuestion({ options: ["a", " ", "c"] })] }),
    );
    expect(catalog).toBeNull();
  });
});

describe("validateCatalogJson: answer indexes", () => {
  const invalidCases: [string, unknown][] = [
    ["a position beyond the options", [4]],
    ["a negative position", [-1]],
    ["a non-integer position", [1.5]],
    ["a position given as text", ["1"]],
    ["a repeated position", [1, 1]],
  ];
  it.each(invalidCases)("rejects %s", (_name, correct) => {
    const { catalog, errors } = validateCatalogJson(
      rawCatalog({ questions: [rawQuestion({ correct })] }),
    );
    expect(catalog).toBeNull();
    expect(errors[0]).toMatch(/does not exist or appears twice/);
  });

  it("rejects an empty or missing correct list", () => {
    for (const correct of [[], undefined, "1"]) {
      const { errors } = validateCatalogJson(rawCatalog({ questions: [rawQuestion({ correct })] }));
      expect(errors[0]).toMatch(/correct must be a list of 1 to 3/);
    }
  });

  it("rejects more than three correct options", () => {
    const { errors } = validateCatalogJson(
      rawCatalog({ questions: [rawQuestion({ correct: [0, 1, 2, 3] })] }),
    );
    expect(errors[0]).toMatch(/correct must be a list of 1 to 3/);
  });

  it("rejects a question where every option is correct", () => {
    const { errors } = validateCatalogJson(
      rawCatalog({ questions: [rawQuestion({ options: ["a", "b"], correct: [0, 1] })] }),
    );
    expect(errors[0]).toMatch(/no wrong option is left/);
  });
});

describe("validateCatalogJson: optional parts", () => {
  it("rejects optionExplanations with the wrong length", () => {
    const { errors } = validateCatalogJson(
      rawCatalog({ questions: [rawQuestion({ optionExplanations: ["only one"] })] }),
    );
    expect(errors[0]).toMatch(/one text per option/);
  });

  it("keeps matching optionExplanations", () => {
    const { catalog } = validateCatalogJson(
      rawCatalog({ questions: [rawQuestion({ optionExplanations: ["w", "x", "y", "z"] })] }),
    );
    expect(catalog?.questions[0]?.optionExplanations).toEqual(["w", "x", "y", "z"]);
  });

  it("drops a non-http link with a warning but keeps the entry", () => {
    const { catalog, warnings, errors } = validateCatalogJson(
      rawCatalog({
        questions: [rawQuestion({ docs: [{ label: "Bad", url: "javascript:alert(1)" }] })],
      }),
    );
    expect(errors).toEqual([]);
    expect(catalog?.questions[0]?.docs).toEqual([{ label: "Bad" }]);
    expect(warnings[0]).toMatch(/docs\[0\]\.url was left out/);
  });

  it("rejects more than the maximum number of docs", () => {
    const docs = Array.from({ length: IMPORT_LIMITS.MAX_DOCS + 1 }, () => ({ label: "x" }));
    const { errors } = validateCatalogJson(rawCatalog({ questions: [rawQuestion({ docs })] }));
    expect(errors[0]).toMatch(/docs must be a list of at most 5/);
  });

  it("ignores an unknown scenario with a warning", () => {
    const { catalog, warnings } = validateCatalogJson(
      rawCatalog({ questions: [rawQuestion({ scenario: "s9" })] }),
    );
    expect(catalog?.questions[0]).not.toHaveProperty("scenario");
    expect(warnings[0]).toMatch(/scenario "s9" is not listed/);
  });

  it("ignores a malformed date and task statement", () => {
    const { catalog, warnings } = validateCatalogJson(
      rawCatalog({ createdAt: "20.10.2026", questions: [rawQuestion({ taskStatement: "x" })] }),
    );
    expect(catalog).not.toHaveProperty("createdAt");
    expect(catalog?.questions[0]).not.toHaveProperty("taskStatement");
    expect(warnings[0]).toMatch(/createdAt was ignored/);
  });
});

describe("loadImportedCatalogs", () => {
  it("returns nothing when no catalog was imported", () => {
    expect(loadImportedCatalogs([])).toEqual({ catalogs: [], skipped: [] });
  });

  it("returns stored catalogs marked as imported", () => {
    const { catalog } = validateCatalogJson(rawCatalog());
    saveImportedCatalog(catalog!);
    const { catalogs, skipped } = loadImportedCatalogs([]);
    expect(skipped).toEqual([]);
    expect(catalogs).toHaveLength(1);
    expect(catalogs[0]).toMatchObject({ id: "mine", imported: true });
  });

  it("skips damaged entries and keeps their data in storage", () => {
    writeJson(KEY_IMPORTED, { broken: { id: "broken" }, mismatch: rawCatalog({ id: "other" }) });
    const { catalogs, skipped } = loadImportedCatalogs([]);
    expect(catalogs).toEqual([]);
    expect(skipped.sort()).toEqual(["broken", "mismatch"]);
    expect(localStorage.getItem(KEY_IMPORTED)).toContain("broken");
  });

  it("skips a stored catalog whose id a built-in catalog now uses", () => {
    saveImportedCatalog(validateCatalogJson(rawCatalog()).catalog!);
    expect(loadImportedCatalogs(["mine"]).skipped).toEqual(["mine"]);
  });
});
