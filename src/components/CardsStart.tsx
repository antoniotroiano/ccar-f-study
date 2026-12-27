/* Start of the Cards page: the head of the Notes page (tab line, numeral), the button that starts the deck, and what
   the chosen deck holds. The colour only says "belongs to this domain"; the code and the numbers say the rest. */
import { useEffect, useRef, useState } from "react";
import { DOMAINS, DOMAIN_NAMES, EXAM } from "../config";
import { FLASHCARDS } from "../data/flashcards";
import { TASK_STATEMENTS } from "../data/task-statements";
import {
  CARD_ROUND_SIZES,
  cardCountLabel,
  filterCounts,
  roundLength,
  taskCardCounts,
  type CardRoundSize,
  type FlashcardFilter,
} from "../flashcards";

interface CardsStartProps {
  lastFilter: FlashcardFilter | null; // the deck the learner just left; it is chosen again and gets the focus
  size: CardRoundSize;
  onSizeChange: (size: CardRoundSize) => void;
  onStart: (filter: FlashcardFilter) => void;
}

interface CardsSizeProps {
  size: CardRoundSize;
  available: number; // cards of the chosen domain, shown on "All" so it can't be mistaken for the domain tab
  onChange: (size: CardRoundSize) => void;
}

function CardsSize({ size, available, onChange }: CardsSizeProps) {
  return (
    <fieldset className="cards-size">
      <legend>Cards in the deck</legend>
      <div className="glossary-seg">
        {CARD_ROUND_SIZES.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={size === option}
            onClick={() => onChange(option)}
          >
            {option === "all" ? `All ${available}` : option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function CardsInside({ domain }: { domain: (typeof DOMAINS)[number] }) {
  const { tasks, untagged } = taskCardCounts(FLASHCARDS, domain);
  if (tasks.length === 0 && untagged === 0) return null;
  return (
    <div className="cards-inside">
      <h2>What is inside</h2>
      <ul className="cards-inside-list">
        {tasks.map(({ taskId, count }) => (
          <li className="cards-inside-item" key={taskId}>
            <span className="cards-inside-id">{taskId}</span>
            <span>{TASK_STATEMENTS[taskId]}</span>
            <span className="cards-inside-count">{cardCountLabel(count)}</span>
          </li>
        ))}
        {untagged > 0 ? (
          <li className="cards-inside-item">
            <span className="cards-inside-id">·</span>
            <span>Other facts</span>
            <span className="cards-inside-count">{cardCountLabel(untagged)}</span>
          </li>
        ) : null}
      </ul>
    </div>
  );
}

export function CardsStart({ lastFilter, size, onSizeChange, onStart }: CardsStartProps) {
  const [choice, setChoice] = useState<FlashcardFilter>(lastFilter ?? "all");
  const root = useRef<HTMLDivElement>(null);
  const counts = filterCounts(FLASHCARDS);
  const isAll = choice === "all";
  const length = roundLength(counts[choice], size);

  useEffect(() => {
    if (lastFilter) root.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
  }, [lastFilter]);

  return (
    <div className="cards-head" data-domain={isAll ? undefined : choice} ref={root}>
      <div className="notes-tabs" role="group" aria-label="Domain">
        <button
          type="button"
          className="notes-tab"
          aria-pressed={isAll}
          onClick={() => setChoice("all")}
        >
          All
        </button>
        {DOMAINS.map((domain) => (
          <button
            key={domain}
            type="button"
            className="notes-tab"
            aria-pressed={domain === choice}
            onClick={() => setChoice(domain)}
          >
            {domain}
          </button>
        ))}
      </div>
      <div className="notes-hero">
        <div className="notes-numeral" aria-hidden="true">
          {isAll ? (
            <b>{counts.all}</b>
          ) : (
            <>
              D<b>{choice.slice(1)}</b>
            </>
          )}
        </div>
        <h2 className="notes-name">
          {isAll ? (
            "All cards"
          ) : (
            <>
              <span className="sr-only">{choice} ·</span> {DOMAIN_NAMES[choice]}
            </>
          )}
        </h2>
        <p className="notes-figure">
          {isAll ? null : <span className="notes-count">{counts[choice]}</span>}
          <span className="notes-of">
            {isAll
              ? "cards from every domain, shuffled"
              : `cards · ${EXAM.DOMAIN_WEIGHTS[choice]} % of the exam`}
          </span>
        </p>
      </div>
      <CardsSize size={size} available={counts[choice]} onChange={onSizeChange} />
      <button
        className="button cards-start-button"
        type="button"
        disabled={length === 0}
        onClick={() => onStart(choice)}
      >
        {length === 0 ? "No cards yet" : `Start ${cardCountLabel(length)}`}
      </button>
      {isAll ? null : <CardsInside domain={choice} />}
    </div>
  );
}
