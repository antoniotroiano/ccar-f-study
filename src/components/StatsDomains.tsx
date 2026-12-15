/* Stats: one row per domain with the rate of the last answers, a tick at the target and one status line.
   The colour only says "this domain"; the code, the number and the words carry the meaning. A row under the target
   leads on to a round in that domain. The rows can be put in order of the weakest first. */
import { useState } from "react";
import type { CSSProperties } from "react";
import { CONFIG, DOMAIN_NAMES } from "../config";
import { useApp } from "../context";
import { useStartRound } from "../hooks/use-start-round";
import { formatTableRate } from "../lib/format";
import type { DomainStats } from "../stats";
import {
  domainState,
  needsPractice,
  showsAllTimeNote,
  sortDomains,
  weakestOf,
} from "../stats-view";
import type { DomainOrder, DomainState } from "../stats-view";
import type { Catalog } from "../types";
import { StatsMeter } from "./StatsMeter";

function stateParts(state: DomainState, answers: number): { label: string; detail: string } {
  if (state.kind === "weak" || state.kind === "below") {
    const points = `${state.pointsBelow} point${state.pointsBelow === 1 ? "" : "s"}`;
    return {
      label: state.kind === "weak" ? "Weak area" : "Below target",
      detail: `${points} under target`,
    };
  }
  if (state.kind === "onTarget") return { label: "On target", detail: "" };
  return { label: "Not enough data yet", detail: `${answers} of ${CONFIG.MIN_ANSWERS} answers` };
}

const ORDERS: { order: DomainOrder; label: string }[] = [
  { order: "domain", label: "By domain" },
  { order: "weakest", label: "Weakest first" },
];

export function StatsDomains({ domains, catalog }: { domains: DomainStats[]; catalog: Catalog }) {
  const { state: appState } = useApp();
  const startRound = useStartRound();
  const [order, setOrder] = useState<DomainOrder>("domain");
  const weakest = weakestOf(domains);
  // a small catalog has one fixed round, so there is no round of one domain to start
  const canPractice = !catalog.fixedRound;
  const sorted = sortDomains(domains, order);

  return (
    <>
      <div className="stats-order" role="group" aria-label="Order of the domains">
        {ORDERS.map((item) => (
          <button
            key={item.order}
            type="button"
            className="stats-order-option"
            aria-pressed={order === item.order}
            onClick={() => setOrder(item.order)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <ul
        className="stats-domains"
        style={{ "--rows": Math.ceil(sorted.length / 2) } as CSSProperties}
      >
        {sorted.map((item) => {
          const state = domainState(item, item.domain === weakest);
          const hasRate = item.recent.total >= CONFIG.MIN_ANSWERS && item.recent.rate !== null;
          const parts = stateParts(state, item.recent.total);
          const label = hasRate
            ? `${item.recent.rate} percent, target ${CONFIG.READY_TARGET}`
            : "No rate yet";
          return (
            <li
              className={`stats-domain stats-domain-${item.domain.toLowerCase()}${state.kind === "weak" ? " is-weak" : ""}`}
              key={item.domain}
            >
              <span className="stats-domain-code">{item.domain}</span>
              <span className="stats-domain-name">{DOMAIN_NAMES[item.domain]}</span>
              <span className="stats-domain-rate">
                {formatTableRate(item.recent)}
                {showsAllTimeNote(item) ? (
                  <small>{formatTableRate(item.allTime)} all time</small>
                ) : null}
              </span>
              <StatsMeter
                percent={hasRate ? (item.recent.rate ?? 0) : 0}
                label={label}
                mark={CONFIG.READY_TARGET}
              />
              <span className="stats-domain-state">
                <strong>{parts.label}</strong>
                {parts.detail ? ` · ${parts.detail}` : ""}
                {item.recent.total > 0 && state.kind !== "noData"
                  ? ` · ${item.recent.total} answers`
                  : ""}
              </span>
              {canPractice && needsPractice(state) ? (
                <button
                  className="link-button stats-domain-action"
                  type="button"
                  onClick={() =>
                    void startRound(catalog, item.domain, appState.settings.length, "mixed")
                  }
                >
                  Practice {item.domain}
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </>
  );
}
