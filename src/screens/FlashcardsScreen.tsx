/* Flashcards for plain facts. A deck lives only in this screen: nothing is answered, rated or saved. */
import { useEffect, useState } from "react";
import { BackLink } from "../components/parts";
import { DOMAINS, DOMAIN_NAMES } from "../config";
import { useApp } from "../context";
import { FLASHCARDS } from "../data/flashcards";
import {
  answerCard,
  cardsForFilter,
  deckProgress,
  startDeck,
  type CardResult,
  type Deck,
  type FlashcardFilter,
} from "../flashcards";

const FILTERS: FlashcardFilter[] = ["all", ...DOMAINS];
const FLIP_KEYS = [" ", "Enter"];
// Space and Enter already press a focused button or link
const NATIVE_KEY_TAGS = ["BUTTON", "A", "SUMMARY", "INPUT", "TEXTAREA", "SELECT"];

function filterLabel(filter: FlashcardFilter): string {
  return filter === "all" ? "All" : `${filter} · ${DOMAIN_NAMES[filter]}`;
}

function useFlipKey(isActive: boolean, flip: () => void): void {
  useEffect(() => {
    if (!isActive) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || !FLIP_KEYS.includes(event.key)) return;
      const tag = event.target instanceof Element ? event.target.tagName : "";
      if (NATIVE_KEY_TAGS.includes(tag)) return;
      event.preventDefault();
      flip();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isActive, flip]);
}

function DomainChoice({ onStart }: { onStart: (filter: FlashcardFilter) => void }) {
  return (
    <>
      <p className="hint">
        Cards for plain facts, such as lists and names. Pick a domain. Nothing is saved.
      </p>
      <div className="flashcard-filters">
        {FILTERS.map((filter) => (
          <button
            className="flashcard-filter"
            type="button"
            key={filter}
            data-domain={filter === "all" ? undefined : filter}
            onClick={() => onStart(filter)}
          >
            {filterLabel(filter)} ({cardsForFilter(FLASHCARDS, filter).length})
          </button>
        ))}
      </div>
    </>
  );
}

interface DeckViewProps {
  deck: Deck;
  onAnswer: (cardId: string, result: CardResult) => void;
  onRestart: () => void;
}

function DeckView({ deck, onAnswer, onRestart }: DeckViewProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const progress = deckProgress(deck);
  const card = FLASHCARDS.find((item) => item.id === deck.queue[0]);
  useFlipKey(card !== undefined && !isFlipped, () => setIsFlipped(true));

  if (deck.total === 0) {
    return (
      <p className="notice" role="status">
        There are no cards for this domain yet.
      </p>
    );
  }
  if (!card) {
    return (
      <div className="flashcard-done">
        <p className="notice" role="status">
          All cards done
        </p>
        <div className="button-row">
          <button className="button" type="button" onClick={onRestart}>
            Start again
          </button>
        </div>
      </div>
    );
  }

  function answer(result: CardResult) {
    if (!card) return;
    setIsFlipped(false);
    onAnswer(card.id, result);
  }

  return (
    <>
      <p className="hint" role="status">
        {progress.open} left
      </p>
      <div className={`flashcard-deck${progress.open > 1 ? " flashcard-stack" : ""}`}>
        <div className="flashcard">
          <span className="chip" data-domain={card.domain}>
            {card.domain}
          </span>
          <p className="flashcard-front">{card.front}</p>
          {isFlipped ? <p className="flashcard-back">{card.back}</p> : null}
        </div>
      </div>
      <div className="button-row flashcard-actions">
        {isFlipped ? (
          <>
            <button className="button secondary" type="button" onClick={() => answer("again")}>
              Again
            </button>
            <button className="button" type="button" onClick={() => answer("gotIt")}>
              Got it
            </button>
          </>
        ) : (
          <button className="button" type="button" onClick={() => setIsFlipped(true)}>
            Show answer
          </button>
        )}
      </div>
    </>
  );
}

export function FlashcardsScreen() {
  const { navigate } = useApp();
  const [filter, setFilter] = useState<FlashcardFilter | null>(null);
  const [deck, setDeck] = useState<Deck | null>(null);

  function start(next: FlashcardFilter) {
    setFilter(next);
    setDeck(startDeck(FLASHCARDS, next));
  }

  function leaveDeck() {
    setFilter(null);
    setDeck(null);
  }

  return (
    <section className="screen">
      <BackLink
        label={deck ? "Domains" : "Home"}
        onClick={deck ? leaveDeck : () => navigate({ name: "home" })}
      />
      <h1 className="page-title">Flashcards</h1>
      <p className="hint">
        Short cards written by AI from the official docs. They are not independently reviewed and
        they do not replace the Exam Guide or the docs. Check anything you doubt at the source.
      </p>
      {deck && filter ? (
        <DeckView
          deck={deck}
          onAnswer={(cardId, result) =>
            setDeck((current) => current && answerCard(current, cardId, result))
          }
          onRestart={() => start(filter)}
        />
      ) : (
        <DomainChoice onStart={start} />
      )}
    </section>
  );
}
