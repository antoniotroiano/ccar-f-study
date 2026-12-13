import { describe, expect, it } from "vitest";
import { DOMAINS } from "../config";
import legacyIds from "./legacy-ids.json";
import { LEARN } from "./learn";
import { TASK_STATEMENTS } from "./task-statements";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const PRACTICE_ID_PATTERN = /^[a-z0-9-]{1,40}$/; // the pattern storage uses when it reads ticked exercises
const topics = DOMAINS.flatMap((domain) =>
  LEARN[domain].topics.map((topic) => ({ domain, topic })),
);

describe("study notes", () => {
  it("has one note per task statement, 30 in total, with the ids of the old app", () => {
    expect(topics).toHaveLength(30);
    for (const domain of DOMAINS) {
      expect(LEARN[domain].topics.map((topic) => topic.id)).toEqual(
        (legacyIds.topics as Record<string, string[]>)[domain],
      );
    }
  });

  it("puts every note in the domain of its task statement", () => {
    for (const { domain, topic } of topics) {
      expect(topic.id.startsWith(domain.slice(1) + "."), topic.id).toBe(true);
      expect(TASK_STATEMENTS, topic.id).toHaveProperty(topic.id);
    }
  });

  it("gives every domain a check date", () => {
    for (const domain of DOMAINS) expect(LEARN[domain].checked).toMatch(DATE_PATTERN);
  });

  it("gives every note a title and points", () => {
    for (const { topic } of topics) {
      expect(topic.title.length, topic.id).toBeGreaterThan(0);
      expect(topic.points.length, topic.id).toBeGreaterThan(0);
    }
  });

  // A note without a link (5.5: the cached docs have no matching page) must say so in "current"
  it("links the documentation of every note, or says in 'current' why it cannot", () => {
    for (const { topic } of topics) {
      if (topic.docs.length === 0) expect(topic.current?.length, topic.id).toBeGreaterThan(0);
    }
    expect(topics.filter(({ topic }) => topic.docs.length === 0)).toHaveLength(1);
  });

  it("uses well-formed https links with a label for the documentation", () => {
    for (const { topic } of topics) {
      for (const doc of topic.docs) {
        expect(doc.label.length, topic.id).toBeGreaterThan(0);
        expect(doc.url, topic.id).toMatch(/^https:\/\/[^\s<>"']+$/);
      }
    }
  });

  it("gives every trap a wrong answer and a reason", () => {
    for (const { topic } of topics) {
      for (const trap of topic.traps) {
        expect(trap.wrong.length, topic.id).toBeGreaterThan(0);
        expect(trap.why.length, topic.id).toBeGreaterThan(0);
      }
    }
  });

  it("has tables with a row width that matches the headers", () => {
    for (const domain of DOMAINS) {
      for (const table of LEARN[domain].guides) {
        expect(table.title.length).toBeGreaterThan(0);
        for (const row of table.rows) expect(row, table.title).toHaveLength(table.headers.length);
      }
    }
  });
});

describe("practice exercises", () => {
  const exercises = DOMAINS.flatMap((domain) => LEARN[domain].practice);

  it("keeps the ids of the old app, because ticked exercises are stored under them", () => {
    expect(exercises.map((exercise) => exercise.id)).toEqual(legacyIds.practice);
  });

  it("has unique ids in the form storage accepts", () => {
    const ids = exercises.map((exercise) => exercise.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(PRACTICE_ID_PATTERN);
  });

  it("has a text for every exercise", () => {
    for (const exercise of exercises) expect(exercise.text.length, exercise.id).toBeGreaterThan(0);
  });
});
