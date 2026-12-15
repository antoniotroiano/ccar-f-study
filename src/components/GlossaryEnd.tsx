/* End of a glossary round: how many terms were known the first time and the ones to look at again. */
import { roundResult, type GlossaryRound } from "../glossary";
import type { GlossaryTerm } from "../types";

interface GlossaryEndProps {
  round: GlossaryRound;
  terms: readonly GlossaryTerm[];
  onAgain: () => void;
  onBack: () => void;
}

export function GlossaryEnd({ round, terms, onAgain, onBack }: GlossaryEndProps) {
  const { total, knewFirst, missed } = roundResult(round);
  const missedTerms = missed
    .map((id) => terms.find((term) => term.id === id))
    .filter((term): term is GlossaryTerm => term !== undefined);
  return (
    <div className="glossary-end" role="status">
      <p className="glossary-label">Round finished</p>
      <p className="glossary-end-figure">
        <b>{knewFirst}</b> / {total}
      </p>
      <p className="glossary-end-text">Known the first time</p>
      {missedTerms.length > 0 ? (
        <>
          <h2 className="glossary-end-title">To look at again</h2>
          <ul className="glossary-missed">
            {missedTerms.map((term) => (
              <li key={term.id} data-domain={term.domain}>
                <span className="browse-code">{term.domain}</span> <b>{term.term}</b>
                <p className="hint">{term.definition}</p>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <div className="button-row">
        <button className="button" type="button" onClick={onAgain}>
          Another round
        </button>
        <button className="button secondary" type="button" onClick={onBack}>
          Back to the glossary
        </button>
      </div>
    </div>
  );
}
