/* Badges: milestones of learning, computed from the data that is already stored. Nothing is saved, so a badge is a
   state and not a possession: it can go away when the data changes (a reset, a new question in the catalog, a
   shorter exam list). Pure functions. A badge never counts amount or days in a row. */
import { CONFIG, DOMAINS, DOMAIN_NAMES, EXAM } from "./config";
import type { Domain } from "./config";
import { isExamPassed } from "./exam";
import type { GlossaryProgress } from "./glossary";
import type { StatementStats } from "./stats";
import { dataId, progressEntry } from "./storage";
import type { Catalog, ExamResult, ProgressMap, Question } from "./types";

export type BadgeGroup = "domains" | "exams" | "coverage";
export type BadgeArt = "domain" | "diagnostic" | "exam" | "syllabus" | "glossary";
export type BadgeFilter = "all" | "earned" | "locked";

export const BADGE_FILTERS: BadgeFilter[] = ["all", "earned", "locked"];
export const BADGE_GROUPS: { group: BadgeGroup; title: string }[] = [
  { group: "domains", title: "Domains" },
  { group: "exams", title: "Exams" },
  { group: "coverage", title: "Coverage" },
];

// One level of a badge: what has to be true, and how far the learner is
export interface BadgeStep {
  condition: string;
  value: number;
  target: number;
}

export interface Badge {
  id: string;
  group: BadgeGroup;
  art: BadgeArt;
  title: string;
  domain?: Domain;
  level: number; // 0 = locked
  maxLevel: number;
  isEarned: boolean;
  isComplete: boolean;
  // The next step, or the last one when the badge is complete
  condition: string;
  value: number;
  target: number;
}

export interface BadgeInput {
  catalog: Catalog;
  progress: ProgressMap;
  statements: StatementStats[];
  exams: ExamResult[];
  hasDiagnostic: boolean;
  glossary: GlossaryProgress;
}

// A level is reached when its step and every step before it are done
export function badgeLevel(steps: BadgeStep[]): number {
  let level = 0;
  for (const step of steps) {
    if (step.value < step.target) break;
    level += 1;
  }
  return level;
}

function countOf<T>(items: T[], test: (item: T) => boolean): number {
  return items.filter(test).length;
}

export function domainSteps(
  domain: Domain,
  questions: Question[],
  progress: ProgressMap,
  catalogKey: string,
): BadgeStep[] {
  const total = questions.length;
  const entries = questions.map((question) => progressEntry(progress, catalogKey, question.id));
  return [
    {
      condition: `Answer every ${domain} question once`,
      value: countOf(entries, (entry) => entry.right + entry.wrong > 0),
      target: total,
    },
    {
      condition: `Get every ${domain} question into box ${CONFIG.SAFE_BOX} or higher`,
      value: countOf(entries, (entry) => entry.box >= CONFIG.SAFE_BOX),
      target: total,
    },
    {
      condition: `Get every ${domain} question into box ${CONFIG.MAX_BOX}`,
      value: countOf(entries, (entry) => entry.box >= CONFIG.MAX_BOX),
      target: total,
    },
  ];
}

export function syllabusSteps(statements: StatementStats[]): BadgeStep[] {
  const total = statements.length;
  return [
    {
      condition: "Practise every task statement once",
      value: countOf(statements, (item) => item.seen > 0),
      target: total,
    },
    {
      condition: "Answer every question of every task statement",
      value: countOf(statements, (item) => item.questions > 0 && item.seen >= item.questions),
      target: total,
    },
  ];
}

// Untimed and review exams are easier and not comparable, so only timed exams count (as for the ready indicator).
// A result without a mode is timed.
export function timedExams(exams: ExamResult[]): ExamResult[] {
  return exams.filter((entry) => !entry.mode || entry.mode === "timed");
}

