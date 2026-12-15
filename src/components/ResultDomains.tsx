/* "By domain" of a round or exam result: weakest first, each domain with a missed question has a Practice button. */
import { DOMAIN_NAMES } from "../config";
import { canPractise, type DomainResult } from "../result-actions";
import { Bar } from "./parts";

interface ResultDomainsProps {
  rows: DomainResult[];
  onPractice: (domain: DomainResult["domain"]) => void;
}

export function ResultDomains({ rows, onPractice }: ResultDomainsProps) {
  return (
    <ul className="result-domains">
      {rows.map((row) => (
        <li className="result-domain" key={row.domain}>
          <span className="domain-name" data-domain={row.domain}>
            {row.domain}
          </span>
          <span className="result-domain-name">{DOMAIN_NAMES[row.domain]}</span>
          <span className="result-domain-score">
            {row.correct}/{row.total} · {row.rate} %
          </span>
          <Bar percent={row.rate} domain={row.domain} />
          {canPractise(row) ? (
            <button
              className="button link"
              type="button"
              aria-label={`Practice ${row.domain}, ${DOMAIN_NAMES[row.domain]}`}
              onClick={() => onPractice(row.domain)}
            >
              Practice {row.domain}
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
