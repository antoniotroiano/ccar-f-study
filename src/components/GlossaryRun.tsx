/* A running glossary round: progress, the card and the answer buttons. The first answer of a term is saved by the
   screen; this component only shows the card and reports the answer. */
import { useEffect, useRef, useState } from "react";
import { useApp } from "../context";
import { cardKeyAction } from "../flashcards";
import { isRepeat, maskTerm, termBox, type GlossaryRound } from "../glossary";
import { CONFIG } from "../config";
import type { GlossaryTerm, ProgressMap } from "../types";

// Space and Enter already press a focused button; the answer keys only stay out of text fields
const NATIVE_KEY_TAGS = ["BUTTON", "A", "SUMMARY", "INPUT", "TEXTAREA", "SELECT"];
const TEXT_FIELD_TAGS = ["INPUT", "TEXTAREA", "SELECT"];

interface GlossaryRunProps {
  round: GlossaryRound;
  term: GlossaryTerm;
  progress: ProgressMap;
  onAnswer: (termId: string, knew: boolean) => void;
  onPause: () => void;
}

export function GlossaryRun({ round, term, progress, onAnswer, onPause }: GlossaryRunProps) {
  const { state } = useApp();
  const hasDigitKeys = state.settings.shortcuts;
  const [isTurned, setIsTurned] = useState(false);
  const faceRef = useRef<HTMLDivElement>(null);
  const done = round.total - round.queue.length;
  const isToTerm = round.direction === "definition-to-term";
  const box = termBox(progress, term.id);

  function answer(knew: boolean) {
    setIsTurned(false);
    onAnswer(term.id, knew);
  }

  // The buttons change when the card turns, so the focus goes to the card text (not to a button: a second Space
  // would answer by accident)
  useEffect(() => {
    faceRef.current?.focus();
  }, [isTurned, term.id]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const action = cardKeyAction(event.key, isTurned, hasDigitKeys);
      if (!action) return;
      const tag = event.target instanceof Element ? event.target.tagName : "";
      if ((action === "flip" ? NATIVE_KEY_TAGS : TEXT_FIELD_TAGS).includes(tag)) return;
      event.preventDefault();
      if (action === "flip") setIsTurned(true);
      else answer(action === "gotIt");
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  });

  return (
    <div className="glossary-run" data-domain={term.domain}>
      <div className="glossary-run-head">
        <p className="glossary-run-count">
          <b>Card {done + 1}</b> / {round.total} · Box {Math.max(box, 1)}/{CONFIG.MAX_BOX}
        </p>
        {isRepeat(round, term.id) ? <span className="glossary-repeat">Another look</span> : null}
        <button className="link-button" type="button" onClick={onPause}>
          Stop
        </button>
      </div>
      <div
        className="glossary-marks"
        role="progressbar"
        aria-label="Cards done"
        aria-valuemin={0}
        aria-valuemax={round.total}
        aria-valuenow={done}
      >
        {Array.from({ length: round.total }, (_, index) => (
          <i
            key={index}
            className={index < done ? "done" : index === done ? "current" : undefined}
          />
        ))}
      </div>
      <div className="glossary-face" tabIndex={-1} ref={faceRef} aria-live="polite">
        {isToTerm && !isTurned ? (
          <>
            <p className="glossary-label">Definition</p>
            <p className="glossary-text">{maskTerm(term.definition, term.term)}</p>
            <p className="hint">Which term is this?</p>
          </>
        ) : null}
        {!isToTerm && !isTurned ? (
          <>
            <p className="glossary-label">Term</p>
            <p className="glossary-big">{term.term}</p>
            <p className="hint">What does it mean?</p>
          </>
        ) : null}
        {isTurned ? (
          <>
            <p className="glossary-label">Term</p>
            <p className="glossary-big">{term.term}</p>
            <hr />
            <p>{term.definition}</p>
            <div>
              <p className="glossary-label">Remember</p>
              <p className="glossary-remember">{term.remember}</p>
            </div>
            {term.example ? (
              <div>
                <p className="glossary-label">Example</p>
                <p>{term.example}</p>
              </div>
            ) : null}
          </>
        ) : null}
      </div>
      <div className="glossary-actions">
        {isTurned ? (
          <>
            <button
              className="button secondary"
              type="button"
              aria-keyshortcuts="1 ArrowLeft"
              onClick={() => answer(false)}
            >
              Didn’t know
              <span className="key-chip" aria-hidden="true">
                {hasDigitKeys ? "1" : "←"}
              </span>
            </button>
            <button
              className="button"
              type="button"
              aria-keyshortcuts="2 ArrowRight"
              onClick={() => answer(true)}
            >
              Knew it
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
            onClick={() => setIsTurned(true)}
          >
            {isToTerm ? "Show term" : "Show definition"}
            <span className="key-chip" aria-hidden="true">
              Space
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
