import { describe, expect, it } from "vitest";
import { DOMAINS } from "../config";
import { maskTerm } from "../glossary";
import { GLOSSARY } from "./glossary";
import { TASK_STATEMENTS } from "./task-statements";

const MIN_TERMS_PER_DOMAIN = 20;
const MIN_TERMS_PER_TASK = 4;
const MIN_TERMS = 115;
const MAX_TERMS = 130;
const SENTENCE_MARKS = /[\s.,;:!?"'()]+/g;
const DOCS_CACHE_FILE =
  /^(code|platform)\.claude\.com_[\w.-]+\.md$|^modelcontextprotocol\.io_[\w.-]+\.md$/;

describe("glossary data", () => {
  it("has unique ids that follow the pattern and the domain", () => {
    const ids = GLOSSARY.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const item of GLOSSARY) {
      expect(item.id).toMatch(/^gl-d[1-5]-\d{3}$/);
      expect(item.id).toBe(`gl-${item.domain.toLowerCase()}-${item.id.slice(-3)}`);
    }
  });

  it("has unique terms", () => {
    const names = GLOSSARY.map((item) => item.term.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
  });

  it("uses valid domains and gives each at least twenty terms", () => {
    for (const domain of DOMAINS) {
      expect(GLOSSARY.filter((item) => item.domain === domain).length).toBeGreaterThanOrEqual(
        MIN_TERMS_PER_DOMAIN,
      );
    }
    for (const item of GLOSSARY) expect(DOMAINS).toContain(item.domain);
  });

  it("has a term, a definition, a remember line and a source on every entry", () => {
    for (const item of GLOSSARY) {
      expect(item.term.trim(), item.id).not.toBe("");
      expect(item.definition.trim(), item.id).not.toBe("");
      expect(item.remember.trim(), item.id).not.toBe("");
      expect(item.source.trim(), item.id).not.toBe("");
      if (item.example !== undefined) expect(item.example.trim(), item.id).not.toBe("");
    }
  });

  it("names a task statement that exists, in the domain of the term", () => {
    for (const item of GLOSSARY) {
      expect(TASK_STATEMENTS, item.id).toHaveProperty(item.taskId);
      expect(item.taskId.startsWith(item.domain.slice(1)), item.id).toBe(true);
    }
  });

  it("gives every task statement at least four terms", () => {
    for (const taskId of Object.keys(TASK_STATEMENTS)) {
      const count = GLOSSARY.filter((item) => item.taskId === taskId).length;
      expect(count, taskId).toBeGreaterThanOrEqual(MIN_TERMS_PER_TASK);
    }
  });

  it("names a file of the docs cache as the source", () => {
    for (const item of GLOSSARY) expect(item.source, item.id).toMatch(DOCS_CACHE_FILE);
  });

  it("does not show the term in its masked definition", () => {
    for (const item of GLOSSARY) {
      const words = ` ${maskTerm(item.definition, item.term).replace(SENTENCE_MARKS, " ")} `;
      expect(words.toLowerCase(), item.id).not.toContain(` ${item.term.toLowerCase()} `);
    }
  });

  it("has 115 to 130 terms", () => {
    expect(GLOSSARY.length).toBeGreaterThanOrEqual(MIN_TERMS);
    expect(GLOSSARY.length).toBeLessThanOrEqual(MAX_TERMS);
  });
});
