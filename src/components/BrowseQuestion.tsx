/* One question of the Browse page, opened: the scenario, the options with the right ones marked, the explanation,
   the star and the link to the study note. Nothing is answered or counted here. */
import { taskStatementOf } from "../focus";
import { letterOf } from "../lib/format";
import { buildQuestion } from "../quiz";
import { useApp } from "../context";
import type { Catalog, Question } from "../types";
import { AnswerExplanation } from "./AnswerExplanation";
import { BookmarkButton } from "./BookmarkButton";
import { NoteLink } from "./NoteLink";
import { ScenarioBox } from "./ScenarioBox";

interface BrowseQuestionProps {
  catalog: Catalog;
  question: Question;
  onStarChange: () => void;
}

export function BrowseQuestion({ catalog, question, onStarChange }: BrowseQuestionProps) {
  const { taskStatements } = useApp();
  // The options stay in the order of the catalog, nothing is answered here
  const shown = buildQuestion(
    question,
    question.options.map((_, index) => index),
    0,
  );
  const isMultiple = question.correct.length > 1;

  return (
    <div className="browse-question">
      <ScenarioBox catalog={catalog} question={shown} />
      <ol className="browse-options" aria-label="Answer options">
        {shown.options.map((option, index) => (
          <li key={option.originalIndex} className={option.isCorrect ? "correct" : undefined}>
            <span className="browse-letter" aria-hidden="true">
              {letterOf(index)}
            </span>
            <span>
              <span className="browse-option-text">{option.text}</span>
              {option.isCorrect ? (
                <span className="browse-correct">
                  <span aria-hidden="true">✓</span> Correct answer
                </span>
              ) : null}
            </span>
          </li>
        ))}
      </ol>
      <p className="hint browse-kind">
        {isMultiple ? `Select ${question.correct.length}` : "Select 1"}
      </p>
      <AnswerExplanation catalog={catalog} question={shown} selected={[]} showOptionText={false} />
      <div className="browse-actions">
        <BookmarkButton
          key={question.id}
          catalog={catalog}
          questionId={question.id}
          onChange={onStarChange}
        />
        <NoteLink taskId={taskStatementOf(question, taskStatements)} />
      </div>
    </div>
  );
}
