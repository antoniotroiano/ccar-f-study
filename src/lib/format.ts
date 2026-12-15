/* Text formatting shared by the screens */
import { CONFIG } from "../config";
import { SCENARIO_PREFIX, TASK_PREFIX } from "../focus";
import type { Tally } from "../stats";
import type { RoundMode } from "../types";
import { daysSince } from "./dates";

export const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"] as const;

export function letterOf(index: number): string {
  return OPTION_LETTERS[index] ?? "?";
}

// ["A", "B", "C"] -> "A, B and C"
export function joinLetters(letters: string[]): string {
  if (letters.length < 2) return letters.join("");
  return `${letters.slice(0, -1).join(", ")} and ${letters[letters.length - 1]}`;
}

export function formatRate(tally: Tally, requireMinimum: boolean): string {
  if (tally.total === 0) return "–";
  if (requireMinimum && tally.total < CONFIG.MIN_ANSWERS) return "not enough data";
  return `${tally.rate} %`;
}

// For compact rates: too few answers show a dash
export function formatTableRate(tally: Tally): string {
  if (tally.total < CONFIG.MIN_ANSWERS) return "–";
  return `${tally.rate} %`;
}

// Home names how many domains are under the target; the words match "Below target" on Practice and Stats
export function belowTargetText(count: number): string {
  return `${count} ${count === 1 ? "domain" : "domains"} below target`;
}

// 3725 seconds -> "1:02:05", 125 seconds -> "2:05"
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  const two = (value: number) => String(value).padStart(2, "0");
  return hours > 0 ? `${hours}:${two(minutes)}:${two(rest)}` : `${minutes}:${two(rest)}`;
}

export function formatCheckedDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

const DAYS_PER_WEEK = 7;
const DAYS_PER_MONTH = 30;
const DAYS_PER_YEAR = 365;
const MAX_DAYS_IN_DAYS = 13; // from two weeks on the age is given in weeks

// How long ago something happened: "today", "yesterday", "3 days ago", "2 weeks ago", "4 months ago", "over a year
// ago". A time ahead of the clock counts as today; an invalid time gives an empty text.
export function formatAge(time: number, now: number): string {
  const days = daysSince(time, now);
  if (days === null) return "";
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days <= MAX_DAYS_IN_DAYS) return `${days} days ago`;
  if (days < DAYS_PER_MONTH * 2) return `${Math.floor(days / DAYS_PER_WEEK)} weeks ago`;
  if (days < DAYS_PER_YEAR) return `${Math.floor(days / DAYS_PER_MONTH)} months ago`;
  return "over a year ago";
}

// "14 Dec", for lists of rounds and exams; an invalid time gives an empty text
export function formatShortDate(time: number): string {
  const date = new Date(time);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

// The counter on the start page, split so the number can be shown large; days comes from daysToExam.
// Without days left there is no number, only the sentence.
export interface ExamCountdown {
  figure: string | null;
  label: string;
}

export function examCountdown(days: number): ExamCountdown {
  if (days > 1) return { figure: String(days), label: "days to your exam" };
  if (days === 1) return { figure: "1", label: "day to your exam (tomorrow)" };
  if (days === 0) return { figure: null, label: "Your exam is today" };
  return { figure: null, label: "Your exam date has passed" };
}

// The line under the round setup: how many questions the round will have, and why there are fewer than chosen
export function describeRound(
  availableCount: number,
  roundSize: number,
  isShort: boolean,
  focusCode: string | null = null,
): string {
  if (availableCount === 0) return "No questions in this focus yet. Choose another domain.";
  if (!isShort)
    return `This round has ${roundSize} questions${focusCode ? ` in ${focusCode}` : ""}.`;
  return `Only ${availableCount} question${availableCount === 1 ? "" : "s"} available here, so this round has ${roundSize}.`;
}

const MODE_LABELS: Record<RoundMode, string> = {
  mixed: "",
  mistakes: "Mistakes",
  starred: "Starred",
  weak: "Below target",
  diagnostic: "Diagnostic",
};

// What a paused round is about, e.g. "D3" or "Mistakes in D1"; empty for a mixed round over everything
export function describePausedRound(focus: string, mode: RoundMode, scenarioIds: string[]): string {
  let place = "";
  if (focus.startsWith(SCENARIO_PREFIX)) {
    const index = scenarioIds.indexOf(focus.slice(SCENARIO_PREFIX.length));
    place = index < 0 ? "Scenario" : `S${index + 1}`;
  } else if (focus.startsWith(TASK_PREFIX)) place = `Task ${focus.slice(TASK_PREFIX.length)}`;
  else if (focus !== "all") place = focus;
  const modeLabel = MODE_LABELS[mode];
  if (modeLabel && place)
    return mode === "mistakes" || mode === "starred"
      ? `${modeLabel} in ${place}`
      : `${modeLabel} · ${place}`;
  return modeLabel || place;
}

const CHARACTERS_PER_KILOBYTE = 1024;

// Storage sizes in the Settings overview. Below 1 KB "0.0 KB" would look broken, so say "Under 1 KB".
export function formatStorageSize(characters: number): string {
  if (characters <= 0) return "0 KB";
  if (characters < CHARACTERS_PER_KILOBYTE) return "Under 1 KB";
  return `${(characters / CHARACTERS_PER_KILOBYTE).toFixed(1)} KB`;
}

// "14 Jan 2027" for a saved exam day ("YYYY-MM-DD"). Built from the parts, so the time zone cannot shift the day.
export function formatExamDay(examDate: string): string {
  const [year, month, day] = examDate.split("-").map(Number);
  if (!year || !month || !day) return "";
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
