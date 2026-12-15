/* One badge: the seal, its name and level as text, and what is still open with a bar. The seal is decoration, the
   level never rests on colour or shape alone. */
import type { CSSProperties } from "react";
import { levelLabel, type Badge } from "../badges";
import { Bar } from "./parts";
import { BadgeSeal } from "./BadgeSeal";

export function BadgeCard({ badge }: { badge: Badge }) {
  const style = badge.domain
    ? ({ "--domain": `var(--d${badge.domain.slice(1)})` } as CSSProperties)
    : undefined;
  const percent = badge.target === 0 ? 0 : Math.round((badge.value / badge.target) * 100);
  return (
    <li
      className="badge-card"
      data-earned={badge.isEarned}
      data-complete={badge.isComplete}
      data-domain={badge.domain}
      data-art={badge.art}
      style={style}
    >
      <div className="badge-card-art">
        <BadgeSeal
          art={badge.art}
          code={badge.domain}
          level={badge.level}
          maxLevel={badge.maxLevel}
        />
      </div>
      <div className="badge-card-body">
        <h3>{badge.title}</h3>
        <p className="badge-level">{levelLabel(badge)}</p>
        <p className="badge-condition">{badge.condition}</p>
        {badge.isComplete ? null : (
          <div className="badge-progress">
            <Bar percent={percent} domain={badge.domain} isDecorative />
            <span className="badge-count">
              {badge.value} / {badge.target}
            </span>
          </div>
        )}
      </div>
    </li>
  );
}
