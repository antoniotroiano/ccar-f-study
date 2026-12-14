import { describe, expect, it } from "vitest";
import { LEARN_EXTRA, extrasOf } from "./learn-extra";
import { TASK_STATEMENTS } from "./task-statements";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DEEP_DIVE_WORDS = 2000;
const entries = Object.entries(LEARN_EXTRA);

function wordCount(texts: string[]): number {
  return texts.join(" ").split(/\s+/).filter(Boolean).length;
}

describe("study note extras", () => {
  it("only exist for task statements", () => {
    for (const [taskId] of entries) expect(TASK_STATEMENTS, taskId).toHaveProperty(taskId);
  });

  it("give every deep dive a check date and sections with a heading and a paragraph", () => {
    for (const [taskId, extras] of entries) {
      if (!extras.deepDive) continue;
      expect(extras.deepDive.checked, taskId).toMatch(DATE_PATTERN);
      expect(extras.deepDive.sections.length, taskId).toBeGreaterThan(0);
      for (const section of extras.deepDive.sections) {
        expect(section.heading.trim().length, taskId).toBeGreaterThan(0);
        expect(section.paragraphs.length, taskId).toBeGreaterThan(0);
        for (const paragraph of section.paragraphs) {
          expect(paragraph.trim().length, taskId).toBeGreaterThan(0);
        }
      }
    }
  });

  it("keeps every deep dive below the word limit", () => {
    for (const [taskId, extras] of entries) {
      const texts = (extras.deepDive?.sections ?? []).flatMap((section) => [
        section.heading,
        ...section.paragraphs,
      ]);
      expect(wordCount(texts), taskId).toBeLessThan(MAX_DEEP_DIVE_WORDS);
    }
  });

  it("fills every field of every build exercise", () => {
    for (const [taskId, extras] of entries) {
      const buildIt = extras.buildIt;
      if (!buildIt) continue;
      expect(buildIt.goal.trim().length, taskId).toBeGreaterThan(0);
      expect(buildIt.minutes, taskId).toBeGreaterThan(0);
      expect(buildIt.outcomes.length, taskId).toBeGreaterThan(0);
      expect(buildIt.steps.length, taskId).toBeGreaterThan(0);
      for (const text of buildIt.outcomes) expect(text.trim().length, taskId).toBeGreaterThan(0);
      for (const step of buildIt.steps) {
        for (const text of [step.action, step.why, step.expected, step.hint]) {
          expect(text.trim().length, taskId).toBeGreaterThan(0);
        }
      }
    }
  });

  it("gives every entry a deep dive or a build exercise", () => {
    for (const [taskId, extras] of entries) {
      expect(extras.deepDive ?? extras.buildIt, taskId).toBeDefined();
    }
  });

  it("covers every task statement with a deep dive and a build exercise", () => {
    const incomplete = Object.keys(TASK_STATEMENTS).filter((taskId) => {
      const extras = extrasOf(taskId);
      return !extras?.deepDive || !extras.buildIt;
    });
    expect(incomplete).toEqual([]);
    expect(entries).toHaveLength(Object.keys(TASK_STATEMENTS).length);
  });

  it("returns the extras of a task statement, and undefined for none", () => {
    const [firstId] = entries[0]!;
    expect(extrasOf(firstId)).toBe(LEARN_EXTRA[firstId]);
    expect(extrasOf("9.9")).toBeUndefined();
    expect(extrasOf("")).toBeUndefined();
    expect(extrasOf("toString")).toBeUndefined();
  });
});
