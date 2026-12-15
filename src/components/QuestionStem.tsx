/* The question card: tags and scenario in one line, then the question text. On a phone the text is cut after
   three lines ("Read all"), so the options come into view without scrolling. */
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Catalog, RoundQuestion } from "../types";
import { ScenarioBox } from "./ScenarioBox";

interface QuestionStemProps {
  catalog: Catalog;
  question: RoundQuestion;
  chips?: ReactNode;
  action?: ReactNode; // a button in the top right corner, for example the star
  isFoldable?: boolean; // false in the exam: it should read like the real one, with the whole question
}

function QuestionText({ text, isFoldable }: { text: string; isFoldable: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [isCut, setIsCut] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // The CSS cut applies on phones only, so measure instead of guessing from the length of the text
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || !isFoldable) return;
    const measure = () => setIsCut(element.scrollHeight > element.clientHeight + 1);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [text, isFoldable]);

  return (
    <>
      <h2
        ref={ref}
        className={`question-text${isFoldable ? " stem-text" : ""}${isOpen ? " open" : ""}`}
      >
        {text}
      </h2>
      {isFoldable && (isCut || isOpen) ? (
        <button
          className="stem-more"
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? "Show less" : "Read all"}
        </button>
      ) : null}
    </>
  );
}

export function QuestionStem({
  catalog,
  question,
  chips,
  action,
  isFoldable = true,
}: QuestionStemProps) {
  return (
    <div className={`stem${action ? " has-action" : ""}`}>
      {action}
      <ScenarioBox catalog={catalog} question={question} chips={chips} />
      <QuestionText
        key={`${question.id}-${question.repeatNumber}`}
        text={question.question}
        isFoldable={isFoldable}
      />
    </div>
  );
}
