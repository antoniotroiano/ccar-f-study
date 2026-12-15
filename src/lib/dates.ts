const MS_PER_DAY = 86_400_000;

// "YYYY-MM-DD" that is a real calendar day (no 2026-02-31)
export function isValidDateString(value: unknown): value is string {
  const match = typeof value === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function localDateString(time: number): string {
  const date = new Date(time);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// Whole calendar days from today to the exam day (negative when it has passed), or null without a valid date.
// Compares local calendar days, so a clock change does not shift the count.
export function daysToExam(examDate: unknown, now: number): number | null {
  if (!isValidDateString(examDate)) return null;
  const [year, month, day] = examDate.split("-").map(Number) as [number, number, number];
  const today = new Date(now);
  const utcExam = Date.UTC(year, month - 1, day);
  const utcToday = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((utcExam - utcToday) / MS_PER_DAY);
}

// Whole local calendar days from a past time to now (negative when the time lies ahead), or null for an invalid
// time. Compares calendar days, so "yesterday" at 23:59 and 00:01 both count as one day.
export function daysSince(time: number, now: number): number | null {
  const then = new Date(time);
  if (Number.isNaN(then.getTime())) return null;
  const today = new Date(now);
  const utcThen = Date.UTC(then.getFullYear(), then.getMonth(), then.getDate());
  const utcToday = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((utcToday - utcThen) / MS_PER_DAY);
}
