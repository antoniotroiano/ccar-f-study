import { describe, expect, it } from "vitest";
import {
  answerCard,
  cardKeyAction,
  cardsForFilter,
  cardCountLabel,
  deckProgress,
  filterCounts,
  needsLeaveQuestion,
  retriedSummary,
  roundLength,
  startDeck,
  taskCardCounts,
} from "./flashcards";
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
    const deck = startDeck(CARDS, "D1", "all", identity);
    expect(deck.queue.sort()).toEqual(["a", "b"]);
    expect(deck.total).toBe(2);
  });

  it("takes every card for all", () => {
    expect(startDeck(CARDS, "all", "all", identity).queue).toEqual(["a", "b", "c", "d"]);
  });

  it("gives an empty deck for a domain without cards", () => {
    expect(startDeck(CARDS, "D5", "all", identity)).toEqual({ queue: [], total: 0, retried: [] });
  });

  it("gives an empty deck for no cards at all", () => {
    expect(startDeck([], "all", "all", identity)).toEqual({ queue: [], total: 0, retried: [] });
  });

  it("mixes with the given random function", () => {
    expect(startDeck(CARDS, "all", "all", () => 0).queue).toEqual(["b", "c", "d", "a"]);
  });

  it("does not change the list it gets", () => {
    const cards = [...CARDS];
    startDeck(cards, "all", "all", () => 0);
    expect(cards).toEqual(CARDS);
  });
  it("keeps every card of the domain without a size", () => {
    expect(startDeck(CARDS, "all").total).toBe(4);
  });

  it("takes only as many cards as the round size", () => {
    const deck = startDeck(CARDS, "all", 5, identity);
    expect(deck.queue).toEqual(["a", "b", "c", "d"]);
    const many = Array.from({ length: 12 }, (_, index) => card(`k${index}`, "D2"));
    const short = startDeck(many, "D2", 10, identity);
    expect(short.queue).toEqual(many.slice(0, 10).map((item) => item.id));
    expect(short.total).toBe(10);
  });

  it("cuts after mixing, so a short deck is not always the first cards", () => {
    const many = Array.from({ length: 12 }, (_, index) => card(`k${index}`, "D2"));
    const deck = startDeck(many, "D2", 5, () => 0);
    expect(deck.queue).toHaveLength(5);
    expect(deck.queue).not.toEqual(["k0", "k1", "k2", "k3", "k4"]);
  });

  it("takes only cards of the chosen domain for a short deck", () => {
    const deck = startDeck(CARDS, "D1", 5, identity);
    expect(deck.queue.sort()).toEqual(["a", "b"]);
    expect(deck.total).toBe(2);
  });
});

describe("roundLength", () => {
  it("takes the round size when there are more cards", () => {
    expect(roundLength(21, 10)).toBe(10);
    expect(roundLength(92, 5)).toBe(5);
  });

  it("takes every card for all", () => {
    expect(roundLength(92, "all")).toBe(92);
  });

  it("takes fewer cards when the domain has fewer than the size", () => {
    expect(roundLength(3, 10)).toBe(3);
  });

  it("gives zero for no cards and never a negative count", () => {
    expect(roundLength(0, 5)).toBe(0);
    expect(roundLength(-2, "all")).toBe(0);
  });
});

describe("cardsForFilter", () => {
  it("counts the cards of a domain", () => {
    expect(cardsForFilter(CARDS, "D1")).toHaveLength(2);
    expect(cardsForFilter(CARDS, "D4")).toHaveLength(0);
  });
});

describe("answerCard", () => {
  const deck = { queue: ["a", "b", "c"], total: 3, retried: [] };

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
    expect(answerCard({ queue: ["a"], total: 1, retried: [] }, "a", "gotIt").queue).toEqual([]);
  });

  it("keeps the only card when it is answered again", () => {
    expect(answerCard({ queue: ["a"], total: 1, retried: [] }, "a", "again").queue).toEqual(["a"]);
  });

  it("ignores an answer on an empty deck", () => {
    const empty = { queue: [], total: 0, retried: [] };
    expect(answerCard(empty, "a", "gotIt")).toBe(empty);
  });
});

describe("answerCard and retried", () => {
  const deck = { queue: ["a", "b"], total: 2, retried: [] };

  it("remembers a card that got again", () => {
    expect(answerCard(deck, "a", "again").retried).toEqual(["a"]);
  });

  it("remembers a card only once however often it gets again", () => {
    const first = answerCard(deck, "a", "again");
    const second = answerCard(answerCard(first, "b", "gotIt"), "a", "again");
    expect(second.retried).toEqual(["a"]);
  });

  it("does not add a got-it card", () => {
    expect(answerCard(deck, "a", "gotIt").retried).toEqual([]);
  });

  it("keeps a retried card in the list when it is got right later", () => {
    const again = answerCard(deck, "a", "again");
    expect(answerCard(answerCard(again, "b", "gotIt"), "a", "gotIt").retried).toEqual(["a"]);
  });
});

