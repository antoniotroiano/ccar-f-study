/* One wrong (or unanswered) question in a result, opened to the explanation. Used by round and exam results. */
import { useApp } from "../context";
import { taskStatementOf } from "../focus";
import { requiredSelections } from "../quiz";
import type { Catalog, RoundQuestion } from "../types";
import { AnswerExplanation } from "./AnswerExplanation";
import { NoteLink } from "./NoteLink";

interface ReviewItemProps {
  catalog: Catalog;
  question: RoundQuestion;
  selected: number[] | null; // null: nothing was chosen
}

// The round question has no task statement field, so the catalog question is looked up by id
function ReviewNoteLink({ catalog, question }: { catalog: Catalog; question: RoundQuestion }) {
  const { taskStatements } = useApp();
  const source = catalog.questions.find((item) => item.id === question.id);
  return <NoteLink taskId={source ? taskStatementOf(source, taskStatements) : null} />;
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
        <span className="chip" data-domain={question.domain}>
          {question.domain}
        </span>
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
        <ReviewNoteLink catalog={catalog} question={question} />
      </div>
    </details>
  );
}
