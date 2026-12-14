/* One card per domain from a diagnostic result: the weakest ones marked, with a Practice button each. */
import { CONFIG, DOMAINS, DOMAIN_NAMES } from "../config";
import { diagnosticAdvice } from "../learning";
import { percent } from "../quiz";
import type { DiagnosticEntry } from "../types";
import { Bar } from "./parts";

interface DiagnosticCardsProps {
  perDomain: DiagnosticEntry["perDomain"];
  onPractice: (domain: string) => void;
}

export function DiagnosticCards({ perDomain, onPractice }: DiagnosticCardsProps) {
  const advice = diagnosticAdvice(perDomain);
  const startDomains = advice.start.map((item) => item.domain);
  const questionsPerDomain = Math.round(CONFIG.DIAGNOSTIC_QUESTIONS / DOMAINS.length);

  return (
    <>
      {advice.rated.length === 0 ? null : startDomains.length === 0 ? (
        <p>Everything was right. Try a timed exam or a scenario round next.</p>
      ) : (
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
      <ul className="diagnostic-list">
        {DOMAINS.map((domain) => {
          const entry = perDomain[domain];
          if (!entry) return null;
          const total = entry.correct + entry.wrong;
          const isRated = advice.rated.some((item) => item.domain === domain);
          const isStart = startDomains.includes(domain);
          const rate = percent(entry.correct, total);
          return (
            <li className={`diagnostic-domain${isStart ? " start-here" : ""}`} key={domain}>
              <div className="diagnostic-domain-head">
                <span className="chip" data-domain={domain}>
                  {domain}
                </span>
                <span className="diagnostic-domain-name">{DOMAIN_NAMES[domain]}</span>
                {isStart ? <span className="badge-start">Start here</span> : null}
              </div>
              {isRated ? (
                <>
                  <Bar percent={rate} />
                  <p className="hint">
                    {entry.correct}/{total} right · {rate} %
                  </p>
                </>
              ) : (
                <p className="hint">Too few answers to rate ({total}).</p>
              )}
              <button className="button secondary" type="button" onClick={() => onPractice(domain)}>
                Practice {domain}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="hint">
        Only about {questionsPerDomain} questions per domain, so this is a rough guide, not a
        measurement.
      </p>
    </>
  );
}
