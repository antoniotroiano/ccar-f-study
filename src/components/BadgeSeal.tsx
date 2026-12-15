// Decorative seal of a badge. One colour only (currentColor), so the wrapper decides domain colour or ink, and
// earned versus locked is told by solid fills against a dashed outline, never by hue.
import type { JSX } from "react";

import type { BadgeArt } from "../badges";

type BadgeSealProps = { art: BadgeArt; code?: string; level: number; maxLevel: number };

// 18 outward arcs on a 42 radius: a gently wavy stamp edge, precomputed so no ids or clip paths are needed
const SEAL_EDGE =
  "M48 6A12 12 0 0 1 62.36 8.53A12 12 0 0 1 75 15.83A12 12 0 0 1 84.37 27A12 12 0 0 1 89.36 40.71" +
  "A12 12 0 0 1 89.36 55.29A12 12 0 0 1 84.37 69A12 12 0 0 1 75 80.17A12 12 0 0 1 62.36 87.47" +
  "A12 12 0 0 1 48 90A12 12 0 0 1 33.64 87.47A12 12 0 0 1 21 80.17A12 12 0 0 1 11.63 69" +
  "A12 12 0 0 1 6.64 55.29A12 12 0 0 1 6.64 40.71A12 12 0 0 1 11.63 27A12 12 0 0 1 21 15.83" +
  "A12 12 0 0 1 33.64 8.53A12 12 0 0 1 48 6Z";

const CENTRE = 48;
const INNER_RADIUS = 28;
const OUTER_FILL_OPACITY = 0.18;
const INNER_FILL_OPACITY = 0.32;
const LOCKED_OPACITY = 0.45;
// Pips follow the bottom of the ring band (between inner disc and edge), so five still clear the wavy edge
const PIP_ORBIT = 35;
const PIP_RADIUS = 3;
const PIP_STEP_DEGREES = 15;

function Glyph({
  art,
  code,
  solid,
}: {
  art: BadgeArt;
  code?: string;
  solid: boolean;
}): JSX.Element {
  // Solid parts turn into outlines on a locked seal
  const fill = solid ? "currentColor" : "none";
  switch (art) {
    case "domain":
      return (
        <text
          x={CENTRE}
          y={CENTRE}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="inherit"
          fontSize={26}
          fontWeight={700}
          fill={fill}
          stroke={solid ? "none" : "currentColor"}
          strokeWidth={1.5}
        >
          {code}
        </text>
      );
    case "diagnostic":
      return (
        <g fill="none">
          <circle cx={CENTRE} cy={CENTRE} r={19} />
          <circle cx={CENTRE} cy={CENTRE} r={11} />
          <circle cx={CENTRE} cy={CENTRE} r={4} fill={fill} />
          <path d="M54 42L69 27" />
          <path d="M54 34V42H62" />
        </g>
      );
    case "exam":
      return (
        <g fill="none">
          <circle cx={CENTRE} cy={52} r={18} />
          <path d="M48 34V29M42 28H54M61 39L65 35" />
          <path d="M48 52V42M48 52L55 56" />
          <circle cx={CENTRE} cy={52} r={2} fill={fill} />
        </g>
      );
    case "syllabus":
      return (
        <g fill={fill} strokeWidth={2}>
          {[0, 1, 2].flatMap((row) =>
            [0, 1, 2].map((col) => (
              <rect
                key={`${row}-${col}`}
                x={31 + col * 12.5}
                y={31 + row * 12.5}
                width={9}
                height={9}
                rx={2.5}
              />
            )),
          )}
        </g>
      );
    case "glossary":
      return (
        <g fill="none">
          <path d="M48 37C42 33 35 32 28 33V61C35 60 42 61 48 65C54 61 61 60 68 61V33C61 32 54 33 48 37Z" />
          <path d="M48 37V65" />
        </g>
      );
  }
}

function Pips({ level, maxLevel }: { level: number; maxLevel: number }): JSX.Element {
  const pipCentre = (index: number) => {
    // 90 degrees is straight down; lower indexes sit to the left
    const radians = ((90 - (index - (maxLevel - 1) / 2) * PIP_STEP_DEGREES) * Math.PI) / 180;
    return { x: CENTRE + PIP_ORBIT * Math.cos(radians), y: CENTRE + PIP_ORBIT * Math.sin(radians) };
  };
  return (
    <g strokeWidth={1.75}>
      {Array.from({ length: maxLevel }, (_, index) => (
        <circle
          key={index}
          cx={pipCentre(index).x}
          cy={pipCentre(index).y}
          r={PIP_RADIUS}
          fill={index < level ? "currentColor" : "none"}
        />
      ))}
    </g>
  );
}

export function BadgeSeal({ art, code, level, maxLevel }: BadgeSealProps): JSX.Element {
  const earned = level > 0;
  return (
    <svg
      viewBox="0 0 96 96"
      aria-hidden="true"
      focusable="false"
      className="badge-seal"
      data-earned={earned}
      data-level={level}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {earned ? (
        <g>
          <path
            d={SEAL_EDGE}
            fill="currentColor"
            fillOpacity={OUTER_FILL_OPACITY}
            strokeWidth={2.5}
          />
          <circle
            cx={CENTRE}
            cy={CENTRE}
            r={INNER_RADIUS}
            fill="currentColor"
            fillOpacity={INNER_FILL_OPACITY}
            stroke="none"
          />
          <g strokeWidth={3}>
            <Glyph art={art} code={code} solid />
          </g>
          {maxLevel > 1 && <Pips level={level} maxLevel={maxLevel} />}
        </g>
      ) : (
        <g fill="none" opacity={LOCKED_OPACITY}>
          <path d={SEAL_EDGE} strokeWidth={2.5} strokeDasharray="5 4" />
          <circle
            cx={CENTRE}
            cy={CENTRE}
            r={INNER_RADIUS}
            strokeWidth={1.5}
            strokeDasharray="3 4"
          />
          <g strokeWidth={3}>
            <Glyph art={art} code={code} solid={false} />
          </g>
          {maxLevel > 1 && <Pips level={0} maxLevel={maxLevel} />}
        </g>
      )}
    </svg>
  );
}
