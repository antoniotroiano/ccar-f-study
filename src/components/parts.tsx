/* Small building blocks used on several screens. They use the class names of the old stylesheet. */
import type { ReactNode } from "react";
import { CONFIG } from "../config";
import type { Domain } from "../config";
import { formatRate } from "../lib/format";
import type { DomainStats } from "../stats";
import { weakestOf } from "../stats-view";
import { Icon } from "./Icon";

// With a domain the fill takes its colour, as on Home; the code next to the bar carries the meaning
// isDecorative hides it from screen readers when the same number stands next to it as text
export function Bar({
  percent,
  domain,
  isDecorative = false,
}: {
  percent: number;
  domain?: Domain;
  isDecorative?: boolean;
}) {
  return (
    <div className="bar" data-domain={domain} aria-hidden={isDecorative || undefined}>
      <div className="bar-fill" style={{ width: `${percent}%` }} />
    </div>
  );
}

export function WeakBadge() {
  return (
    <span className="badge-weak">
      <Icon name="warning" />
      Weak area
    </span>
  );
}

// A domain under the target that is not the weakest: plain text, so the page keeps one red label
export function BelowTargetBadge() {
  return <span className="badge-below">Below target</span>;
}

export function BackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="back-link" type="button" onClick={onClick}>
      <Icon name="back" />
      {label}
    </button>
  );
}

interface ChoiceProps {
  label: string;
  fullName?: string; // spoken and shown on hover when the label is only a short code such as D1
  isSelected: boolean;
  onSelect: () => void;
}

export function Choice({ label, fullName, isSelected, onSelect }: ChoiceProps) {
  return (
    <button
      className="choice"
      type="button"
      aria-pressed={isSelected}
      aria-label={fullName}
      title={fullName}
      onClick={onSelect}
    >
      {label}
    </button>
  );
}

interface SwitchRowProps {
  id: string;
  label: string;
  isOn: boolean;
  onToggle: () => void;
  children: ReactNode; // the explanation under the label
  className?: string;
}

export function SwitchRow({ id, label, isOn, onToggle, children, className }: SwitchRowProps) {
  return (
    <div className={className ? `switch-row ${className}` : "switch-row"}>
      <button
        className="switch"
        type="button"
        role="switch"
        aria-checked={isOn}
        aria-labelledby={id}
        onClick={onToggle}
      >
        <span className="switch-knob" />
      </button>
      <div>
        <p className="switch-label" id={id}>
          {label}
          <span className="switch-state" aria-hidden="true">
            {" "}
            · {isOn ? "on" : "off"}
          </span>
        </p>
        <p className="hint">{children}</p>
      </div>
    </div>
  );
}

export function DomainStatus({ domains }: { domains: DomainStats[] }) {
  if (domains.length === 0) return null;
  // Without an answer every row would be a dash: one line says when the rates appear
  if (!domains.some((item) => item.recent.total > 0)) {
    return (
      <>
        <h2>Your domains</h2>
        <p className="hint">Your rate per domain appears after your first answers.</p>
      </>
    );
  }
  const weakest = weakestOf(domains);
  return (
    <>
      <h2>Your domains</h2>
      <p className="hint">
        Rate of your last {CONFIG.LAST_ANSWERS_WINDOW} answers per domain. Weak area: the lowest
        rate below {CONFIG.WEAK_THRESHOLD} %, with at least {CONFIG.MIN_ANSWERS} answers.
      </p>
      <ul className="domain-list domain-list-wide">
        {domains.map((item) => (
          <li className="domain-row" key={item.domain}>
            <span className="domain-name" data-domain={item.domain}>
              {item.domain}
            </span>
            {item.recent.total >= CONFIG.MIN_ANSWERS && item.recent.rate !== null ? (
              <Bar percent={item.recent.rate} domain={item.domain} />
            ) : (
              <div className="bar" />
            )}
            <span className="domain-score">
              {formatRate(item.recent, true)}
              {item.recent.total >= CONFIG.MIN_ANSWERS ? <small> correct</small> : null}
            </span>
            <span className="domain-flag">
              {item.domain === weakest ? <WeakBadge /> : item.isWeak ? <BelowTargetBadge /> : null}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
