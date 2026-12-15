/* Side list of the wide glossary: jumps to a domain, and the domain that is in view is marked. */
import { useEffect, useState } from "react";
import { DOMAIN_NAMES } from "../config";
import type { TermGroup } from "../glossary";
import { domainAnchor } from "./GlossaryList";

// A domain counts as "in view" once its heading is above this line, just below the sticky bar
const SPY_LINE = 120;

export function GlossaryNav({ groups }: { groups: TermGroup[] }) {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    function spy() {
      let active = groups[0]?.domain ?? null;
      for (const group of groups) {
        const top = document
          .getElementById(domainAnchor(group.domain))
          ?.getBoundingClientRect().top;
        if (top !== undefined && top <= SPY_LINE) active = group.domain;
      }
      setCurrent(active);
    }
    spy();
    window.addEventListener("scroll", spy, { passive: true });
    return () => window.removeEventListener("scroll", spy);
  }, [groups]);

  function jump(domain: string) {
    document.getElementById(domainAnchor(domain))?.scrollIntoView({ block: "start" });
  }

  return (
    <nav className="glossary-nav" aria-label="Domains">
      <p className="glossary-label">Domains</p>
      {groups.map((group) => (
        <button
          key={group.domain}
          type="button"
          aria-current={current === group.domain ? "true" : undefined}
          onClick={() => jump(group.domain)}
        >
          <span className="glossary-nav-name">
            <b>{group.domain}</b> {DOMAIN_NAMES[group.domain]}
          </span>
          <span className="browse-count">{group.terms.length}</span>
        </button>
      ))}
    </nav>
  );
}
