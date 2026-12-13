/* Session logic of the flashcards. Pure functions: a deck is replaced, never changed, and nothing is stored. */
import { shuffle } from "./quiz";
import type { Flashcard } from "./types";

export type FlashcardFilter = "all" | Flashcard["domain"];
export type CardResult = "again" | "gotIt";

export interface Deck {
  queue: string[]; // card ids still to learn, the current card first
  total: number; // cards at the start; "again" does not add to it
}

export interface DeckProgress {
  total: number;
  done: number;
  open: number;
}

export function cardsForFilter(cards: readonly Flashcard[], filter: FlashcardFilter): Flashcard[] {
  return filter === "all" ? cards.slice() : cards.filter((card) => card.domain === filter);
}

export function startDeck(
  cards: readonly Flashcard[],
  filter: FlashcardFilter,
  random: () => number = Math.random,
): Deck {
  const ids = cardsForFilter(cards, filter).map((card) => card.id);
  return { queue: shuffle(ids, random), total: ids.length };
}

// Only the current card (the first one) can be answered
export function answerCard(deck: Deck, cardId: string, result: CardResult): Deck {
  if (deck.queue[0] !== cardId) return deck;
  const rest = deck.queue.slice(1);
  return { ...deck, queue: result === "again" ? [...rest, cardId] : rest };
}

export function deckProgress(deck: Deck): DeckProgress {
  const open = deck.queue.length;
  return { total: deck.total, done: deck.total - open, open };
}
