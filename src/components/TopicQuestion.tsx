/* "Try a question" inside a study note: one question of the task statement, answered on the spot.
   Nothing is saved: no progress, no history, no box. */
import { useState } from "react";
import { useApp } from "../context";
import {
  buildQuestion,
  isSelectionCorrect,
  requiredSelections,
  shuffledOrder,
  toggleSelection,
} from "../quiz";
import { pickQuestion, questionsForTask } from "../topic-question";
import type { Answer, Catalog, RoundQuestion } from "../types";
import { AnswerExplanation } from "./AnswerExplanation";
import { OptionButton } from "./OptionButton";
import { SelectHint } from "./SelectHint";

interface Shown {
  catalog: Catalog;
  question: RoundQuestion;
  count: number; // questions available for the task statement
}

interface TopicQuestionProps {
  taskId: string;
  onPractice?: () => void; // starts a round of the task statement, where answers do count
  random?: () => number; // replaceable for tests
}

export function TopicQuestion({ taskId, onPractice, random = Math.random }: TopicQuestionProps) {
  const { state, taskStatements } = useApp();
  const [shown, setShown] = useState<Shown | null>(null);
  const [pending, setPending] = useState<number[]>([]);
  const [answer, setAnswer] = useState<Answer | undefined>(undefined);

  function show() {
    const found = questionsForTask(taskId, state.catalogs, taskStatements);
    const next = found ? pickQuestion(found.questions, shown?.question.id ?? null, random) : null;
    if (!found || !next) return;
    setShown({
      catalog: found.catalog,
      question: buildQuestion(next, shuffledOrder(next), 0),
      count: found.questions.length,
    });
    setPending([]);
    setAnswer(undefined);
  }

  if (!shown) {
    return (
      <>
        <div className="button-row">
          <button className="button secondary" type="button" onClick={show}>
            Show a question
          </button>
        </div>
      </>
    );
  }

  const { question } = shown;
  const required = requiredSelections(question);
  const needsCheck = required > 1 || state.settings.checkFirst;

  function submit(selected: number[]) {
    setAnswer({ selected, isCorrect: isSelectionCorrect(question, selected), rating: null });
  }

  function choose(index: number) {
    if (answer) return;
    if (!needsCheck) {
      submit([index]);
      return;
    }
    setPending(toggleSelection(question, pending, index));
  }

  return (
    <>
      <p className="hint">
        Nothing is recorded here.{" "}
        {onPractice ? (
          <button className="link-button" type="button" onClick={onPractice}>
            Practice task {taskId} to count your answers
          </button>
        ) : null}
      </p>
      <p className="topic-question-text">{question.question}</p>
      <SelectHint required={required} selectedCount={answer ? null : pending.length} />
      <div className="options" role="group" aria-label="Answer options">
        {question.options.map((_, index) => (
          <OptionButton
            key={index}
            question={question}
            index={index}
            answer={answer}
            pending={needsCheck ? pending : null}
            onClick={() => choose(index)}
          />
        ))}
      </div>
      {answer ? (
        <div className={`feedback ${answer.isCorrect ? "correct" : "wrong"}`}>
          <h4 className="verdict">{answer.isCorrect ? "Correct" : "Not quite"}</h4>
          <AnswerExplanation
            catalog={shown.catalog}
            question={question}
            selected={answer.selected}
            showOptionText
          />
        </div>
      ) : null}
      <div className="button-row">
        {!answer && needsCheck ? (
          <button
            className="button"
            type="button"
            disabled={pending.length !== required}
            onClick={() => submit(pending)}
          >
            Check answer
          </button>
        ) : null}
        {shown.count > 1 ? (
          <button className="button secondary" type="button" onClick={show}>
            Next question
          </button>
        ) : null}
      </div>
    </>
  );
}
