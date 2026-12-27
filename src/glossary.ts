/* The glossary: terms to look up and to practise. Pure functions. The learning state of a term is a normal progress
   entry (box, counters) under the pseudo catalog "glossary", so backup, merge and "Delete all data" cover it. A round
   is replaced, never changed, and is not stored. */
import { CONFIG, DOMAINS } from "./config";
import type { Domain } from "./config";
import { nextBox } from "./learning";
import { shuffle } from "./quiz";
import { SEARCH_MIN_LENGTH } from "./search";
import { GLOSSARY_CATALOG_ID, countAnswer, progressEntry, progressKey } from "./storage";
import type { GlossaryTerm, ProgressMap } from "./types";

export type GlossaryFilter = "all" | Domain;
export type GlossaryDirection = "term-to-definition" | "definition-to-term";

export const GLOSSARY_ROUND_SIZES = [5, 10] as const;
// A term that was not known comes back this many times in the same round
export const MAX_TERM_REPEATS = 2;
export const MASK_TEXT = "▢▢▢";

export function termsForFilter(
  terms: readonly GlossaryTerm[],
  filter: GlossaryFilter,
): GlossaryTerm[] {
  return filter === "all" ? terms.slice() : terms.filter((term) => term.domain === filter);
}

// Number of terms per filter, for the chips of the list
export function glossaryCounts(terms: readonly GlossaryTerm[]): Record<GlossaryFilter, number> {
  const counts = { all: terms.length, D1: 0, D2: 0, D3: 0, D4: 0, D5: 0 };
  for (const term of terms) counts[term.domain] += 1;
  return counts;
}

function termText(term: GlossaryTerm): string {
  return [term.term, term.definition, term.remember, term.example ?? ""].join("\n").toLowerCase();
}

// All words of the query must occur in the term, its definition, its remember line or its example. A query that is
// too short matches everything, so the list does not empty while the first letter is typed.
export function searchTerms(terms: readonly GlossaryTerm[], query: string): GlossaryTerm[] {
  if (query.trim().length < SEARCH_MIN_LENGTH) return terms.slice();
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return terms.filter((term) => {
    const text = termText(term);
    return words.every((word) => text.includes(word));
  });
}

export interface TermGroup {
  domain: Domain;
  terms: GlossaryTerm[];
}

// Terms per domain in the order of the Exam Guide, each group sorted by the term. Empty domains are left out.
export function groupTerms(terms: readonly GlossaryTerm[]): TermGroup[] {
  return DOMAINS.map((domain) => ({
    domain,
    terms: terms
      .filter((term) => term.domain === domain)
      .sort((a, b) => a.term.localeCompare(b.term, undefined, { sensitivity: "base" })),
  })).filter((group) => group.terms.length > 0);
}

export function termBox(progress: ProgressMap, termId: string): number {
  return progressEntry(progress, GLOSSARY_CATALOG_ID, termId).box;
}

export interface GlossaryProgress {
  total: number;
  seen: number; // terms with box 1 or higher
  safe: number; // terms in the safe box or higher
}

export function glossaryProgress(
  terms: readonly GlossaryTerm[],
  progress: ProgressMap,
): GlossaryProgress {
  let seen = 0;
  let safe = 0;
  for (const term of terms) {
    const box = termBox(progress, term.id);
    if (box >= 1) seen += 1;
    if (box >= CONFIG.SAFE_BOX) safe += 1;
  }
  return { total: terms.length, seen, safe };
}

export interface GlossaryDomainProgress extends GlossaryProgress {
  domain: Domain;
}

// The same counts per domain, for the Stats page. Domains without terms are left out.
export function glossaryDomainProgress(
  terms: readonly GlossaryTerm[],
  progress: ProgressMap,
): GlossaryDomainProgress[] {
  return DOMAINS.map((domain) => ({
    domain,
    ...glossaryProgress(termsForFilter(terms, domain), progress),
  })).filter((row) => row.total > 0);
}

// New terms and terms in box 1 come first, then the others from the lowest box up. Random inside a group.
export function selectTerms(
  terms: readonly GlossaryTerm[],
  progress: ProgressMap,
  size: number,
  filter: GlossaryFilter,
  random: () => number = Math.random,
): GlossaryTerm[] {
  const groupOf = (term: GlossaryTerm): number => Math.max(termBox(progress, term.id), 1);
  return shuffle(termsForFilter(terms, filter), random)
    .sort((a, b) => groupOf(a) - groupOf(b))
    .slice(0, Math.max(size, 0));
}

