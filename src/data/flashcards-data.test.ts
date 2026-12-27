import { describe, expect, it } from "vitest";
import { DOMAINS } from "../config";
import { FLASHCARDS } from "./flashcards";
import { TASK_STATEMENTS } from "./task-statements";

const MIN_CARDS_PER_DOMAIN = 15;
const MIN_CARDS_PER_TASK = 3;
const MIN_CARDS = 85;
const MAX_CARDS = 100;

describe("flashcard data", () => {
  it("has unique ids that follow the pattern and the domain", () => {
    const ids = FLASHCARDS.map((card) => card.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const card of FLASHCARDS) {
      expect(card.id).toBe(`fc-${card.domain.toLowerCase()}-${card.id.slice(-3)}`);
      expect(card.id).toMatch(/^fc-d[1-5]-\d{3}$/);
    }
  });

  it("uses valid domains and gives each at least fifteen cards", () => {
    for (const domain of DOMAINS) {
      expect(FLASHCARDS.filter((card) => card.domain === domain).length).toBeGreaterThanOrEqual(
        MIN_CARDS_PER_DOMAIN,
      );
    }
    for (const card of FLASHCARDS) expect(DOMAINS).toContain(card.domain);
  });

  it("has a front, a back and a source on every card", () => {
    for (const card of FLASHCARDS) {
      expect(card.front.trim(), card.id).not.toBe("");
      expect(card.back.trim(), card.id).not.toBe("");
      expect(card.source.trim(), card.id).not.toBe("");
    }
  });

  it("names a task statement that exists on every card", () => {
    for (const card of FLASHCARDS) {
      expect(card.taskId, card.id).toBeDefined();
      expect(TASK_STATEMENTS, card.id).toHaveProperty(card.taskId ?? "");
    }
  });

  it("gives every task statement at least three cards", () => {
    for (const taskId of Object.keys(TASK_STATEMENTS)) {
      const count = FLASHCARDS.filter((card) => card.taskId === taskId).length;
      expect(count, taskId).toBeGreaterThanOrEqual(MIN_CARDS_PER_TASK);
    }
  });

  it("has 85 to 100 cards", () => {
    expect(FLASHCARDS.length).toBeGreaterThanOrEqual(MIN_CARDS);
    expect(FLASHCARDS.length).toBeLessThanOrEqual(MAX_CARDS);
  });
});
