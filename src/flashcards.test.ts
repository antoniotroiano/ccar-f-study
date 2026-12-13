import { describe, expect, it } from "vitest";
import { answerCard, cardsForFilter, deckProgress, startDeck } from "./flashcards";
import type { Flashcard } from "./types";

const card = (id: string, domain: Flashcard["domain"]): Flashcard => ({
  id,
  domain,
  front: `front ${id}`,
  back: `back ${id}`,
  source: "test.md",
});

const CARDS = [card("a", "D1"), card("b", "D1"), card("c", "D2"), card("d", "D3")];
const identity = () => 0.999; // shuffle keeps the order

describe("startDeck", () => {
  it("takes only the cards of the chosen domain", () => {
    const deck = startDeck(CARDS, "D1", identity);
    expect(deck.queue.sort()).toEqual(["a", "b"]);
    expect(deck.total).toBe(2);
  });

  it("takes every card for all", () => {
    expect(startDeck(CARDS, "all", identity).queue).toEqual(["a", "b", "c", "d"]);
  });

  it("gives an empty deck for a domain without cards", () => {
    expect(startDeck(CARDS, "D5", identity)).toEqual({ queue: [], total: 0 });
  });

  it("gives an empty deck for no cards at all", () => {
    expect(startDeck([], "all", identity)).toEqual({ queue: [], total: 0 });
  });

  it("mixes with the given random function", () => {
    expect(startDeck(CARDS, "all", () => 0).queue).toEqual(["b", "c", "d", "a"]);
  });

  it("does not change the list it gets", () => {
    const cards = [...CARDS];
    startDeck(cards, "all", () => 0);
    expect(cards).toEqual(CARDS);
  });
});

describe("cardsForFilter", () => {
  it("counts the cards of a domain", () => {
    expect(cardsForFilter(CARDS, "D1")).toHaveLength(2);
    expect(cardsForFilter(CARDS, "D4")).toHaveLength(0);
  });
});

describe("answerCard", () => {
  const deck = { queue: ["a", "b", "c"], total: 3 };

  it("puts an again card at the end", () => {
    expect(answerCard(deck, "a", "again").queue).toEqual(["b", "c", "a"]);
  });

  it("removes a got-it card", () => {
    expect(answerCard(deck, "a", "gotIt").queue).toEqual(["b", "c"]);
  });

  it("leaves the deck alone for an unknown id", () => {
    expect(answerCard(deck, "zzz", "gotIt")).toBe(deck);
  });

  it("leaves the deck alone for a card that is not the current one", () => {
    expect(answerCard(deck, "c", "gotIt")).toBe(deck);
  });

  it("does not change the old deck", () => {
    answerCard(deck, "a", "again");
    expect(deck.queue).toEqual(["a", "b", "c"]);
  });

  it("ends with an empty deck after the last card", () => {
    expect(answerCard({ queue: ["a"], total: 1 }, "a", "gotIt").queue).toEqual([]);
  });

  it("keeps the only card when it is answered again", () => {
    expect(answerCard({ queue: ["a"], total: 1 }, "a", "again").queue).toEqual(["a"]);
  });

  it("ignores an answer on an empty deck", () => {
    const empty = { queue: [], total: 0 };
    expect(answerCard(empty, "a", "gotIt")).toBe(empty);
  });
});

describe("deckProgress", () => {
  it("counts total, done and open", () => {
    expect(deckProgress({ queue: ["b", "c"], total: 3 })).toEqual({ total: 3, done: 1, open: 2 });
  });

  it("does not count an again card as done", () => {
    const deck = answerCard({ queue: ["a", "b"], total: 2 }, "a", "again");
    expect(deckProgress(deck)).toEqual({ total: 2, done: 0, open: 2 });
  });

  it("is done when nothing is open", () => {
    expect(deckProgress({ queue: [], total: 2 })).toEqual({ total: 2, done: 2, open: 0 });
  });
});
