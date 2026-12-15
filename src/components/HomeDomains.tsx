/* Home: one row per exam domain with the share of its questions seen. The colour only says "this domain" and the
   code and the number say the rest, so it never carries meaning alone. */
import { DOMAIN_NAMES } from "../config";
import type { DomainStats } from "../stats";

export function HomeDomains({ domains }: { domains: DomainStats[] }) {
  if (domains.length === 0) return null;
  return (
    <div className="home-domains">
      <p className="home-domains-title">Questions seen per domain</p>
      <ul className="home-domain-list">
        {domains.map(({ domain, coverage }) => (
          <li className={`home-domain home-domain-${domain.toLowerCase()}`} key={domain}>
            <span className="home-domain-code">{domain}</span>
            <span className="home-domain-name">{DOMAIN_NAMES[domain]}</span>
            <span className="home-domain-percent">
              {coverage.percent} % <small>seen</small>
            </span>
            <span
              className="home-domain-track"
              role="img"
              aria-label={`${coverage.seen} of ${coverage.total} questions seen`}
            >
              <span className="home-domain-fill" style={{ width: `${coverage.percent}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
