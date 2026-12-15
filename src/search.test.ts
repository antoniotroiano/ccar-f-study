import { describe, expect, it } from "vitest";
import {
  SEARCH_EXAMPLES,
  SEARCH_MAX_QUESTIONS,
  noteDomainOf,
  questionMatches,
  searchContent,
  type SearchableNotes,
} from "./search";
import { makeCatalog, makeQuestion } from "./test-helpers";

const NOTES: SearchableNotes = {
  D1: {
    topics: [
      {
        id: "1.1",
        title: "Agentic loops",
        points: ["Stop when stop_reason is end_turn"],
        traps: [{ wrong: "Parse the text for done", why: "Fragile termination signal" }],
        current: "Loop limits are a safety net",
      },
      { id: "1.2", title: "Coordinator patterns", points: ["Delegate to subagents"], traps: [] },
    ],
  },
  D3: {
    topics: [
      { id: "3.2", title: "Slash commands", points: ["Live in .claude/commands"], traps: [] },
    ],
  },
};

const CATALOG = makeCatalog([
  makeQuestion("q1", {
    question: "Which hook blocks a tool call?",
    explanation: "PreToolUse can block.",
  }),
  makeQuestion("q2", {
    question: "Another topic",
    optionExplanations: ["", "uses MCP resources", "", ""],
  }),
]);

describe("searchContent", () => {
  it("returns null for an empty query and for one character", () => {
    expect(searchContent("", NOTES, [CATALOG])).toBeNull();
    expect(searchContent("a", NOTES, [CATALOG])).toBeNull();
    expect(searchContent("   a  ", NOTES, [CATALOG])).toBeNull();
  });

  it("starts searching at two characters", () => {
    expect(searchContent("ab", NOTES, [CATALOG], {})).toEqual({
      topics: [],
      questions: [],
      moreQuestions: 0,
    });
  });

  it("finds a study note by its title", () => {
    const result = searchContent("agentic", NOTES, [CATALOG]);
    expect(result?.topics).toEqual([{ domain: "D1", id: "1.1", title: "Agentic loops" }]);
  });

  it("finds a study note by a point, a trap and the current section", () => {
    expect(searchContent("end_turn", NOTES, [])?.topics).toHaveLength(1);
    expect(searchContent("fragile", NOTES, [])?.topics).toHaveLength(1);
    expect(searchContent("safety net", NOTES, [])?.topics).toHaveLength(1);
  });

  it("matches regardless of case", () => {
    expect(searchContent("AGENTIC LOOPS", NOTES, [])?.topics).toHaveLength(1);
  });

  it("requires every word, in any order", () => {
    expect(searchContent("loops agentic", NOTES, [])?.topics).toHaveLength(1);
    expect(searchContent("agentic slash", NOTES, [])?.topics).toEqual([]);
  });

  it("finds a question by its text and by its explanation", () => {
    expect(searchContent("blocks a tool", NOTES, [CATALOG])?.questions).toHaveLength(1);
    expect(searchContent("pretooluse", NOTES, [CATALOG])?.questions[0]?.question.id).toBe("q1");
  });

  it("finds a question by an option explanation", () => {
    expect(searchContent("mcp resources", NOTES, [CATALOG])?.questions[0]?.question.id).toBe("q2");
  });

  it("returns the catalog with each question", () => {
    expect(searchContent("pretooluse", NOTES, [CATALOG])?.questions[0]?.catalog).toBe(CATALOG);
  });

  it("returns nothing for a query without matches", () => {
    expect(searchContent("zzzzz", NOTES, [CATALOG])).toEqual({
      topics: [],
      questions: [],
      moreQuestions: 0,
    });
  });

  it("works without any notes or catalogs", () => {
    expect(searchContent("agentic", {}, [])).toEqual({
      topics: [],
      questions: [],
      moreQuestions: 0,
    });
  });

  it("marks a question found only through its explanation", () => {
    const [hit] = searchContent("pretooluse", NOTES, [CATALOG])?.questions ?? [];
    expect(hit?.isStemMatch).toBe(false);
  });

  it("marks a question whose stem holds every word", () => {
    const [hit] = searchContent("hook blocks", NOTES, [CATALOG])?.questions ?? [];
    expect(hit?.isStemMatch).toBe(true);
  });

  it("skips catalogs made from another one, so no question shows twice", () => {
    const derived = makeCatalog(CATALOG.questions, { id: "core-d1", progressId: "core" });
    expect(searchContent("pretooluse", NOTES, [CATALOG, derived])?.questions).toHaveLength(1);
  });

  it("shows at most the limit and counts the rest", () => {
    const many = makeCatalog(
      Array.from({ length: SEARCH_MAX_QUESTIONS + 5 }, (_, index) =>
        makeQuestion(`m${index}`, { question: "common phrase" }),
      ),
    );
    const result = searchContent("common phrase", NOTES, [many]);
    expect(result?.questions).toHaveLength(SEARCH_MAX_QUESTIONS);
    expect(result?.moreQuestions).toBe(5);
  });
});

