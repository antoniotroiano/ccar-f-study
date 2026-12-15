/* Stats: a short line about the badges with the way to the Badges page. The badges themselves are worked out there. */
import { useMemo } from "react";
import { badgeSummary } from "../badges";
import { loadBadges } from "../badges-flow";
import { useApp } from "../context";

export function StatsBadges() {
  const { state, taskStatements, navigate } = useApp();
  const badges = useMemo(
    () => loadBadges(state.catalogs, taskStatements),
    [state.catalogs, taskStatements],
  );
  if (badges.length === 0) return null;
  return (
    <div className="stats-badges">
      <p className="stats-badges-total">
        <strong>{badgeSummary(badges)}</strong> badges earned
      </p>
      <button className="link-button" type="button" onClick={() => navigate({ name: "badges" })}>
        See badges
      </button>
    </div>
  );
}
