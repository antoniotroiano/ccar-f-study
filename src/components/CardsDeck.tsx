/* A running deck of the Cards page: progress, the card with its tab edge, and the answer buttons. Nothing is stored. */
import { useEffect, useRef, useState } from "react";
import { useApp } from "../context";
import { FLASHCARDS } from "../data/flashcards";
import {
  cardKeyAction,
  deckProgress,
  retriedSummary,
  type CardResult,
  type Deck,
  type FlashcardFilter,
} from "../flashcards";
import type { Flashcard } from "../types";

// Space and Enter already press a focused button or link; the answer keys only stay out of text fields
const NATIVE_KEY_TAGS = ["BUTTON", "A", "SUMMARY", "INPUT", "TEXTAREA", "SELECT"];
const TEXT_FIELD_TAGS = ["INPUT", "TEXTAREA", "SELECT"];

interface CardsDeckProps {
  deck: Deck;
  filter: FlashcardFilter;
  onAnswer: (cardId: string, result: CardResult) => void;
  onRestart: () => void;
  onOtherDomain: () => void;
  onPractice: () => void;
}

interface ActiveCardProps {
  card: Flashcard;
  deck: Deck;
  filter: FlashcardFilter;
  onAnswer: (cardId: string, result: CardResult) => void;
}

function ActiveCard({ card, deck, filter, onAnswer }: ActiveCardProps) {
  const { state } = useApp();
  const hasDigitKeys = state.settings.shortcuts;
  const [isFlipped, setIsFlipped] = useState(false);
  const frontRef = useRef<HTMLParagraphElement>(null);
  const backRef = useRef<HTMLParagraphElement>(null);
  const { total, done, open } = deckProgress(deck);

  function answer(result: CardResult) {
    setIsFlipped(false);
    onAnswer(card.id, result);
  }

  // The buttons change when the card turns, so the focus goes to the text that just appeared (not to a
  // button: a second Space would answer by accident)
  useEffect(() => {
    (isFlipped ? backRef : frontRef).current?.focus();
  }, [isFlipped, card.id]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const action = cardKeyAction(event.key, isFlipped, hasDigitKeys);
      if (!action) return;
      const tag = event.target instanceof Element ? event.target.tagName : "";
      if ((action === "flip" ? NATIVE_KEY_TAGS : TEXT_FIELD_TAGS).includes(tag)) return;
      event.preventDefault();
      if (action === "flip") setIsFlipped(true);
      else answer(action);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  });

  return (
    <div className="flashcard-run" data-domain={filter === "all" ? undefined : filter}>
      <div className="flashcard-progress">
        <p className="flashcard-count">
          <b>{done}</b> / {total} done
        </p>
        <div
          className="flashcard-track"
          role="progressbar"
          aria-label="Cards done"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
        >
          <i style={{ width: `${(done / total) * 100}%` }} />
        </div>
      </div>
      <div className={`flashcard-deck${open > 1 ? " flashcard-stack" : ""}`}>
        <article className="flashcard" data-domain={card.domain}>
          <p className="flashcard-head">
            <span className="flashcard-code">
              D<b>{card.domain.slice(1)}</b>
            </span>
            {card.taskId ? <span className="flashcard-task">Task {card.taskId}</span> : null}
          </p>
          <p className="flashcard-label">Question</p>
          <p className="flashcard-front" tabIndex={-1} ref={frontRef}>
            {card.front}
          </p>
          {isFlipped ? (
            <div className="flashcard-answer">
              <p className="flashcard-label">Answer</p>
              <p className="flashcard-back" tabIndex={-1} ref={backRef}>
                {card.back}
              </p>
              <p className="flashcard-hint">Again brings the card back later in this session.</p>
            </div>
          ) : null}
        </article>
      </div>
      <div className="flashcard-actions">
        {isFlipped ? (
          <>
            <button
              className="button secondary"
              type="button"
              aria-keyshortcuts="1 ArrowLeft"
              onClick={() => answer("again")}
            >
              Again
              <span className="key-chip" aria-hidden="true">
                {hasDigitKeys ? "1" : "←"}
              </span>
            </button>
            <button
              className="button"
              type="button"
              aria-keyshortcuts="2 ArrowRight"
              onClick={() => answer("gotIt")}
            >
              Got it
              <span className="key-chip" aria-hidden="true">
                {hasDigitKeys ? "2" : "→"}
              </span>
            </button>
          </>
        ) : (
          <button
            className="button"
            type="button"
            aria-keyshortcuts="Space Enter"
            onClick={() => setIsFlipped(true)}
          >
            Show answer
            <span className="key-chip" aria-hidden="true">
              Space
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

export function CardsDeck({
  deck,
  filter,
  onAnswer,
  onRestart,
  onOtherDomain,
  onPractice,
}: CardsDeckProps) {
  const card = FLASHCARDS.find((item) => item.id === deck.queue[0]);

  if (!card) {
    const { total, retried } = deckProgress(deck);
    return (
      <div className="flashcard-done" role="status">
        <p className="flashcard-done-label">All cards done</p>
        <p className="flashcard-done-figure">
          <b>{total}</b> / {total}
        </p>
        <p className="flashcard-done-text">{retriedSummary(retried)}</p>
        <div className="button-row">
          <button className="button" type="button" onClick={onRestart}>
            Start again
          </button>
          <button className="button secondary" type="button" onClick={onOtherDomain}>
            Other domain
          </button>
          <button className="link-button" type="button" onClick={onPractice}>
            Practice
          </button>
        </div>
      </div>
    );
  }
  return <ActiveCard card={card} deck={deck} filter={filter} onAnswer={onAnswer} />;
}
