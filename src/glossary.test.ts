import { beforeEach, describe, expect, it } from "vitest";
import {
  MASK_TEXT,
  MAX_TERM_REPEATS,
  answerTerm,
  glossaryCountLabel,
  glossaryCounts,
  glossaryDomainProgress,
  glossaryProgress,
  gradeTerm,
  groupTerms,
  isFirstAnswer,
  isRepeat,
  isRoundDone,
  maskTerm,
  roundResult,
  searchTerms,
  selectTerms,
  startGlossaryRound,
  termBox,
  termsForFilter,
} from "./glossary";
import { GLOSSARY_CATALOG_ID, deviceId, progressEntry, progressKey } from "./storage";
import type { GlossaryTerm, ProgressMap } from "./types";

function term(id: string, name: string, domain: GlossaryTerm["domain"] = "D1"): GlossaryTerm {
  return {
    id,
    domain,
    taskId: "1.1",
    term: name,
    definition: `Definition of ${name}.`,
    remember: `Remember ${name}.`,
    source: "file.md",
  };
}

const TERMS = [
  term("gl-d1-001", "stop_reason"),
  term("gl-d1-002", "Agentic loop"),
  term("gl-d2-001", "tool_choice", "D2"),
  term("gl-d3-001", "CLAUDE.md", "D3"),
];

// A deterministic "random": keeps the order of shuffle stable enough for the checks below
const fixedRandom = () => 0.5;

function progressWith(boxes: Record<string, number>): ProgressMap {
  const progress: ProgressMap = {};
  for (const [id, box] of Object.entries(boxes)) {
    progress[progressKey(GLOSSARY_CATALOG_ID, id)] = {
      box,
      right: 0,
      wrong: 0,
      last: 1,
      byDevice: {},
    };
  }
  return progress;
}

beforeEach(() => localStorage.clear());

describe("termsForFilter and glossaryCounts", () => {
  it("returns every term for all and one domain otherwise", () => {
    expect(termsForFilter(TERMS, "all")).toHaveLength(4);
    expect(termsForFilter(TERMS, "D1").map((item) => item.id)).toEqual(["gl-d1-001", "gl-d1-002"]);
    expect(termsForFilter(TERMS, "D5")).toEqual([]);
  });

  it("counts terms per filter", () => {
    expect(glossaryCounts(TERMS)).toEqual({ all: 4, D1: 2, D2: 1, D3: 1, D4: 0, D5: 0 });
  });
});

describe("searchTerms", () => {
  it("finds a term by its name regardless of case", () => {
    expect(searchTerms(TERMS, "STOP_REASON").map((item) => item.id)).toEqual(["gl-d1-001"]);
  });

  it("needs every word of the query", () => {
    expect(searchTerms(TERMS, "agentic loop")).toHaveLength(1);
    expect(searchTerms(TERMS, "agentic stop_reason")).toEqual([]);
  });

  it("searches the definition, the remember line and the example", () => {
    const withExample: GlossaryTerm = {
      ...term("gl-d4-001", "Prefill", "D4"),
      example: "assistant turn",
    };
    expect(searchTerms([withExample], "assistant turn")).toHaveLength(1);
    expect(searchTerms([withExample], "remember prefill")).toHaveLength(1);
    expect(searchTerms([withExample], "definition of")).toHaveLength(1);
  });

  it("returns nothing for a query without a match", () => {
    expect(searchTerms(TERMS, "zzzz")).toEqual([]);
  });

  it("matches everything while the query is too short", () => {
    expect(searchTerms(TERMS, "s")).toHaveLength(4);
    expect(searchTerms(TERMS, "  ")).toHaveLength(4);
  });
});

