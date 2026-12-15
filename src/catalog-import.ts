/* Checking a catalog file (JSON) before it is imported.
   Pure functions without DOM access.
   validateCatalogJson(data, takenIds) returns { catalog, errors, warnings }.
   catalog is a clean copy that contains only known fields, or null when there are errors. */
import { DOMAINS } from "./config";
import type { Domain } from "./config";
import { isImportId, isPlainObject } from "./lib/validation";
import { GLOSSARY_CATALOG_ID, loadImportedRaw } from "./storage";
import type { Catalog, Question, Scenario, SourceEntry } from "./types";

export const IMPORT_LIMITS = {
  MAX_FILE_BYTES: 3 * 1024 * 1024,
  MAX_QUESTIONS: 1000,
  MAX_OPTIONS: 6,
  MAX_SELECT: 3,
  MAX_DOCS: 5,
  TITLE: 120,
  DESCRIPTION: 500,
  QUESTION: 3000,
  OPTION: 1000,
  EXPLANATION: 3000,
  LABEL: 200,
  QUOTE: 1000,
  URL: 500,
} as const;

const TASK_STATEMENT_PATTERN = /^\d\.\d{1,2}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const HTTP_URL_PATTERN = /^https?:\/\/[^\s<>"']+$/i;

export interface ValidationResult {
  catalog: Catalog | null;
  errors: string[];
  warnings: string[];
}

function isHttpUrl(value: unknown): value is string {
  return (
    typeof value === "string" && value.length <= IMPORT_LIMITS.URL && HTTP_URL_PATTERN.test(value)
  );
}

function isDomain(value: unknown): value is Domain {
  return DOMAINS.includes(value as Domain);
}

// Text field: returns the trimmed text, or null when it is missing; pushes an error when it has the wrong type or is too long.
function readText(
  value: unknown,
  label: string,
  maxLength: number,
  required: boolean,
  errors: string[],
): string | null {
  if (value === undefined || value === null || value === "") {
    if (required) errors.push(`${label} is missing.`);
    return null;
  }
  if (typeof value !== "string") {
    errors.push(`${label} must be text.`);
    return null;
  }
  const text = value.trim();
  if (text.length > maxLength) {
    errors.push(`${label} is too long (${text.length} characters, at most ${maxLength}).`);
    return null;
  }
  if (required && text === "") errors.push(`${label} is empty.`);
  return text;
}

// A source or docs entry: { label, url?, quote? }
function readSourceEntry(
  value: unknown,
  label: string,
  errors: string[],
  warnings: string[],
): SourceEntry | null {
  if (!isPlainObject(value)) {
    errors.push(`${label} must be an object with label, url and quote.`);
    return null;
  }
  const entryLabel = readText(value.label, `${label}.label`, IMPORT_LIMITS.LABEL, true, errors);
  const quote = readText(value.quote, `${label}.quote`, IMPORT_LIMITS.QUOTE, false, errors);
  if (entryLabel === null) return null;
  const entry: SourceEntry = { label: entryLabel };
  if (quote) entry.quote = quote;
  if (value.url !== undefined && value.url !== null && value.url !== "") {
    if (isHttpUrl(value.url)) {
      entry.url = value.url;
    } else {
      warnings.push(
        `${label}.url was left out: only links starting with http:// or https:// are accepted.`,
      );
    }
  }
  return entry;
}

function readOptions(raw: Record<string, unknown>, problems: string[], sub: string[]) {
  if (
    !Array.isArray(raw.options) ||
    raw.options.length < 2 ||
    raw.options.length > IMPORT_LIMITS.MAX_OPTIONS
  ) {
    problems.push(`options must be a list of 2 to ${IMPORT_LIMITS.MAX_OPTIONS} texts.`);
    return null;
  }
  const options = raw.options.map((option, index) =>
    readText(option, `options[${index}]`, IMPORT_LIMITS.OPTION, true, sub),
  );
  if (options.some((option) => option === null || option === "")) return null;
  return options as string[];
}

function readCorrect(
  raw: Record<string, unknown>,
  options: string[] | null,
  problems: string[],
): number[] | null {
  const list = raw.correct;
  if (!Array.isArray(list) || list.length < 1 || list.length > IMPORT_LIMITS.MAX_SELECT) {
    problems.push(
      `correct must be a list of 1 to ${IMPORT_LIMITS.MAX_SELECT} option positions, counted from 0 (for example [2]).`,
    );
    return null;
  }
  if (!options) return null;
  const isValid = list.every(
    (index, at) =>
      Number.isInteger(index) && index >= 0 && index < options.length && list.indexOf(index) === at,
  );
  if (!isValid) {
    problems.push(
      `correct contains a position that does not exist or appears twice (there are ${options.length} options, positions 0 to ${options.length - 1}).`,
    );
    return null;
  }
  if (list.length >= options.length) {
    problems.push("correct lists every option, so no wrong option is left.");
    return null;
  }
  return list.slice() as number[];
}

// optionExplanations is optional, but when present it must match the options one to one
function readOptionExplanations(
  raw: Record<string, unknown>,
  options: string[] | null,
  problems: string[],
  sub: string[],
): string[] | null {
  const list = raw.optionExplanations;
  if (list === undefined || list === null) return null;
  if (!Array.isArray(list) || (options && list.length !== options.length)) {
    problems.push("optionExplanations must have one text per option, in the same order.");
    return null;
  }
  return list.map(
    (text, index) =>
      readText(text, `optionExplanations[${index}]`, IMPORT_LIMITS.EXPLANATION, false, sub) ?? "",
  );
}

function readDocs(
  raw: Record<string, unknown>,
  problems: string[],
  sub: string[],
  sourceWarnings: string[],
): SourceEntry[] {
  if (raw.docs === undefined || raw.docs === null) return [];
  if (!Array.isArray(raw.docs) || raw.docs.length > IMPORT_LIMITS.MAX_DOCS) {
    problems.push(`docs must be a list of at most ${IMPORT_LIMITS.MAX_DOCS} entries.`);
    return [];
  }
  return raw.docs
    .map((entry, index) => readSourceEntry(entry, `docs[${index}]`, sub, sourceWarnings))
    .filter((entry): entry is SourceEntry => entry !== null);
}

function readQuestion(
  raw: unknown,
  position: number,
  scenarioIds: string[],
  errors: string[],
  warnings: string[],
): Question | null {
  const idSuffix = isPlainObject(raw) && typeof raw.id === "string" ? ` (${raw.id})` : "";
  const name = `Question ${position + 1}${idSuffix}`;
  if (!isPlainObject(raw)) {
    errors.push(`${name}: must be an object.`);
    return null;
  }

  const problems: string[] = [];
  const sub: string[] = [];
  const sourceWarnings: string[] = [];

  if (!isImportId(raw.id)) {
    problems.push(
      "id is missing or has characters other than letters, digits, - and _ (at most 64).",
    );
  }
  if (!isDomain(raw.domain)) problems.push(`domain must be one of ${DOMAINS.join(", ")}.`);
  const questionText = readText(raw.question, "question", IMPORT_LIMITS.QUESTION, true, sub);
  const options = readOptions(raw, problems, sub);
  const correct = readCorrect(raw, options, problems);
  const explanation = readText(
    raw.explanation,
    "explanation",
    IMPORT_LIMITS.EXPLANATION,
    false,
    sub,
  );
  const optionExplanations = readOptionExplanations(raw, options, problems, sub);

  let source: SourceEntry | null = null;
  if (raw.source !== undefined && raw.source !== null) {
    source = readSourceEntry(raw.source, "source", sub, sourceWarnings);
  }
  const docs = readDocs(raw, problems, sub, sourceWarnings);
  for (const message of sourceWarnings) warnings.push(`${name}: ${message}`);

  let scenario: string | null = null;
  if (raw.scenario !== undefined && raw.scenario !== null && raw.scenario !== "") {
    if (typeof raw.scenario === "string" && scenarioIds.includes(raw.scenario)) {
      scenario = raw.scenario;
    } else {
      warnings.push(
        `${name}: scenario "${String(raw.scenario)}" is not listed in the catalog's scenarios and was ignored.`,
      );
    }
  }

  problems.push(...sub);
  if (problems.length > 0 || !options || !correct || questionText === null) {
    for (const message of problems) errors.push(`${name}: ${message}`);
    return null;
  }

  const question: Question = {
    id: raw.id as string,
    domain: raw.domain as Domain,
    question: questionText,
    options,
    correct,
    optionExplanations: optionExplanations ?? options.map(() => ""),
    docs,
  };
  if (explanation) question.explanation = explanation;
  if (source) question.source = source;
  if (typeof raw.taskStatement === "string" && TASK_STATEMENT_PATTERN.test(raw.taskStatement)) {
    question.taskStatement = raw.taskStatement;
  }
  if (scenario) question.scenario = scenario;
  return question;
}

function readScenarios(data: Record<string, unknown>, errors: string[]): Scenario[] {
  const scenarios: Scenario[] = [];
  if (data.scenarios === undefined || data.scenarios === null) return scenarios;
  if (!Array.isArray(data.scenarios)) {
    errors.push("scenarios must be a list of { id, title, description }.");
    return scenarios;
  }
  data.scenarios.forEach((scenario: unknown, index) => {
    const label = `scenarios[${index}]`;
    if (!isPlainObject(scenario) || !isImportId(scenario.id)) {
      errors.push(`${label} needs an id (letters, digits, - and _).`);
      return;
    }
    if (scenarios.some((item) => item.id === scenario.id)) {
      errors.push(`${label}: the id "${scenario.id}" is used twice.`);
      return;
    }
    const title = readText(scenario.title, `${label}.title`, IMPORT_LIMITS.TITLE, true, errors);
    const description = readText(
      scenario.description,
      `${label}.description`,
      IMPORT_LIMITS.QUESTION,
      true,
      errors,
    );
    scenarios.push({ id: scenario.id, title: title ?? "", description: description ?? "" });
  });
  return scenarios;
}

export function validateCatalogJson(data: unknown, takenIds: string[] = []): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!isPlainObject(data)) {
    return {
      catalog: null,
      errors: ["The file must contain one JSON object with id, title and questions."],
      warnings,
    };
  }

  if (!isImportId(data.id)) {
    errors.push(
      "id is missing or has characters other than letters, digits, - and _ (at most 64).",
    );
  } else if (takenIds.includes(data.id) || data.id === GLOSSARY_CATALOG_ID) {
    errors.push(
      `id "${data.id}" is used by a built-in catalog or the glossary. Choose another id.`,
    );
  }
  const title = readText(data.title, "title", IMPORT_LIMITS.TITLE, true, errors);
  const description = readText(
    data.description,
    "description",
    IMPORT_LIMITS.DESCRIPTION,
    false,
    errors,
  );
  const basedOn = readText(data.basedOn, "basedOn", IMPORT_LIMITS.LABEL, false, errors);

  const catalog: Catalog = {
    id: typeof data.id === "string" ? data.id : "",
    title: title ?? "",
    description: description ?? "",
    scenarios: [],
    questions: [],
  };
  if (basedOn) catalog.basedOn = basedOn;
  for (const field of ["createdAt", "sourcesCheckedAt"] as const) {
    const value = data[field];
    if (value === undefined || value === null) continue;
    if (typeof value === "string" && DATE_PATTERN.test(value)) {
      catalog[field] = value;
    } else {
      warnings.push(`${field} was ignored: use a date like 2026-10-20.`);
    }
  }
  catalog.scenarios = readScenarios(data, errors);

  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    errors.push("questions must be a list with at least one question.");
    return { catalog: null, errors, warnings };
  }
  if (data.questions.length > IMPORT_LIMITS.MAX_QUESTIONS) {
    errors.push(
      `The file has ${data.questions.length} questions, at most ${IMPORT_LIMITS.MAX_QUESTIONS} are allowed.`,
    );
    return { catalog: null, errors, warnings };
  }

  const scenarioIds = catalog.scenarios?.map((scenario) => scenario.id) ?? [];
  const seen = new Set<string>();
  data.questions.forEach((raw: unknown, position) => {
    const question = readQuestion(raw, position, scenarioIds, errors, warnings);
    if (!question) return;
    if (seen.has(question.id)) {
      errors.push(
        `Question ${position + 1} (${question.id}): this id is used twice. Every question needs its own id.`,
      );
      return;
    }
    seen.add(question.id);
    catalog.questions.push(question);
  });

  return { catalog: errors.length > 0 ? null : catalog, errors, warnings };
}

/* Imported catalogs are checked again on every load, so damaged or edited data never reaches the app.
   skipped lists the ids of stored catalogs that failed the check (their data stays in storage). */
export function loadImportedCatalogs(takenIds: string[]): {
  catalogs: Catalog[];
  skipped: string[];
} {
  const stored = loadImportedRaw();
  const catalogs: Catalog[] = [];
  const skipped: string[] = [];
  for (const [id, raw] of Object.entries(stored)) {
    const { catalog } = validateCatalogJson(raw, takenIds);
    if (catalog && catalog.id === id) {
      catalogs.push({ ...catalog, imported: true });
    } else {
      skipped.push(id);
    }
  }
  return { catalogs, skipped };
}
