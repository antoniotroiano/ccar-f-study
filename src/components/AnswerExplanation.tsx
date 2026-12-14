/* Why the correct option is right, why the chosen wrong ones are wrong, the remaining options on demand,
   and the sources. Letters follow the order shown on screen. */
import { reviewOf } from "../data/question-reviews";
import { formatCheckedDate, joinLetters, letterOf } from "../lib/format";
import { reviewLabel } from "../lib/review-label";
import type { Catalog, RoundOption, RoundQuestion, SourceEntry } from "../types";

const HTTP_URL = /^https?:\/\//i;

function SourceItem({ source }: { source: SourceEntry }) {
  // Docs are checked against their markdown version (.md); readers get the normal web page.
  const href = source.url && HTTP_URL.test(source.url) ? source.url.replace(/\.md$/, "") : "";
  return (
    <>
      <p className="source">
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer">
            {source.label}
          </a>
        ) : (
          source.label
        )}
      </p>
      {source.quote ? <blockquote className="source-quote">“{source.quote}”</blockquote> : null}
    </>
  );
}

// "Where this comes from": check date of the catalog, the Exam Guide passage and supporting product docs
export function Sources({ catalog, question }: { catalog: Catalog; question: RoundQuestion }) {
  const docs = question.docs;
  if (!question.source && docs.length === 0) return null;
  const checked = catalog.sourcesCheckedAt ? formatCheckedDate(catalog.sourcesCheckedAt) : "";
  return (
    <div className="sources">
      <h4 className="why-title">Where this comes from</h4>
      {checked ? <p className="sources-date">Sources checked {checked}</p> : null}
      {question.source ? <SourceItem source={question.source} /> : null}
      {docs.map((doc, index) => (
        <SourceItem source={doc} key={`${doc.label}-${index}`} />
      ))}
    </div>
  );
}

interface WhyProps {
  title: string;
  body: string | null | undefined;
  optionText?: string;
}

function Why({ title, body, optionText }: WhyProps) {
  return (
    <div className="why">
      <h4 className="why-title">{title}</h4>
      {optionText ? <p className="why-option">{optionText}</p> : null}
      <p>{body || <span className="no-explanation">No explanation provided.</span>}</p>
    </div>
  );
}

function ReviewLine({ catalog, question }: { catalog: Catalog; question: RoundQuestion }) {
  // Imported catalogs carry no label at all
  if (catalog.imported) return null;
  return (
    <p className="hint review-label">
      {reviewLabel(reviewOf(catalog, question), formatCheckedDate)}
    </p>
  );
}

interface AnswerExplanationProps {
  catalog: Catalog;
  question: RoundQuestion;
  selected: number[] | null;
  showOptionText: boolean; // repeat the option text where the options themselves are not on screen
  showReview?: boolean; // the review label, off in search results
}

export function AnswerExplanation({
  catalog,
  question,
  selected,
  showOptionText,
  showReview = true,
}: AnswerExplanationProps) {
  const indexOf = (option: RoundOption) => question.options.indexOf(option);
  const correct = question.options.filter((option) => option.isCorrect);
  const chosenWrong = (selected ?? [])
    .map((index) => question.options[index])
    .filter((option): option is RoundOption => option !== undefined && !option.isCorrect);
  const others = question.options.filter(
    (option) => !option.isCorrect && !chosenWrong.includes(option),
  );

  const correctLetters = correct.map((option) => letterOf(indexOf(option)));
  const correctText = correct
    .map((option) => `${letterOf(indexOf(option))}: ${option.text}`)
    .join(" · ");
  const correctBody = question.explanation || correct.map((option) => option.explanation).join(" ");

  return (
    <>
      <Why
        title={`Why ${joinLetters(correctLetters)} ${correct.length > 1 ? "are" : "is"} correct`}
        body={correctBody}
        optionText={showOptionText ? correctText : undefined}
      />
      {chosenWrong.map((option) => (
        <Why
          key={option.originalIndex}
          title={`Why ${letterOf(indexOf(option))} is wrong`}
          body={option.explanation}
          optionText={showOptionText ? option.text : undefined}
        />
      ))}
      {others.length > 0 ? (
        <details className="why-others">
          <summary>Why the other options are wrong</summary>
          <ul>
            {others.map((option) => (
              <li key={option.originalIndex}>
                <strong>{letterOf(indexOf(option))}</strong>{" "}
                {showOptionText ? <span className="why-option">{option.text}</span> : null}
                {option.explanation || (
                  <span className="no-explanation">No explanation provided.</span>
                )}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <Sources catalog={catalog} question={question} />
      {showReview ? <ReviewLine catalog={catalog} question={question} /> : null}
    </>
  );
}
