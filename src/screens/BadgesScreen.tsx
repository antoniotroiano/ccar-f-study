/* Badges: milestones of learning, worked out from the stored data each time the page opens. Nothing is saved or
   announced, so a badge is a state: it can go away when the data changes. Safe areas: the page has no fixed bar. */
import { useMemo, useState } from "react";
import { BadgeCard } from "../components/BadgeCard";
import { BackLink } from "../components/parts";
import {
  BADGE_FILTERS,
  BADGE_GROUPS,
  badgeCounts,
  badgeSummary,
  filterBadges,
  type BadgeFilter,
} from "../badges";
import { loadBadges } from "../badges-flow";
import { useApp } from "../context";

const FILTER_LABELS: Record<BadgeFilter, string> = {
  all: "All",
  earned: "Earned",
  locked: "Locked",
};

const EMPTY_TEXT: Record<BadgeFilter, string> = {
  all: "There is no catalog to earn badges in yet.",
  earned: "Nothing earned yet. The first one is the Diagnostic.",
  locked: "Every badge is earned.",
};

export function BadgesScreen() {
  const { state, taskStatements, navigate } = useApp();
  const [filter, setFilter] = useState<BadgeFilter>("all");
  const badges = useMemo(
    () => loadBadges(state.catalogs, taskStatements),
    [state.catalogs, taskStatements],
  );
  const counts = badgeCounts(badges);
  const shown = filterBadges(badges, filter);

  return (
    <section className="screen badges-screen">
      <BackLink label="Stats" onClick={() => navigate({ name: "stats" })} />
      <h1 className="page-title">
        <strong>Badges</strong>
      </h1>
      <p className="badges-summary">
        <strong>{badgeSummary(badges)}</strong> earned
      </p>
      <p className="hint">
        Badges show where you stand. They are worked out from your answers when you open this page,
        so one can go away when your data changes.
      </p>
      <div className="browse-chips" role="group" aria-label="Filter badges">
        {BADGE_FILTERS.map((item) => (
          <button
            key={item}
            className="browse-chip"
            type="button"
            aria-pressed={filter === item}
            onClick={() => setFilter(item)}
          >
            {FILTER_LABELS[item]} <b>{counts[item]}</b>
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="hint badges-empty">{EMPTY_TEXT[filter]}</p>
      ) : (
        BADGE_GROUPS.map(({ group, title }) => {
          const inGroup = shown.filter((badge) => badge.group === group);
          if (inGroup.length === 0) return null;
          return (
            <section className="badges-group" key={group} aria-labelledby={`badges-${group}`}>
              <h2 id={`badges-${group}`}>{title}</h2>
              <ul className="badges-grid">
                {inGroup.map((badge) => (
                  <BadgeCard key={badge.id} badge={badge} />
                ))}
              </ul>
            </section>
          );
        })
      )}
    </section>
  );
}
