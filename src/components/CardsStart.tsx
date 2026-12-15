/* Start of the Cards page: the head of the Notes page (tab line, numeral), the button that starts the deck, and what
   the chosen deck holds. The colour only says "belongs to this domain"; the code and the numbers say the rest. */
import { useEffect, useRef, useState } from "react";
import { DOMAINS, DOMAIN_NAMES, EXAM } from "../config";
import { FLASHCARDS } from "../data/flashcards";
import { TASK_STATEMENTS } from "../data/task-statements";
import { cardCountLabel, filterCounts, taskCardCounts, type FlashcardFilter } from "../flashcards";

interface CardsStartProps {
  lastFilter: FlashcardFilter | null; // the deck the learner just left; it is chosen again and gets the focus
  onStart: (filter: FlashcardFilter) => void;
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

export function CardsStart({ lastFilter, onStart }: CardsStartProps) {
  const [choice, setChoice] = useState<FlashcardFilter>(lastFilter ?? "all");
  const root = useRef<HTMLDivElement>(null);
  const counts = filterCounts(FLASHCARDS);
  const isAll = choice === "all";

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
      <button
        className="button cards-start-button"
        type="button"
        disabled={counts[choice] === 0}
        onClick={() => onStart(choice)}
      >
        {counts[choice] === 0 ? "No cards yet" : `Start ${cardCountLabel(counts[choice])}`}
      </button>
      {isAll ? null : <CardsInside domain={choice} />}
    </div>
  );
}