describe("groupTerms", () => {
  it("groups by domain in order, sorts by term and leaves empty domains out", () => {
    const groups = groupTerms([term("b", "Zeta", "D3"), term("a", "alpha", "D3"), ...TERMS]);
    expect(groups.map((group) => group.domain)).toEqual(["D1", "D2", "D3"]);
    expect(groups[2]?.terms.map((item) => item.term)).toEqual(["alpha", "CLAUDE.md", "Zeta"]);
  });

  it("returns no groups for no terms", () => {
    expect(groupTerms([])).toEqual([]);
  });
});

describe("glossaryProgress", () => {
  it("counts seen and safe terms", () => {
    const progress = progressWith({ "gl-d1-001": 1, "gl-d1-002": 4, "gl-d2-001": 5 });
    expect(glossaryProgress(TERMS, progress)).toEqual({ total: 4, seen: 3, safe: 2 });
  });

  it("is zero without progress", () => {
    expect(glossaryProgress(TERMS, {})).toEqual({ total: 4, seen: 0, safe: 0 });
  });
});

describe("glossaryDomainProgress", () => {
  it("counts seen and safe terms per domain and leaves empty domains out", () => {
    const progress = progressWith({ "gl-d1-001": 4, "gl-d1-002": 1, "gl-d3-001": 5 });
    expect(glossaryDomainProgress(TERMS, progress)).toEqual([
      { domain: "D1", total: 2, seen: 2, safe: 1 },
      { domain: "D2", total: 1, seen: 0, safe: 0 },
      { domain: "D3", total: 1, seen: 1, safe: 1 },
    ]);
  });

  it("returns nothing without terms", () => {
    expect(glossaryDomainProgress([], {})).toEqual([]);
  });
});

describe("selectTerms", () => {
  it("takes new terms and box 1 before higher boxes", () => {
    const progress = progressWith({ "gl-d1-001": 5, "gl-d1-002": 1, "gl-d2-001": 3 });
    const ids = selectTerms(TERMS, progress, 2, "all", fixedRandom).map((item) => item.id);
    expect(ids).toHaveLength(2);
    expect(ids).toContain("gl-d1-002");
    expect(ids).toContain("gl-d3-001");
  });

  it("orders the rest from the lowest box up", () => {
    const progress = progressWith({
      "gl-d1-001": 5,
      "gl-d1-002": 2,
      "gl-d2-001": 4,
      "gl-d3-001": 3,
    });
    const ids = selectTerms(TERMS, progress, 4, "all", fixedRandom).map((item) => item.id);
    expect(ids).toEqual(["gl-d1-002", "gl-d3-001", "gl-d2-001", "gl-d1-001"]);
  });

  it("returns all terms when the round is larger than the list", () => {
    expect(selectTerms(TERMS, {}, 10, "all")).toHaveLength(4);
  });

  it("works when every term is in box 5", () => {
    const progress = progressWith({
      "gl-d1-001": 5,
      "gl-d1-002": 5,
      "gl-d2-001": 5,
      "gl-d3-001": 5,
    });
    expect(selectTerms(TERMS, progress, 3, "all")).toHaveLength(3);
  });

  it("limits the choice to one domain and returns nothing for an empty one", () => {
    expect(selectTerms(TERMS, {}, 5, "D1").every((item) => item.domain === "D1")).toBe(true);
    expect(selectTerms(TERMS, {}, 5, "D4")).toEqual([]);
  });

  it("returns nothing for a size of zero", () => {
    expect(selectTerms(TERMS, {}, 0, "all")).toEqual([]);
  });
});

