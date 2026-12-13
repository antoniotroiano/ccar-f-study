/* One wrong (or unanswered) question in a result, opened to the explanation. Used by round and exam results. */
import { useApp } from "../context";
import { LEARN } from "../data/learn";
import { taskStatementOf } from "../focus";
import { requiredSelections } from "../quiz";
import { noteDomainOf } from "../search";
import type { Catalog, RoundQuestion } from "../types";
import { AnswerExplanation } from "./AnswerExplanation";

interface ReviewItemProps {
  catalog: Catalog;
  question: RoundQuestion;
  selected: number[] | null; // null: nothing was chosen
}

// The round question has no task statement field, so the catalog question is looked up by id
function NoteLink({ catalog, question }: { catalog: Catalog; question: RoundQuestion }) {
  const { taskStatements, navigate } = useApp();
  const source = catalog.questions.find((item) => item.id === question.id);
  const taskId = source ? taskStatementOf(source, taskStatements) : null;
  if (!taskId || !noteDomainOf(taskId, LEARN)) return null;
  return (
    <p>
      <button
        className="button ghost note-link"
        type="button"
        onClick={() => navigate({ name: "learn", taskId })}
      >
        Read the note for {taskId}
      </button>
    </p>
  );
}

export function ReviewItem({ catalog, question, selected }: ReviewItemProps) {
  const chosenCount = selected?.length ?? 0;
  const isIncomplete = chosenCount > 0 && chosenCount < requiredSelections(question);
  let note = null;
  if (chosenCount === 0) note = <p className="hint">You did not answer this question.</p>;
  else if (isIncomplete) note = <p className="hint">Your answer was incomplete.</p>;

  return (
    <details className="review-item">
      <summary>
        <span className="chip">{question.domain}</span>
        <span>{question.question}</span>
      </summary>
      <div className="review-body">
        {note}
        <AnswerExplanation
          catalog={catalog}
          question={question}
          selected={selected}
          showOptionText
        />
        <NoteLink catalog={catalog} question={question} />
      </div>
    </details>
  );
}
