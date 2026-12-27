/* Session logic of the flashcards. Pure functions: a deck is replaced, never changed, and nothing is stored. */
import { shuffle } from "./quiz";
import type { Flashcard } from "./types";

export type FlashcardFilter = "all" | Flashcard["domain"];
export type CardResult = "again" | "gotIt";
// Cards in one deck, like the round of the glossary; "all" keeps every card of the chosen domain
export type CardRoundSize = 5 | 10 | "all";
export const CARD_ROUND_SIZES: readonly CardRoundSize[] = [5, 10, "all"];
export const DEFAULT_CARD_ROUND_SIZE: CardRoundSize = 10;

export interface Deck {
  queue: string[]; // card ids still to learn, the current card first
  total: number; // cards at the start; "again" does not add to it
  retried: string[]; // ids of cards that got "again" at least once, each only once
}

export interface DeckProgress {
  total: number;
  done: number;
  open: number;
  retried: number;
}

export type CardKeyAction = "flip" | "again" | "gotIt";

const FLIP_KEYS = [" ", "Enter"];
const AGAIN_KEYS = ["1", "ArrowLeft"];
const GOT_IT_KEYS = ["2", "ArrowRight"];
const DIGIT_KEYS = ["1", "2"];

export function cardsForFilter(cards: readonly Flashcard[], filter: FlashcardFilter): Flashcard[] {
  return filter === "all" ? cards.slice() : cards.filter((card) => card.domain === filter);
}

// Number of cards per filter, for the choice of a domain
export function filterCounts(cards: readonly Flashcard[]): Record<FlashcardFilter, number> {
  const counts: Record<FlashcardFilter, number> = {
    all: cards.length,
    D1: 0,
    D2: 0,
    D3: 0,
    D4: 0,
    D5: 0,
  };
  for (const card of cards) counts[card.domain] += 1;
  return counts;
}

export interface TaskCardCount {
  taskId: string;
  count: number;
}

// What a domain holds: the cards per task statement in the order of the Exam Guide, and the cards without one
export function taskCardCounts(
  cards: readonly Flashcard[],
  domain: Flashcard["domain"],
): { tasks: TaskCardCount[]; untagged: number } {
  const perTask = new Map<string, number>();
  let untagged = 0;
  for (const card of cards) {
    if (card.domain !== domain) continue;
    if (!card.taskId) untagged += 1;
    else perTask.set(card.taskId, (perTask.get(card.taskId) ?? 0) + 1);
  }
  const tasks = [...perTask]
    .map(([taskId, count]) => ({ taskId, count }))
    .sort((a, b) => a.taskId.localeCompare(b.taskId, undefined, { numeric: true }));
  return { tasks, untagged };
}

// Number of cards a deck of this size takes when the chosen domain has this many
export function roundLength(available: number, size: CardRoundSize): number {
  const count = Math.max(available, 0);
  return size === "all" ? count : Math.min(size, count);
}

export function startDeck(
  cards: readonly Flashcard[],
  filter: FlashcardFilter,
  size: CardRoundSize = "all",
  random: () => number = Math.random,
): Deck {
  const ids = cardsForFilter(cards, filter).map((card) => card.id);
  const queue = shuffle(ids, random).slice(0, roundLength(ids.length, size));
  return { queue, total: queue.length, retried: [] };
}

// Only the current card (the first one) can be answered
export function answerCard(deck: Deck, cardId: string, result: CardResult): Deck {
  if (deck.queue[0] !== cardId) return deck;
  const rest = deck.queue.slice(1);
  if (result === "gotIt") return { ...deck, queue: rest };
  const retried = deck.retried.includes(cardId) ? deck.retried : [...deck.retried, cardId];
  return { ...deck, queue: [...rest, cardId], retried };
}

// Space and Enter turn the card. Once it is turned, 1 or left means again and 2 or right means got it.
// The digits follow the letter and digit shortcuts of Settings; the arrows always work.
export function cardKeyAction(
  key: string,
  isFlipped: boolean,
  hasDigitKeys: boolean = true,
): CardKeyAction | null {
  if (!isFlipped) return FLIP_KEYS.includes(key) ? "flip" : null;
  const isDigit = DIGIT_KEYS.includes(key);
  if (isDigit && !hasDigitKeys) return null;
  if (AGAIN_KEYS.includes(key)) return "again";
  if (GOT_IT_KEYS.includes(key)) return "gotIt";
  return null;
}

// Leaving a deck that is more than half done costs some work, so the screen asks first
export function needsLeaveQuestion(deck: Deck): boolean {
  const { total, done, open } = deckProgress(deck);
  return open > 0 && done * 2 > total;
}

export function cardCountLabel(count: number): string {
  if (count === 0) return "No cards yet";
  return count === 1 ? "1 card" : `${count} cards`;
}

// What the end of a deck says about the cards that needed another look
export function retriedSummary(retried: number): string {
  if (retried === 0) return "Every card was right the first time";
  return retried === 1 ? "1 card needed another look" : `${retried} cards needed another look`;
}

export function deckProgress(deck: Deck): DeckProgress {
  const open = deck.queue.length;
  return { total: deck.total, done: deck.total - open, open, retried: deck.retried.length };
}