describe("gradeTerm", () => {
  it("moves a new term to box 2 when it was known", () => {
    const progress: ProgressMap = {};
    gradeTerm(progress, "gl-d1-001", true, 50);
    expect(termBox(progress, "gl-d1-001")).toBe(2);
    expect(progressEntry(progress, GLOSSARY_CATALOG_ID, "gl-d1-001")).toMatchObject({
      last: 50,
      right: 1,
      wrong: 0,
    });
  });

  it("moves a known term up one box and stops at box 5", () => {
    const progress = progressWith({ "gl-d1-001": 3, "gl-d1-002": 5 });
    gradeTerm(progress, "gl-d1-001", true);
    gradeTerm(progress, "gl-d1-002", true);
    expect(termBox(progress, "gl-d1-001")).toBe(4);
    expect(termBox(progress, "gl-d1-002")).toBe(5);
  });

  it("sends a term that was not known to box 1 and counts it as wrong", () => {
    const progress = progressWith({ "gl-d1-001": 4 });
    gradeTerm(progress, "gl-d1-001", false);
    expect(termBox(progress, "gl-d1-001")).toBe(1);
    expect(progressEntry(progress, GLOSSARY_CATALOG_ID, "gl-d1-001").wrong).toBe(1);
  });

  it("counts the answer for this device", () => {
    const progress: ProgressMap = {};
    gradeTerm(progress, "gl-d1-001", true);
    gradeTerm(progress, "gl-d1-001", false);
    expect(progressEntry(progress, GLOSSARY_CATALOG_ID, "gl-d1-001").byDevice[deviceId()]).toEqual({
      right: 1,
      wrong: 1,
    });
  });

  it("does not touch the progress of questions", () => {
    const progress: ProgressMap = { "core::q1": progressWith({ q1: 2 })["glossary::q1"]! };
    gradeTerm(progress, "gl-d1-001", true);
    expect(Object.keys(progress).sort()).toEqual(["core::q1", "glossary::gl-d1-001"]);
  });
});

describe("maskTerm", () => {
  it("hides the term and keeps the other words", () => {
    expect(maskTerm("The stop_reason tells why it stopped.", "stop_reason")).toBe(
      `The ${MASK_TEXT} tells why it stopped.`,
    );
  });

  it("hides a term with a dot", () => {
    expect(maskTerm("Put it in CLAUDE.md or claude.md.", "CLAUDE.md")).toBe(
      `Put it in ${MASK_TEXT} or ${MASK_TEXT}.`,
    );
  });

  it("hides every occurrence and a plural", () => {
    expect(maskTerm("A hook runs. Two hooks run. Hook!", "Hook")).toBe(
      `A ${MASK_TEXT} runs. Two ${MASK_TEXT} run. ${MASK_TEXT}!`,
    );
  });

  it("hides both parts of a term with a bracket", () => {
    expect(maskTerm("The Task tool starts a subagent.", "Subagent (Task tool)")).toBe(
      `The ${MASK_TEXT} starts a ${MASK_TEXT}.`,
    );
  });

  it("hides the alternatives of a term with a slash", () => {
    expect(maskTerm("Use PreToolUse or PostToolUse.", "PreToolUse / PostToolUse")).toBe(
      `Use ${MASK_TEXT} or ${MASK_TEXT}.`,
    );
  });

  it("keeps a slash without spaces inside the name", () => {
    expect(maskTerm("Run /clear to clear the context.", "/clear")).toBe(
      `Run ${MASK_TEXT} to clear the context.`,
    );
    expect(maskTerm("Files in .claude/rules/ hold rules.", ".claude/rules/")).toBe(
      `Files in ${MASK_TEXT} hold rules.`,
    );
    expect(maskTerm("A pass/fail check; pass or fail.", "pass/fail check")).toBe(
      `A ${MASK_TEXT}; pass or fail.`,
    );
  });

  it("hides terms with leading dashes, a dollar sign or a plus", () => {
    expect(maskTerm("Pass --json-schema here.", "--json-schema")).toBe(`Pass ${MASK_TEXT} here.`);
    expect(maskTerm("Use $ARGUMENTS or $0.", "$ARGUMENTS")).toBe(`Use ${MASK_TEXT} or $0.`);
    expect(maskTerm("Press shift+tab twice.", "Shift+Tab")).toBe(`Press ${MASK_TEXT} twice.`);
  });

  it("hides a term with a wildcard and a hyphenated term", () => {
    expect(maskTerm("Allow mcp__github__* now.", "mcp__github__*")).toBe(`Allow ${MASK_TEXT} now.`);
    expect(maskTerm("The allowed-tools field, not allowedTools.", "allowed-tools")).toBe(
      `The ${MASK_TEXT} field, not allowedTools.`,
    );
  });

  it("does not hide a word that only contains the term", () => {
    expect(maskTerm("A hooking mechanism.", "hook")).toBe("A hooking mechanism.");
  });

  it("hides the longer name first, so no half word stays", () => {
    expect(maskTerm("Tool use and tool use loop.", "tool use loop")).toBe(
      `Tool use and ${MASK_TEXT}.`,
    );
  });

  it("returns the text unchanged when the term does not occur", () => {
    expect(maskTerm("Nothing here.", "stop_reason")).toBe("Nothing here.");
  });
});