describe("noteDomainOf", () => {
  it("returns the domain of an existing note", () => {
    expect(noteDomainOf("3.2", NOTES)).toBe("D3");
  });

  it("returns null when the domain has no such note", () => {
    expect(noteDomainOf("3.9", NOTES)).toBeNull();
    expect(noteDomainOf("2.1", NOTES)).toBeNull();
  });
});

describe("searchContent with deep dives and build exercises", () => {
  const EXTRAS = {
    "1.2": {
      deepDive: {
        checked: "2026-12-13",
        sections: [{ heading: "Fan-out", paragraphs: ["Quokka agents report to one lead"] }],
      },
      buildIt: {
        goal: "Wire a lead to two workers",
        minutes: 30,
        outcomes: ["Explain handoffs"],
        steps: [
          { action: "Start a worker", why: "Isolation", expected: "Zebra output", hint: "Narwhal" },
        ],
      },
    },
  };

  it("finds a word that only appears in a deep dive", () => {
    const result = searchContent("quokka", NOTES, [], EXTRAS);
    expect(result?.topics.map((topic) => topic.id)).toEqual(["1.2"]);
  });

  it("finds words of the build exercise, goal, outcomes and steps", () => {
    for (const word of ["workers", "handoffs", "zebra", "narwhal"]) {
      expect(searchContent(word, NOTES, [], EXTRAS)?.topics.map((topic) => topic.id)).toEqual([
        "1.2",
      ]);
    }
  });

  it("still needs all words in the same note", () => {
    expect(searchContent("quokka loops", NOTES, [], EXTRAS)?.topics).toHaveLength(0);
  });

  it("changes nothing for a note without extras", () => {
    expect(searchContent("quokka", NOTES, [], {})?.topics).toHaveLength(0);
    expect(searchContent("end_turn", NOTES, [], EXTRAS)?.topics.map((topic) => topic.id)).toEqual([
      "1.1",
    ]);
  });
});

describe("SEARCH_EXAMPLES", () => {
  it("each example finds at least one study note", async () => {
    const { LEARN } = await import("./data/learn");
    for (const example of SEARCH_EXAMPLES) {
      expect(searchContent(example, LEARN, [])?.topics.length, example).toBeGreaterThan(0);
    }
  });
});

describe("questionMatches", () => {
  const question = makeQuestion("q", {
    question: "How does prompt caching work?",
    explanation: "Prefix reuse",
  });

  it("needs every word, in any case, in the question or its explanation", () => {
    expect(questionMatches(question, "PROMPT caching")).toBe(true);
    expect(questionMatches(question, "prefix")).toBe(true);
    expect(questionMatches(question, "caching hooks")).toBe(false);
  });

  it("matches everything while the text is too short", () => {
    expect(questionMatches(question, "")).toBe(true);
    expect(questionMatches(question, " z ")).toBe(true);
  });
});
