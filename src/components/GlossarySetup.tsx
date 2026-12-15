/* Setup of a glossary round: direction, number of terms and domain. The choice stays in the screen. */
import { DOMAINS, DOMAIN_NAMES } from "../config";
import {
  GLOSSARY_ROUND_SIZES,
  glossaryCounts,
  type GlossaryDirection,
  type GlossaryFilter,
} from "../glossary";
import type { GlossaryTerm } from "../types";

export interface GlossarySetupChoice {
  direction: GlossaryDirection;
  size: number;
  filter: GlossaryFilter;
}

interface GlossarySetupProps {
  terms: readonly GlossaryTerm[];
  choice: GlossarySetupChoice;
  onChange: (choice: GlossarySetupChoice) => void;
  onStart: () => void;
}

const DIRECTIONS: { value: GlossaryDirection; label: string; hint: string }[] = [
  { value: "term-to-definition", label: "Term → definition", hint: "See the term, recall it" },
  { value: "definition-to-term", label: "Definition → term", hint: "Name the hidden term" },
];

export function GlossarySetup({ terms, choice, onChange, onStart }: GlossarySetupProps) {
  const counts = glossaryCounts(terms);
  const available = counts[choice.filter];
  const length = Math.min(choice.size, available);
  return (
    <div className="glossary-setup">
      <fieldset>
        <legend>Direction</legend>
        <div className="glossary-seg">
          {DIRECTIONS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={choice.direction === item.value}
              onClick={() => onChange({ ...choice, direction: item.value })}
            >
              {item.label}
              <small>{item.hint}</small>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Terms in the round</legend>
        <div className="glossary-seg">
          {GLOSSARY_ROUND_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              aria-pressed={choice.size === size}
              onClick={() => onChange({ ...choice, size })}
            >
              {size}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Domain</legend>
        <div className="glossary-domains">
          {(["all", ...DOMAINS] as GlossaryFilter[]).map((filter) => (
            <button
              key={filter}
              className="browse-chip"
              type="button"
              aria-pressed={choice.filter === filter}
              aria-label={filter === "all" ? undefined : `${filter} ${DOMAIN_NAMES[filter]}`}
              onClick={() => onChange({ ...choice, filter })}
            >
              {filter === "all" ? "All" : filter} <b>{counts[filter]}</b>
            </button>
          ))}
        </div>
      </fieldset>
      <p className="hint">
        New terms and terms in box 1 come first. Your answers move a term between boxes 1 and 5.
        Nothing is counted in the statistics.
      </p>
      <button className="button" type="button" disabled={length === 0} onClick={onStart}>
        {length === 0 ? "No terms yet" : `Start ${length} ${length === 1 ? "card" : "cards"}`}
      </button>
    </div>
  );
}
