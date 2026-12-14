/* Label of an exam that was started and not submitted: in progress or paused, and the time left */
import { examRemainingMs } from "../exam";
import { formatDuration } from "../lib/format";
import type { Exam } from "../types";

export function RunningExam({ exam, now }: { exam: Exam; now: number }) {
  const remaining = examRemainingMs(exam, now);
  return (
    <div className="paused-run exam-running">
      <div className="paused-label">
        <span>{exam.pausedAt === null ? "Exam in progress" : "Exam paused"}</span>
        <span>
          {Number.isFinite(remaining)
            ? `${formatDuration(remaining / 1000)} left`
            : "no time limit"}
        </span>
      </div>
    </div>
  );
}
