/* One row per domain from a diagnostic result, weakest first: the ones to start with marked, a Practice link on each
   row that has something to practise. */
import { CONFIG, DOMAINS, DOMAIN_NAMES } from "../config";
import { canPractiseDiagnosticRow, diagnosticAdvice, diagnosticRows } from "../learning";
import type { DiagnosticEntry } from "../types";
import { Bar } from "./parts";

interface DiagnosticCardsProps {
  perDomain: DiagnosticEntry["perDomain"];
  onPractice: (domain: string) => void;
  // The Diagnostic page leads with one button for the weakest domain instead of the sentence; the result page has its own.
  leadAction?: boolean;
  // Where "Open Practice" leads when everything was right; without it the sentence has no link
  onOpenPractice?: () => void;
  // False where a head above already says where to start (the result page)
  showsIntro?: boolean;
  // The result is out of date: the lead button steps back, the page leads with "Take the diagnostic again"
  isStale?: boolean;
}

export function DiagnosticCards({
  perDomain,
  onPractice,
  leadAction = false,
  onOpenPractice,
  showsIntro = true,
  isStale = false,
}: DiagnosticCardsProps) {
  const advice = diagnosticAdvice(perDomain);
  const startDomains = advice.start.map((item) => item.domain);
  const questionsPerDomain = Math.round(CONFIG.DIAGNOSTIC_QUESTIONS / DOMAINS.length);
  const leadDomain = startDomains[0];

  return (
    <>
      {!showsIntro || advice.rated.length === 0 ? null : startDomains.length === 0 ? (
        <p>
          Everything was right. Try a timed exam or a scenario round next.
          {onOpenPractice ? (
            <>
              {" "}
              <button className="link-button" type="button" onClick={onOpenPractice}>
                Open Practice
              </button>
            </>
          ) : null}
        </p>
      ) : leadAction ? null : (
        <p>
          Start with{" "}
          {startDomains.map((domain, position) => (
            <span key={domain}>
              {position > 0 ? " and " : ""}
              <strong>{domain}</strong>
            </span>
          ))}
          .
        </p>
      )}
      {leadAction && leadDomain ? (
        <div className="button-row">
          <button
            className={`button${isStale ? " secondary" : ""}`}
            type="button"
            onClick={() => onPractice(leadDomain)}
          >
            Practice {leadDomain} first
          </button>
        </div>
      ) : null}
      <ul className="result-domains diagnostic-rows">
        {diagnosticRows(perDomain).map((row) => (
          <li className="result-domain" key={row.domain}>
            <span className="domain-name" data-domain={row.domain}>
              {row.domain}
            </span>
            <span className="result-domain-name">
              {row.isStart ? <span className="badge-start">Start here</span> : null}
              {DOMAIN_NAMES[row.domain]}
            </span>
            {row.isRated ? (
              <>
                <span className="result-domain-score">
                  {row.correct}/{row.total} right · {row.rate} %
                </span>
                <Bar percent={row.rate} domain={row.domain} isDecorative />
              </>
            ) : (
              <p className="hint diagnostic-unrated">
                Only {row.total} {row.total === 1 ? "answer" : "answers"}: a domain is rated from{" "}
                {CONFIG.DIAGNOSTIC_MIN_PER_DOMAIN}.
              </p>
            )}
            {canPractiseDiagnosticRow(row) ? (
              <button className="button link" type="button" onClick={() => onPractice(row.domain)}>
                Practice {row.domain}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
      <p className="hint">
        Only about {questionsPerDomain} questions per domain, so this is a rough guide, not a
        measurement.
      </p>
    </>
  );
}