// Writes one answer into the given map (the caller saves). "Knew it" moves the term up one box like "Sure" does for
// a question, "Didn't know" sends it to box 1 and counts as wrong. Nothing goes into the answer history.
export function gradeTerm(
  progress: ProgressMap,
  termId: string,
  knew: boolean,
  now: number = Date.now(),
): void {
  const entry = progressEntry(progress, GLOSSARY_CATALOG_ID, termId);
  entry.box = nextBox(entry.box, knew ? "sure" : "again");
  entry.last = now;
  countAnswer(entry, knew);
  progress[progressKey(GLOSSARY_CATALOG_ID, termId)] = entry;
}

const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/g;
// A slash separates alternatives only with spaces around it, so "/clear" or ".claude/rules/" stay one name
const ALTERNATIVE_SEPARATOR = /\s+\/\s+|\s*(?:\bvs\.?|↔)\s*/;
const MIN_MASKED_LENGTH = 3;

// The names under which a term appears in a text: the term itself, the parts before and inside a bracket, and the
// alternatives around " / " or "vs"
function maskNames(term: string): string[] {
  const names = new Set<string>([term]);
  const bracket = term.match(/^(.*?)\s*\((.*)\)\s*$/);
  if (bracket) {
    names.add(bracket[1] ?? "");
    names.add(bracket[2] ?? "");
  }
  for (const name of [...names]) {
    for (const part of name.split(ALTERNATIVE_SEPARATOR)) names.add(part);
  }
  return [...names].map((name) => name.trim()).filter((name) => name.length >= MIN_MASKED_LENGTH);
}

// Hides the term in a text, for the direction "definition to term". The longest name goes first, so that a short
// name inside a long one does not leave a half word. A name matches only as a whole word, with an optional plural s.
export function maskTerm(text: string, term: string): string {
  let masked = text;
  for (const name of maskNames(term).sort((a, b) => b.length - a.length)) {
    const escaped = name.replace(REGEX_SPECIAL, "\\$&");
    masked = masked.replace(new RegExp(`(?<![\\w])${escaped}(?:s)?(?![\\w])`, "gi"), MASK_TEXT);
  }
  return masked;
}

/* A round */
export interface GlossaryRound {
  direction: GlossaryDirection;
  queue: string[]; // term ids still to learn, the current term first
  total: number; // terms at the start; a repeat does not add to it
  firstKnew: Record<string, boolean>; // result of the first answer per term; only this one is saved
  repeats: Record<string, number>; // how often a term came back
}

export function startGlossaryRound(
  terms: readonly GlossaryTerm[],
  progress: ProgressMap,
  size: number,
  filter: GlossaryFilter,
  direction: GlossaryDirection,
  random: () => number = Math.random,
): GlossaryRound {
  const queue = selectTerms(terms, progress, size, filter, random).map((term) => term.id);
  return { direction, queue, total: queue.length, firstKnew: {}, repeats: {} };
}

export function isFirstAnswer(round: GlossaryRound, termId: string): boolean {
  return !(termId in round.firstKnew);
}

// Only the current term (the first in the queue) can be answered. The caller saves the first answer of a term with
// gradeTerm. A term that was not known goes to the end of the queue until it has come back MAX_TERM_REPEATS times.
export function answerTerm(round: GlossaryRound, termId: string, knew: boolean): GlossaryRound {
  if (round.queue[0] !== termId) return round;
  const rest = round.queue.slice(1);
  const firstKnew = isFirstAnswer(round, termId)
    ? { ...round.firstKnew, [termId]: knew }
    : round.firstKnew;
  const repeatCount = round.repeats[termId] ?? 0;
  if (knew || repeatCount >= MAX_TERM_REPEATS) return { ...round, queue: rest, firstKnew };
  return {
    ...round,
    queue: [...rest, termId],
    firstKnew,
    repeats: { ...round.repeats, [termId]: repeatCount + 1 },
  };
}

export function isRoundDone(round: GlossaryRound): boolean {
  return round.queue.length === 0;
}

export interface GlossaryRoundResult {
  total: number;
  knewFirst: number;
  missed: string[]; // ids of the terms that were not known the first time
}

export function roundResult(round: GlossaryRound): GlossaryRoundResult {
  const answered = Object.entries(round.firstKnew);
  return {
    total: round.total,
    knewFirst: answered.filter(([, knew]) => knew).length,
    missed: answered.filter(([, knew]) => !knew).map(([id]) => id),
  };
}

// Whether the term in front is a repeat, for the mark on the card
export function isRepeat(round: GlossaryRound, termId: string): boolean {
  return (round.repeats[termId] ?? 0) > 0;
}

export function glossaryCountLabel(count: number): string {
  if (count === 0) return "No terms yet";
  return count === 1 ? "1 term" : `${count} terms`;
}