describe("deckProgress", () => {
  it("counts total, done and open", () => {
    expect(deckProgress({ queue: ["b", "c"], total: 3, retried: [] })).toEqual({
      total: 3,
      done: 1,
      open: 2,
      retried: 0,
    });
  });

  it("does not count an again card as done", () => {
    const deck = answerCard({ queue: ["a", "b"], total: 2, retried: [] }, "a", "again");
    expect(deckProgress(deck)).toEqual({ total: 2, done: 0, open: 2, retried: 1 });
  });

  it("is done when nothing is open", () => {
    expect(deckProgress({ queue: [], total: 2, retried: [] })).toEqual({
      total: 2,
      done: 2,
      open: 0,
      retried: 0,
    });
  });
});

describe("filterCounts", () => {
  it("counts the cards of every domain and of all", () => {
    expect(filterCounts(CARDS)).toEqual({ all: 4, D1: 2, D2: 1, D3: 1, D4: 0, D5: 0 });
  });

  it("is all zero without cards", () => {
    expect(filterCounts([])).toEqual({ all: 0, D1: 0, D2: 0, D3: 0, D4: 0, D5: 0 });
  });
});

describe("cardKeyAction", () => {
  it.each([" ", "Enter"])("turns the card with %j", (key) => {
    expect(cardKeyAction(key, false)).toBe("flip");
  });

  it.each(["1", "2", "ArrowLeft", "ArrowRight", "x"])(
    "ignores %j before the card is turned",
    (key) => {
      expect(cardKeyAction(key, false)).toBeNull();
    },
  );

  it.each(["1", "ArrowLeft"])("answers again with %j after the card is turned", (key) => {
    expect(cardKeyAction(key, true)).toBe("again");
  });

  it.each(["2", "ArrowRight"])("answers got it with %j after the card is turned", (key) => {
    expect(cardKeyAction(key, true)).toBe("gotIt");
  });

  it.each([" ", "Enter", "3", "x"])("does nothing with %j after the card is turned", (key) => {
    expect(cardKeyAction(key, true)).toBeNull();
  });
});

describe("retriedSummary", () => {
  it("says every card was right when none needed another look", () => {
    expect(retriedSummary(0)).toBe("Every card was right the first time");
  });

  it("uses the singular for one card", () => {
    expect(retriedSummary(1)).toBe("1 card needed another look");
  });

  it("uses the plural for more cards", () => {
    expect(retriedSummary(3)).toBe("3 cards needed another look");
  });
});

describe("cardKeyAction without digit keys", () => {
  it("ignores the digits but keeps the arrows", () => {
    expect(cardKeyAction("1", true, false)).toBeNull();
    expect(cardKeyAction("2", true, false)).toBeNull();
    expect(cardKeyAction("ArrowLeft", true, false)).toBe("again");
    expect(cardKeyAction("ArrowRight", true, false)).toBe("gotIt");
  });

  it("still turns the card", () => {
    expect(cardKeyAction(" ", false, false)).toBe("flip");
  });
});

describe("needsLeaveQuestion", () => {
  it("does not ask before the deck is started", () => {
    expect(needsLeaveQuestion({ queue: ["a", "b", "c", "d"], total: 4, retried: [] })).toBe(false);
  });

  it("does not ask at exactly half", () => {
    expect(needsLeaveQuestion({ queue: ["c", "d"], total: 4, retried: [] })).toBe(false);
  });

  it("asks when more than half is done", () => {
    expect(needsLeaveQuestion({ queue: ["d"], total: 4, retried: [] })).toBe(true);
  });

  it("does not ask when the deck is finished or empty", () => {
    expect(needsLeaveQuestion({ queue: [], total: 4, retried: [] })).toBe(false);
    expect(needsLeaveQuestion({ queue: [], total: 0, retried: [] })).toBe(false);
  });
});

describe("cardCountLabel", () => {
  it("names none, one and many cards", () => {
    expect(cardCountLabel(0)).toBe("No cards yet");
    expect(cardCountLabel(1)).toBe("1 card");
    expect(cardCountLabel(7)).toBe("7 cards");
  });
});

describe("taskCardCounts", () => {
  const tagged = (id: string, domain: Flashcard["domain"], taskId?: string): Flashcard => ({
    ...card(id, domain),
    taskId,
  });
  const cards = [
    tagged("a", "D1", "1.10"),
    tagged("b", "D1", "1.2"),
    tagged("c", "D1", "1.2"),
    tagged("d", "D1"),
    tagged("e", "D2", "2.1"),
  ];

  it("counts the cards per task statement of the domain only", () => {
    expect(taskCardCounts(cards, "D1").tasks).toEqual([
      { taskId: "1.2", count: 2 },
      { taskId: "1.10", count: 1 },
    ]);
  });

  it("counts the cards without a task statement apart", () => {
    expect(taskCardCounts(cards, "D1").untagged).toBe(1);
  });

  it("is empty for a domain without cards", () => {
    expect(taskCardCounts(cards, "D5")).toEqual({ tasks: [], untagged: 0 });
  });
});
