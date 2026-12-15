/* The rate of the last answers over time, with the target as a dashed line. Drawn in a 100 x 100 box and
   stretched, so the stroke keeps its width through vector-effect and the end point is an HTML dot. The scale of the
   box is printed under it, because it follows the data. */
import { CONFIG } from "../config";
import { formatShortDate } from "../lib/format";
import type { TrendPoint } from "../stats";
import { trendShape } from "../stats-view";

export function TrendLine({ trend }: { trend: TrendPoint[] }) {
  const first = trend[0];
  const last = trend[trend.length - 1];
  if (!first || !last || trend.length < 2) return null;
  const shape = trendShape(trend, CONFIG.READY_TARGET);
  const end = shape.points[shape.points.length - 1];
  const description = `Rate over the last ${CONFIG.LAST_ANSWERS_WINDOW} answers: ${first.rate} % on ${formatShortDate(first.t)}, ${last.rate} % now. Target ${CONFIG.READY_TARGET} %. Scale ${shape.low} to ${shape.high} %.`;
  return (
    <figure className="trend">
      <div className="trend-plot" role="img" aria-label={description}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <line
            className="trend-target"
            x1="0"
            x2="100"
            y1={shape.targetY}
            y2={shape.targetY}
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            className="trend-line"
            fill="none"
            vectorEffect="non-scaling-stroke"
            points={shape.points.map((point) => `${point.x},${point.y}`).join(" ")}
          />
        </svg>
        <span className="trend-target-label" style={{ top: `${shape.targetY}%` }}>
          Target {CONFIG.READY_TARGET}&nbsp;%
        </span>
        {end ? <span className="trend-end" style={{ top: `${end.y}%` }} /> : null}
      </div>
      <figcaption>
        <span>
          {formatShortDate(first.t)} · {first.rate}&nbsp;%
        </span>
        <span>
          Scale {shape.low}–{shape.high}&nbsp;%
        </span>
        <span>Now · {last.rate}&nbsp;%</span>
      </figcaption>
    </figure>
  );
}
