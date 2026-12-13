/* Catalog check against the local sources: every source quote must appear verbatim in the Exam Guide and every
   docs quote in the cached page. Run it with `npm run check-catalog`.
   docs/ is local only (ignored by git), so without it the whole file is skipped, also on CI. Style findings
   (explanation length, short questions, a correct option that echoes the quote) are printed as warnings. */
import { describe, expect, it } from "vitest";
import { CORE_CATALOG } from "../src/data/core";
import type { Question } from "../src/types";

// Vite reads the local files at build time. Without docs/ the globs are empty, which skips the checks.
const rawFiles = (matches: Record<string, unknown>) => matches as Record<string, string>;
const GUIDE_FILES = rawFiles(
  import.meta.glob("../docs/official/CCAR-F-Exam-Guide.txt", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
);
const DOCS_CACHE_FILES = rawFiles(
  import.meta.glob("../docs/official/docs-cache/*", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
);
const OBJECTIVES_FILES = rawFiles(
  import.meta.glob("../docs/exam-objectives.json", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
);
const DOCS_CACHE_PATH = "../docs/official/docs-cache/";
const GUIDE_TEXT = Object.values(GUIDE_FILES)[0];
const OBJECTIVES_TEXT = Object.values(OBJECTIVES_FILES)[0];

const MIN_PER_TOPIC = 4; // target: every task statement and objective has at least this many questions
const MIN_CONTENT_WORD_LENGTH = 5;
const SHORT_STEM_WORDS = 40;
const MAX_SHORT_SHARE = 0.2;
const MIN_OPTION_WORDS = 12;
const MIN_EXPLANATION_WORDS = 40;
const MAX_EXPLANATION_WORDS = 100;
const ECHO_SHARE = 0.34;
const COPY_SHARE = 0.5;
const LONGEST_OPTION_FACTOR = 1.25;

/* PDF ligatures, page markers, line breaks and hyphenated line ends */
function normalize(text: string): string {
  return text
    .replace(/ﬀ/g, "ff")
    .replace(/ﬁ/g, "fi")
    .replace(/ﬂ/g, "fl")
    .replace(/ﬃ/g, "ffi")
    .replace(/ﬄ/g, "ffl")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/Claude Certification Program Exam guide/g, " ")
    .replace(/===== PAGE \d+ =====/g, " ")
    .replace(/-\s*\n\s*/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeMarkdown(text: string): string {
  return normalize(
    text
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // [text](link) -> text
      .replace(/[`*]/g, "") // code ticks and emphasis
      .replace(/^\s*>\s?/gm, "") // block quotes
      .replace(/^\s*[-+]\s+/gm, ""), // list bullets
  );
}

const contentWords = (text: string): string[] =>
  Array.from(
    new Set(
      normalize(text)
        .toLowerCase()
        .split(/[^a-z0-9_]+/)
        .filter((word) => word.length >= MIN_CONTENT_WORD_LENGTH),
    ),
  );

const wordCount = (text: string): number => text.trim().split(/\s+/).length;

interface SampleOption {
  text: string;
  words: Set<string>;
}

/* Options of the guide's 12 sample questions (section 9), for the copy check */
function sampleOptionsOf(rawGuide: string): SampleOption[] {
  const section = rawGuide.slice(
    rawGuide.indexOf("9. Sample Questions"),
    rawGuide.indexOf("10. How the Exam Is Scored"),
  );
  const options: SampleOption[] = [];
  section.split(/\n(?=[A-D]\.)|Correct Answer:/).forEach((chunk) => {
    const match = /^([A-D])\.([\s\S]*)/.exec(chunk.trim());
    if (!match) return;
    const text = normalize((match[2] ?? "").split(/\n(?=Question \d|Scenario:)/)[0] ?? "");
    options.push({ text, words: new Set(contentWords(text)) });
  });
  return options;
}

describe.skipIf(GUIDE_TEXT === undefined)("core catalog against the local sources", () => {
  const rawGuide = GUIDE_TEXT ?? "";
  const guide = normalize(rawGuide);
  const sampleOptions = sampleOptionsOf(rawGuide);
  const docsIndexText = DOCS_CACHE_FILES[`${DOCS_CACHE_PATH}index.json`];
  const docsIndex: Record<string, { file: string }> = docsIndexText
    ? JSON.parse(docsIndexText)
    : {};
  const docsText = new Map<string, string>();

  function cachedDoc(url: string): string | null {
    const entry = docsIndex[url];
    if (!entry) return null;
    if (!docsText.has(url)) {
      docsText.set(
        url,
        normalizeMarkdown(DOCS_CACHE_FILES[`${DOCS_CACHE_PATH}${entry.file}`] ?? ""),
      );
    }
    return docsText.get(url) ?? null;
  }

  const scenarioIds = (CORE_CATALOG.scenarios ?? []).map((scenario) => scenario.id);
  const questions = CORE_CATALOG.questions;

  // Problems of one question, as text. An empty list means the question is fine.
  function problemsOf(question: Question): string[] {
    const problems: string[] = [];
    const fail = (message: string) => problems.push(message);
    const optionCount = question.options.length;

    if (question.scenario && !scenarioIds.includes(question.scenario)) {
      fail(`unknown scenario ${question.scenario}`);
    }
    if (question.correct.length === 1 && optionCount !== 4) {
      fail(`single choice needs 4 options, has ${optionCount}`);
    }
    if (question.correct.length > 1 && !/\(Select \d\)/.test(question.question)) {
      fail("multiple response question must say (Select N)");
    }
    if (question.optionExplanations.length !== optionCount) {
      fail("one explanation per option needed");
    }
    question.correct.forEach((index) => {
      if (!Number.isInteger(index) || index < 0 || index >= optionCount) {
        fail(`correct index out of range: ${index}`);
      }
    });
    // The app labels answers itself, so explanations must not repeat "Correct:" or "Wrong:".
    question.optionExplanations.forEach((explanation, index) => {
      if (/^(Correct|Wrong)\b/.test(explanation)) {
        fail(`explanation ${index} should not start with Correct/Wrong`);
      }
    });
    if (typeof question.explanation !== "string" || !question.explanation.trim()) {
      fail("explanation (why the correct answer is right) is required");
    }

    (question.docs ?? []).forEach((doc, index) => {
      if (!doc.url || !doc.label || !doc.quote) {
        fail(`docs entry ${index} needs label, url and quote`);
        return;
      }
      const text = cachedDoc(doc.url);
      if (text === null) {
        fail(`docs entry ${index}: page not in docs-cache/index.json: ${doc.url}`);
      } else if (!text.includes(normalizeMarkdown(doc.quote))) {
        fail(`docs entry ${index}: quote not found verbatim in ${doc.url}: "${doc.quote}"`);
      }
    });

    if (!question.source?.url || !question.source.label) {
      fail("source with label and url is required");
    } else if (!question.source.quote) {
      fail("source.quote is required");
    } else if (!guide.includes(normalize(question.source.quote))) {
      fail(`quote not found verbatim in the Exam Guide: "${question.source.quote}"`);
    }
    return problems;
  }

  // Style findings that do not fail the check
  function warningsOf(question: Question): string[] {
    const warnings: string[] = [];
    const stemWords = wordCount(question.question);
    const optionWords = question.options.map(wordCount);
    const averageOptionWords =
      optionWords.reduce((sum, value) => sum + value, 0) / optionWords.length;
    if (stemWords >= SHORT_STEM_WORDS && averageOptionWords < MIN_OPTION_WORDS) {
      warnings.push(
        `options average ${averageOptionWords.toFixed(1)} words (exam style: about 15–25)`,
      );
    }

    // A trailing "Note: …" about differences to the current docs is intentional and not counted
    const mainPart = (question.explanation ?? "").split(/ Note: /)[0] ?? "";
    const explanationWords = wordCount(mainPart);
    if (explanationWords < MIN_EXPLANATION_WORDS || explanationWords > MAX_EXPLANATION_WORDS) {
      warnings.push(`explanation has ${explanationWords} words (target 40–100)`);
    }

    // The correct option should be phrased in scenario terms, not echo the guide's wording.
    const quoteWords = contentWords(question.source?.quote ?? "");
    question.correct.forEach((index) => {
      const words = new Set(contentWords(question.options[index] ?? ""));
      const shared = quoteWords.filter((word) => words.has(word));
      if (quoteWords.length >= 4 && shared.length / quoteWords.length > ECHO_SHARE) {
        warnings.push(`correct option echoes the guide quote (${shared.join(", ")})`);
      }
    });

    // Do not copy options from the guide's sample questions (section 9).
    question.options.forEach((option, index) => {
      const words = contentWords(option);
      if (words.length < MIN_CONTENT_WORD_LENGTH) return;
      sampleOptions.forEach((sample) => {
        const shared = words.filter((word) => sample.words.has(word));
        if (shared.length / words.length > COPY_SHARE) {
          warnings.push(
            `option ${index} resembles a sample-question option ("${sample.text.slice(0, 60)}…")`,
          );
        }
      });
    });

    // Surface cue: the correct option should not stand out as clearly the longest.
    const [onlyCorrect] = question.correct;
    if (question.correct.length === 1 && onlyCorrect !== undefined) {
      const lengths = question.options.map((option) => option.length);
      const longestOther = Math.max(...lengths.filter((_, index) => index !== onlyCorrect));
      if ((lengths[onlyCorrect] ?? 0) > longestOther * LONGEST_OPTION_FACTOR) {
        warnings.push("correct option is clearly the longest");
      }
    }
    return warnings;
  }

  it("has no problems in any question", () => {
    const problems = questions.flatMap((question) =>
      problemsOf(question).map((problem) => `${question.id}: ${problem}`),
    );
    expect(problems).toEqual([]);
  });

  it("prints style warnings and the coverage of task statements and objectives", () => {
    const warnings = questions.flatMap((question) =>
      warningsOf(question).map((warning) => `${question.id}: ${warning}`),
    );
    const shortQuestions = questions.filter(
      (question) => wordCount(question.question) < SHORT_STEM_WORDS,
    ).length;
    if (shortQuestions / questions.length > MAX_SHORT_SHARE) {
      warnings.push(`catalog: ${shortQuestions} short questions, target at most about 20%`);
    }

    const statements = Array.from(new Set(guide.match(/Task Statement \d\.\d+/g) ?? [])).map(
      (match) => match.replace("Task Statement ", ""),
    );
    const perStatement = new Map<string, number>();
    questions.forEach((question) => {
      const id = /Task Statement (\d\.\d+)/.exec(question.source?.label ?? "")?.[1];
      if (id) perStatement.set(id, (perStatement.get(id) ?? 0) + 1);
    });
    const thinStatements = statements.filter((id) => (perStatement.get(id) ?? 0) < MIN_PER_TOPIC);

    const objectiveLine = (): string[] => {
      if (OBJECTIVES_TEXT === undefined) return [];
      const { objectives } = JSON.parse(OBJECTIVES_TEXT) as { objectives: { id: string }[] };
      const perObjective = new Map<string, number>();
      questions.forEach((question) =>
        (question.objectives ?? []).forEach((id) =>
          perObjective.set(id, (perObjective.get(id) ?? 0) + 1),
        ),
      );
      const thin = objectives.filter(
        (objective) => (perObjective.get(objective.id) ?? 0) < MIN_PER_TOPIC,
      );
      return [
        `Objectives below ${MIN_PER_TOPIC} questions (${thin.length}): ${thin.map((o) => o.id).join(" ")}`,
      ];
    };

    const lines = [
      `${questions.length} questions checked, ${shortQuestions} short.`,
      `Task statements below ${MIN_PER_TOPIC} questions (${thinStatements.length} of ${statements.length}): ` +
        thinStatements.map((id) => `${id}:${perStatement.get(id) ?? 0}`).join(" "),
      ...objectiveLine(),
      ...warnings.map((warning) => `  warning: ${warning}`),
    ];
    console.info(lines.join("\n"));
    expect(lines.length).toBeGreaterThan(0);
  });

  it.skipIf(OBJECTIVES_TEXT === undefined)("tags only objectives that exist", () => {
    const { objectives } = JSON.parse(OBJECTIVES_TEXT ?? "{}") as {
      objectives: { id: string }[];
    };
    const known = new Set(objectives.map((objective) => objective.id));
    const unknown = questions.flatMap((question) =>
      (question.objectives ?? [])
        .filter((id) => !known.has(id))
        .map((id) => `${question.id}: unknown objective ${id}`),
    );
    expect(unknown).toEqual([]);
  });
});
