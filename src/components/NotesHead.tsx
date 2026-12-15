/* Top of the Notes page: the page title (a tab, so no back link), a tab line to switch the domain, then the domain
   numeral with its progress. No card and no border: the colour says which domain it is, the text says it too. */
import { DOMAINS, DOMAIN_NAMES, type Domain } from "../config";
import type { NotesProgress } from "../notes-status";

interface NotesHeadProps {
  domain: Domain;
  progress: NotesProgress;
  weight: number; // exam weight in percent
  onSelectDomain: (domain: Domain) => void;
}

function questionsLine(progress: NotesProgress): string {
  if (progress.questions === 0) return "No questions yet";
  if (progress.seenQuestions === 0) return `${progress.questions} questions to practise`;
  return `${progress.seenQuestions} of ${progress.questions} questions seen`;
}

export function NotesHead({ domain, progress, weight, onSelectDomain }: NotesHeadProps) {
  const fill = progress.questions ? (progress.seenQuestions / progress.questions) * 100 : 0;
  return (
    <header className="notes-head" data-domain={domain}>
      <h1 className="page-title">
        <strong>Notes</strong>
      </h1>
      <div className="notes-tabs" role="group" aria-label="Domain">
        {DOMAINS.map((item) => (
          <button
            key={item}
            type="button"
            className="notes-tab"
            aria-pressed={item === domain}
            onClick={() => onSelectDomain(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="notes-hero">
        <div className="notes-numeral" aria-hidden="true">
          D<b>{domain.slice(1)}</b>
        </div>
        <h2 className="notes-name">
          <span className="sr-only">{domain} ·</span> {DOMAIN_NAMES[domain]}
        </h2>
        <p className="notes-figure">
          <span className="notes-count">{progress.covered}</span>
          <span className="notes-of">/ {progress.topics} complete</span>
          <span className="notes-seen">{questionsLine(progress)}</span>
        </p>
        <div className="notes-bar-fill" aria-hidden="true">
          <i style={{ width: `${fill}%` }} />
        </div>
        <p className="notes-meta">
          <span>
            <b>{progress.topics}</b> task statements
          </span>
          <span>
            <b>{progress.questions}</b> questions
          </span>
          <span>
            <b>{weight} %</b> of the exam
          </span>
        </p>
      </div>
    </header>
  );
}
