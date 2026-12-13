/* One answer option: letter badge, text, and the state (selected, correct, wrong) */
import { requiredSelections } from "../quiz";
import { letterOf } from "../lib/format";
import type { Answer, RoundQuestion } from "../types";
import { Icon } from "./Icon";

interface OptionButtonProps {
  question: RoundQuestion;
  index: number;
  answer: Answer | undefined;
  pending: number[] | null; // toggled options of an open question, null when a tap answers at once
  onClick: () => void;
}

export function OptionButton({ question, index, answer, pending, onClick }: OptionButtonProps) {
  const option = question.options[index];
  if (!option) return null;
  const required = requiredSelections(question);
  let state = "";
  let badge: React.ReactNode = letterOf(index);
  let note: React.ReactNode = null;
  let isDisabled = false;
  let pressed: boolean | undefined;

  if (answer) {
    const isChosen = answer.selected.includes(index);
    // The letter stays in the badge, because the explanation below refers to it ("Why A is correct").
    if (option.isCorrect) {
      state = " correct";
      note = (
        <>
          <Icon name="check" />
          {isChosen && required > 1 ? "Your answer · correct" : "Correct answer"}
        </>
      );
    } else if (isChosen) {
      state = " wrong";
      note = (
        <>
          <Icon name="cross" />
          Your answer
        </>
      );
    }
  } else if (pending) {
    const isSelected = pending.includes(index);
    pressed = isSelected;
    if (isSelected) {
      state = " selected";
      badge = <Icon name="check" />;
      note = "Selected";
    } else if (required > 1 && pending.length >= required) {
      state = " blocked";
      isDisabled = true; // N already selected: deselect one first
    }
  }

  return (
    <button
      className={`option${state}`}
      type="button"
      data-action="answer"
      data-option-index={index}
      aria-pressed={pressed}
      aria-disabled={answer ? true : undefined}
      disabled={!answer && isDisabled}
      onClick={onClick}
    >
      <span className="badge">{badge}</span>
      <span className="option-body">
        <span className="option-text">{option.text}</span>
        {note ? <span className="option-note">{note}</span> : null}
      </span>
    </button>
  );
}
