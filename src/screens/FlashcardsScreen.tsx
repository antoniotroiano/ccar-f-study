/* Flashcards for plain facts. A deck lives only in this screen: nothing is answered, rated or saved. */
import { useState } from "react";
import { BackLink } from "../components/parts";
import { CardsDeck } from "../components/CardsDeck";
import { CardsStart } from "../components/CardsStart";
import { useApp } from "../context";
import { FLASHCARDS } from "../data/flashcards";
import {
  DEFAULT_CARD_ROUND_SIZE,
  answerCard,
  needsLeaveQuestion,
  startDeck,
  type CardRoundSize,
  type Deck,
  type FlashcardFilter,
} from "../flashcards";
import { PRACTICE_ROUTE, practiceRoute } from "../nav";

const LEAVE_QUESTION = "Leave this deck? Your place in it is lost.";

export function FlashcardsScreen() {
  const { navigate, confirm, state } = useApp();
  const [filter, setFilter] = useState<FlashcardFilter | null>(null);
  const [lastFilter, setLastFilter] = useState<FlashcardFilter | null>(null);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [size, setSize] = useState<CardRoundSize>(DEFAULT_CARD_ROUND_SIZE);

  function start(next: FlashcardFilter) {
    setFilter(next);
    setDeck(startDeck(FLASHCARDS, next, size));
  }

  function closeDeck() {
    setLastFilter(filter);
    setFilter(null);
    setDeck(null);
  }

  async function leaveDeck() {
    if (deck && needsLeaveQuestion(deck)) {
      const isLeaving = await confirm(LEAVE_QUESTION, {
        confirmLabel: "Leave deck",
        cancelLabel: "Stay",
      });
      if (!isLeaving) return;
    }
    closeDeck();
  }

  return (
    <section className="screen">
      <BackLink
        label={deck ? "Domains" : "Practice"}
        onClick={deck ? leaveDeck : () => navigate(PRACTICE_ROUTE)}
      />
      <h1 className="page-title">
        Fact <strong>cards</strong>
      </h1>
      <p className="hint cards-note">
        AI-written from the official docs, not independently reviewed. Check doubts at the source.
        Nothing is saved. For terms with a learning state, see the{" "}
        <button
          className="link-button"
          type="button"
          onClick={() => navigate({ name: "glossary" })}
        >
          Glossary
        </button>
        .
      </p>
      {deck && filter ? (
        <CardsDeck
          deck={deck}
          filter={filter}
          onAnswer={(cardId, result) =>
            setDeck((current) => current && answerCard(current, cardId, result))
          }
          onRestart={() => start(filter)}
          onOtherDomain={closeDeck}
          onPractice={() => navigate(practiceRoute(state.catalogs))}
        />
      ) : (
        <CardsStart lastFilter={lastFilter} size={size} onSizeChange={setSize} onStart={start} />
      )}
    </section>
  );
}
