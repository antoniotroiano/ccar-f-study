import { describe, expect, it } from "vitest";
import { DOMAINS } from "../config";
import { FLASHCARDS } from "./flashcards";
import { TASK_STATEMENTS } from "./task-statements";

const MIN_CARDS_PER_DOMAIN = 5;

describe("flashcard data", () => {
  it("has unique ids that follow the pattern and the domain", () => {
    const ids = FLASHCARDS.map((card) => card.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const card of FLASHCARDS) {
      expect(card.id).toBe(`fc-${card.domain.toLowerCase()}-${card.id.slice(-3)}`);
      expect(card.id).toMatch(/^fc-d[1-5]-\d{3}$/);
    }
  });

  it("uses valid domains and gives each at least five cards", () => {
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

  it("names only task statements that exist", () => {
    for (const card of FLASHCARDS) {
      if (card.taskId) expect(TASK_STATEMENTS, card.id).toHaveProperty(card.taskId);
    }
  });

  it("has 30 to 40 cards", () => {
    expect(FLASHCARDS.length).toBeGreaterThanOrEqual(30);
    expect(FLASHCARDS.length).toBeLessThanOrEqual(40);
  });
});