describe("a round", () => {
  function round() {
    return startGlossaryRound(TERMS, {}, 3, "all", "term-to-definition", fixedRandom);
  }

  it("starts with the chosen number of terms", () => {
    const started = round();
    expect(started.total).toBe(3);
    expect(started.queue).toHaveLength(3);
    expect(started.direction).toBe("term-to-definition");
    expect(isRoundDone(started)).toBe(false);
  });

  it("is done at once when the filter has no term", () => {
    const empty = startGlossaryRound(TERMS, {}, 3, "D5", "definition-to-term");
    expect(empty.total).toBe(0);
    expect(isRoundDone(empty)).toBe(true);
  });

  it("removes a known term and records the first answer", () => {
    const started = round();
    const id = started.queue[0]!;
    const next = answerTerm(started, id, true);
    expect(next.queue).toHaveLength(2);
    expect(next.firstKnew[id]).toBe(true);
    expect(isFirstAnswer(next, id)).toBe(false);
  });

  it("puts a term that was not known at the end", () => {
    const started = round();
    const [first, ...others] = started.queue;
    const next = answerTerm(started, first!, false);
    expect(next.queue).toEqual([...others, first]);
    expect(next.repeats[first!]).toBe(1);
    expect(isRepeat(next, first!)).toBe(true);
    expect(next.total).toBe(3);
  });

  it("lets a term come back only MAX_TERM_REPEATS times", () => {
    let current = startGlossaryRound([TERMS[0]!], {}, 1, "all", "term-to-definition");
    for (let attempt = 0; attempt <= MAX_TERM_REPEATS; attempt += 1) {
      current = answerTerm(current, "gl-d1-001", false);
    }
    expect(isRoundDone(current)).toBe(true);
  });

  it("keeps the first answer when a repeat is known", () => {
    let current = startGlossaryRound([TERMS[0]!], {}, 1, "all", "term-to-definition");
    current = answerTerm(current, "gl-d1-001", false);
    current = answerTerm(current, "gl-d1-001", true);
    expect(current.firstKnew["gl-d1-001"]).toBe(false);
    expect(isRoundDone(current)).toBe(true);
  });

  it("ignores an answer for a term that is not the current one", () => {
    const started = round();
    const other = started.queue[1]!;
    expect(answerTerm(started, other, true)).toBe(started);
  });

  it("sums up the first answers", () => {
    let current = startGlossaryRound(TERMS, {}, 3, "all", "term-to-definition", fixedRandom);
    const ids = [...current.queue];
    current = answerTerm(current, ids[0]!, true);
    current = answerTerm(current, ids[1]!, false);
    current = answerTerm(current, ids[2]!, true);
    expect(roundResult(current)).toEqual({ total: 3, knewFirst: 2, missed: [ids[1]] });
  });
});

describe("glossaryCountLabel", () => {
  it("says none, one and many", () => {
    expect(glossaryCountLabel(0)).toBe("No terms yet");
    expect(glossaryCountLabel(1)).toBe("1 term");
    expect(glossaryCountLabel(60)).toBe("60 terms");
  });
});