export function examSteps(exams: ExamResult[]): BadgeStep[] {
  const timed = timedExams(exams);
  const latest = timed.slice(-EXAM.READY_EXAM_COUNT);
  return [
    { condition: "Hand in a timed mock exam", value: Math.min(timed.length, 1), target: 1 },
    {
      condition: `Pass a timed mock exam (${EXAM.PASS_PERCENT}\u00a0% or more)`,
      value: countOf(timed, (entry) => isExamPassed(entry.correct, entry.total)) > 0 ? 1 : 0,
      target: 1,
    },
    {
      condition: `Pass your last ${EXAM.READY_EXAM_COUNT} timed mock exams`,
      value: countOf(latest, (entry) => isExamPassed(entry.correct, entry.total)),
      target: EXAM.READY_EXAM_COUNT,
    },
  ];
}

export function glossarySteps(glossary: GlossaryProgress): BadgeStep[] {
  return [
    { condition: "See every glossary term once", value: glossary.seen, target: glossary.total },
    {
      condition: `Get every glossary term into box ${CONFIG.SAFE_BOX} or higher`,
      value: glossary.safe,
      target: glossary.total,
    },
  ];
}

interface BadgeSpec {
  id: string;
  group: BadgeGroup;
  art: BadgeArt;
  title: string;
  domain?: Domain;
  steps: BadgeStep[];
}

function makeBadge(spec: BadgeSpec): Badge {
  const { steps, ...rest } = spec;
  const level = badgeLevel(steps);
  const isComplete = level === steps.length;
  const shown = steps[level] ?? steps[steps.length - 1];
  if (!shown) throw new Error(`The badge ${spec.id} has no step`);
  return {
    ...rest,
    level,
    maxLevel: steps.length,
    isEarned: level > 0,
    isComplete,
    condition: shown.condition,
    // a complete badge shows its last step as full
    value: isComplete ? shown.target : Math.min(shown.value, shown.target),
    target: shown.target,
  };
}

export function computeBadges(input: BadgeInput): Badge[] {
  const { catalog, progress, statements, exams, hasDiagnostic, glossary } = input;
  const catalogKey = dataId(catalog);
  const specs: BadgeSpec[] = [];

  for (const domain of DOMAINS) {
    const questions = catalog.questions.filter((question) => question.domain === domain);
    if (questions.length === 0) continue;
    specs.push({
      id: `domain-${domain}`,
      group: "domains",
      art: "domain",
      title: `${domain} ${DOMAIN_NAMES[domain]}`,
      domain,
      steps: domainSteps(domain, questions, progress, catalogKey),
    });
  }
  specs.push({
    id: "first-diagnostic",
    group: "exams",
    art: "diagnostic",
    title: "First Diagnostic",
    steps: [{ condition: "Finish a diagnostic", value: hasDiagnostic ? 1 : 0, target: 1 }],
  });
  specs.push({
    id: "exam-rehearsal",
    group: "exams",
    art: "exam",
    title: "Exam Rehearsal",
    steps: examSteps(exams),
  });
  if (statements.length > 0) {
    specs.push({
      id: "whole-syllabus",
      group: "coverage",
      art: "syllabus",
      title: "Whole Syllabus",
      steps: syllabusSteps(statements),
    });
  }
  if (glossary.total > 0) {
    specs.push({
      id: "glossary",
      group: "coverage",
      art: "glossary",
      title: "Glossary",
      steps: glossarySteps(glossary),
    });
  }
  return specs.map(makeBadge);
}

export function filterBadges(badges: Badge[], filter: BadgeFilter): Badge[] {
  if (filter === "earned") return badges.filter((badge) => badge.isEarned);
  if (filter === "locked") return badges.filter((badge) => !badge.isEarned);
  return badges;
}

export function badgeCounts(badges: Badge[]): Record<BadgeFilter, number> {
  const earned = countOf(badges, (badge) => badge.isEarned);
  return { all: badges.length, earned, locked: badges.length - earned };
}

export function badgeSummary(badges: Badge[]): string {
  return `${badgeCounts(badges).earned} of ${badges.length}`;
}

// "Level 2 of 3", or "Complete" for a badge with one level that is earned
export function levelLabel(badge: Badge): string {
  if (badge.level === 0) return "Locked";
  if (badge.maxLevel === 1) return "Earned";
  return `Level ${badge.level} of ${badge.maxLevel}`;
}
