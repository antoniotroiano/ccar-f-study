/* The list of the glossary. On a phone: one fold per domain, one row per term that opens in place. On a wide screen
   (like the glossary of the iSAQB trainer) every term is a full card with its definition, the line to remember, an
   example and the link to the note, under a heading per domain. The five dots show the box of the term. */
import { CONFIG, DOMAIN_NAMES } from "../config";
import { useApp } from "../context";
import { LEARN } from "../data/learn";
import { termBox, type TermGroup } from "../glossary";
import { noteDomainOf } from "../search";
import type { GlossaryTerm, ProgressMap } from "../types";
import { Icon } from "./Icon";

interface GlossaryListProps {
  groups: TermGroup[];
  totals: Record<string, number>; // terms per domain without a filter, for "2 of 13"
  progress: ProgressMap;
  openId: string | null;
  isWide: boolean;
  onOpen: (termId: string | null) => void;
}

export function domainAnchor(domain: string): string {
  return `glossary-${domain}`;
}

function BoxDots({ box }: { box: number }) {
  return (
    <span
      className="glossary-box"
      role="img"
      aria-label={box > 0 ? `Box ${box} of ${CONFIG.MAX_BOX}` : "New"}
    >
      {Array.from({ length: CONFIG.MAX_BOX }, (_, index) => (
        <i key={index} className={index < box ? "on" : undefined} />
      ))}
    </span>
  );
}

function TermBody({ term }: { term: GlossaryTerm }) {
  const { navigate } = useApp();
  return (
    <div className="glossary-body">
      <p>{term.definition}</p>
      <div>
        <p className="glossary-label">Remember</p>
        <p className="glossary-remember">{term.remember}</p>
      </div>
      {term.example ? (
        <div>
          <p className="glossary-label">Example</p>
          <p>{term.example}</p>
        </div>
      ) : null}
      {noteDomainOf(term.taskId, LEARN) ? (
        <p>
          <button
            className="button ghost note-link"
            type="button"
            onClick={() => navigate({ name: "learn", taskId: term.taskId })}
          >
            Read the note for {term.taskId}
          </button>
        </p>
      ) : null}
    </div>
  );
}

export function GlossaryList({
  groups,
  totals,
  progress,
  openId,
  isWide,
  onOpen,
}: GlossaryListProps) {
  if (isWide) {
    return (
      <>
        {groups.map((group) => (
          <section
            key={group.domain}
            id={domainAnchor(group.domain)}
            className="glossary-domain"
            data-domain={group.domain}
            aria-label={`${group.domain} ${DOMAIN_NAMES[group.domain]}`}
          >
            <h2 className="glossary-domain-title">
              <span className="browse-code">{group.domain}</span> {DOMAIN_NAMES[group.domain]}
              <span className="browse-count">{group.terms.length}</span>
            </h2>
            {group.terms.map((term) => (
              <article key={term.id} className="glossary-card">
                <h3 className="glossary-term">
                  {term.term}
                  <BoxDots box={termBox(progress, term.id)} />
                </h3>
                <TermBody term={term} />
              </article>
            ))}
          </section>
        ))}
      </>
    );
  }
  return (
    <>
      {groups.map((group) => (
        <details key={group.domain} className="browse-domain" data-domain={group.domain} open>
          <summary>
            <span className="browse-code">{group.domain}</span>
            <span className="browse-domain-name">{DOMAIN_NAMES[group.domain]}</span>
            <span className="browse-count">
              {group.terms.length === totals[group.domain]
                ? group.terms.length
                : `${group.terms.length} of ${totals[group.domain]}`}
            </span>
            <Icon name="down" />
          </summary>
          <ul className="browse-rows">
            {group.terms.map((term) => {
              const isOpen = openId === term.id;
              return (
                <li key={term.id}>
                  <button
                    className="glossary-row"
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => onOpen(isOpen ? null : term.id)}
                  >
                    <span className="glossary-term">
                      {term.term}
                      <BoxDots box={termBox(progress, term.id)} />
                    </span>
                    <Icon name="down" />
                    {isOpen ? null : <span className="glossary-short">{term.definition}</span>}
                  </button>
                  {isOpen ? <TermBody term={term} /> : null}
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </>
  );
}
