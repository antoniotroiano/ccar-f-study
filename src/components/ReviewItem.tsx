/* One wrong (or unanswered) question in a result, opened to the explanation. Used by round and exam results. */
import { useApp } from "../context";
import { taskStatementOf } from "../focus";
import { reviewStatus, type ReviewStatus } from "../result-actions";
import type { Catalog, RoundQuestion } from "../types";
import { BookmarkButton } from "./BookmarkButton";
import { AnswerExplanation } from "./AnswerExplanation";
import { NoteLink } from "./NoteLink";

interface ReviewItemProps {
  catalog: Catalog;
  question: RoundQuestion;
  selected: number[] | null; // null: nothing was chosen
}

const STATUS_LABELS: Record<ReviewStatus, { icon: string; text: string }> = {
  wrong: { icon: "✕", text: "Wrong" },
  incomplete: { icon: "✕", text: "Incomplete" },
  unanswered: { icon: "○", text: "Not answered" },
};

// The round question has no task statement field, so the catalog question is looked up by id
function useTaskId(catalog: Catalog, question: RoundQuestion): string | null {
  const { taskStatements } = useApp();
  const source = catalog.questions.find((item) => item.id === question.id);
  return source ? taskStatementOf(source, taskStatements) : null;
}

export function ReviewItem({ catalog, question, selected }: ReviewItemProps) {
  const taskId = useTaskId(catalog, question);
  const status = reviewStatus({ question, selected });
  const label = STATUS_LABELS[status];
  let note = null;
  if (status === "unanswered") note = <p className="hint">You did not answer this question.</p>;
  else if (status === "incomplete") note = <p className="hint">Your answer was incomplete.</p>;

  return (
    <details className="review-item">
      <summary>
        <span className="review-meta">
          <span className="chip" data-domain={question.domain}>
            {question.domain}
          </span>
          {taskId ? <span className="review-task">Task {taskId}</span> : null}
          <span className="review-status">
            <span aria-hidden="true">{label.icon}</span> {label.text}
          </span>
        </span>
        <span className="review-stem">{question.question}</span>
      </summary>
      <div className="review-body">
        {note}
        <AnswerExplanation
          catalog={catalog}
          question={question}
          selected={selected}
          showOptionText
        />
        <div className="review-actions">
          <BookmarkButton catalog={catalog} questionId={question.id} />
          <NoteLink taskId={taskId} />
        </div>
      </div>
    </details>
  );
}
