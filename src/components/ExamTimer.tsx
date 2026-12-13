import { EXAM } from "../config";
import { examRemainingMs } from "../exam";
import { formatDuration } from "../lib/format";
import type { Exam } from "../types";

const MS_PER_MINUTE = 60_000;

export function ExamTimer({ exam, now }: { exam: Exam; now: number }) {
  const remaining = examRemainingMs(exam, now);
  if (!Number.isFinite(remaining)) return <span className="timer">No time limit</span>;
  const isWarning = remaining <= EXAM.WARN_MINUTES * MS_PER_MINUTE;
  return (
    <span className={`timer${isWarning ? " warning" : ""}`} role="timer">
      {formatDuration(remaining / 1000)}
    </span>
  );
}
