/* Tunable values: change them here, nothing else needs to be touched. */
export const CONFIG = {
  ROUND_LENGTHS: [5, 10, 15, 20],
  DEFAULT_ROUND_LENGTH: 10,
  REPEAT_WRONG_DEFAULT: false, // default of the per-catalog switch "repeat wrong questions at the end of the round"
  MAX_REPEATS: 3, // a wrong question comes back at most this many times in one round
  NEW_QUESTION_SHARE: 0.5, // share of a round filled with new questions (when enough exist)
  MAX_BOX: 5,
  SAFE_BOX: 4, // a question in this box or higher counts as safe (about three Sure in a row since the last mistake)
  DIAGNOSTIC_QUESTIONS: 20, // length of the diagnostic round (split by the exam domain weights)
  DIAGNOSTIC_MIN_PER_DOMAIN: 2, // a domain needs at least this many diagnostic answers to be named in the recommendation

  WEAK_THRESHOLD: 70, // a domain below this rate (percent) is a weak area ...
  MIN_ANSWERS: 10, // ... once at least this many answers exist

  LAST_ANSWERS_WINDOW: 100, // "last N answers" for rates and the ready indicator
  READY_TARGET: 70, // every domain needs this rate (percent) for a green light
  READY_COVERAGE: 80, // share of the catalog (percent) that must have been answered once
  AMBER_MARGIN: 15, // amber light: within this many points below the target

  TREND_STEP: 25, // the trend line gets a point after every this many answers ...
  TREND_MIN_ANSWERS: 50, // ... and starts once a point rests on at least this many answers
  TREND_POINTS: 12, // at most this many points
  TREND_MIN_SPAN: 30, // the trend scale covers at least this many points, so a small move stays small
  ALL_TIME_NOTE_MIN_DIFF: 3, // a domain row names its all-time rate only when it differs this much from the recent one

  HISTORY_LIMIT: 1000, // stored answers
  ROUNDS_LIMIT: 200, // stored rounds
  ROUNDS_SHOWN: 10, // rounds listed in the statistics
  ROUNDS_FIRST_SHOWN: 5, // ... of which this many are visible before "Show all"

  BACKUP_REMINDER_DAYS: 30, // the start page reminds of a backup when the last one is older
  BACKUP_REMINDER_MIN_ANSWERS: 20, // ... but only once this many answers exist
  DIAGNOSTIC_STALE_DAYS: 30, // a saved diagnostic result older than this is called out of date
} as const;

// Share of a round filled with new questions, by the choice in Settings. "balanced" is the default.
export const NEW_QUESTION_SHARES = {
  few: 0.25,
  balanced: CONFIG.NEW_QUESTION_SHARE,
  many: 0.75,
} as const;
export type NewQuestionShare = keyof typeof NEW_QUESTION_SHARES;
export const NEW_QUESTION_SHARE_CHOICES = Object.keys(NEW_QUESTION_SHARES) as NewQuestionShare[];

export const FONT_SIZES = ["normal", "large"] as const;
export type FontSize = (typeof FONT_SIZES)[number];

// "device" follows prefers-reduced-motion, "on" reduces motion whatever the device says
export const MOTION_SETTINGS = ["device", "on"] as const;
export type MotionSetting = (typeof MOTION_SETTINGS)[number];

export const DOMAINS = ["D1", "D2", "D3", "D4", "D5"] as const;
export type Domain = (typeof DOMAINS)[number];

// Names as in the Exam Guide v1.0, section 4
export const DOMAIN_NAMES: Record<Domain, string> = {
  D1: "Agentic Architecture & Orchestration",
  D2: "Tool Design & MCP Integration",
  D3: "Claude Code Configuration & Workflows",
  D4: "Prompt Engineering & Structured Output",
  D5: "Context Management & Reliability",
};

// Task statements have few questions each, so they need fewer answers than a domain before they show a rate
export const TASK_MIN_ANSWERS = 3;

// again: wrong answer (automatic). After a right answer: guessed (luck, counts as wrong),
// unsure (right, box stays), sure (right, one box up)
export const RATINGS = ["again", "guessed", "unsure", "sure"] as const;
export type Rating = (typeof RATINGS)[number];

// Older saved rounds used hard, good and easy
export const LEGACY_RATINGS: Record<string, Rating> = {
  hard: "unsure",
  good: "sure",
  easy: "sure",
};

export const EXAM_MODES = ["timed", "untimed", "review"] as const;
export type ExamMode = (typeof EXAM_MODES)[number];

/* Exam simulation */
export const EXAM = {
  QUESTIONS: 60,
  MINUTES: 120,
  // Exam Guide v1.0 (July 2026), section 4 "Exam Content Outline"
  DOMAIN_WEIGHTS: { D1: 27, D2: 18, D3: 20, D4: 20, D5: 15 } satisfies Record<Domain, number>,
  PASS_PERCENT: 72, // approximation of 720 of 1000 points, the real conversion is unknown
  READY_EXAM_COUNT: 2, // this many latest exams must reach the pass threshold for a green indicator
  PACE_SLOWEST: 3, // slowest questions listed in the pace summary
  WARN_MINUTES: 10, // timer turns to a warning below this
  ANNOUNCE_MINUTES: [10, 1], // a screen reader is told once when the time left falls to these
  PACE_MIN_ANSWERS: 5, // the pace line shows only after this many answers, before that it says nothing
  RESULTS_LIMIT: 100, // stored exam results
} as const;
