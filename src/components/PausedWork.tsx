/* The paused round and the paused exam of a catalog: one block with the same anatomy on Home and on Practice. Each
   item gets one line (what, how far) and a bar. Exactly one button is filled: the exam when both wait, because its
   clock and its 60 questions weigh more than a short round. Everything else is a quiet link. */
import { examRemainingMs } from "../exam";
import { describePausedRound, formatDuration } from "../lib/format";
import { countCompleted, percent } from "../quiz";
import type { Exam, Round } from "../types";
import { Bar } from "./parts";

interface PausedWorkProps {
  round: Round | null;
  exam: Exam | null;
  now: number;
  onResumeRound: () => void;
  onDiscardRound: () => void;
  onResumeExam: () => void;
  onDiscardExam: () => void;
  onNewRound?: () => void; // Home only: the setup of a new round is on the Practice page
}

function PausedLine({ label, status, done }: { label: string; status: string; done: number }) {
  return (
    <div className="paused-run">
      <div className="paused-label">
        <span>{label}</span>
        <span>{status}</span>
      </div>
      <Bar percent={done} isDecorative />
    </div>
  );
}

function roundLine(round: Round) {
  const done = countCompleted(round);
  const scenarioIds = (round.catalog.scenarios ?? []).map((scenario) => scenario.id);
  const subject = describePausedRound(round.domainFilter, round.mode, scenarioIds);
  return (
    <PausedLine
      label={`Paused round${subject ? ` · ${subject}` : ""}`}
      status={`${done} of ${round.questions.length} done`}
      done={percent(done, round.questions.length)}
    />
  );
}

function examLine(exam: Exam, now: number) {
  const remaining = examRemainingMs(exam, now);
  const answered = exam.answers.filter((answer) => answer !== null).length;
  const time = Number.isFinite(remaining)
    ? `${formatDuration(remaining / 1000)} left`
    : "no time limit";
  return (
    <PausedLine
      label={exam.pausedAt === null ? "Exam in progress" : "Paused exam"}
      status={`${answered} of ${exam.questions.length} answered · ${time}`}
      done={percent(answered, exam.questions.length)}
    />
  );
}

export function PausedWork({
  round,
  exam,
  now,
  onResumeRound,
  onDiscardRound,
  onResumeExam,
  onDiscardExam,
  onNewRound,
}: PausedWorkProps) {
  if (!round && !exam) return null;
  return (
    <div className="paused-work">
      {exam ? examLine(exam, now) : null}
      {round ? roundLine(round) : null}
      <div className="button-row">
        <button className="button" type="button" onClick={exam ? onResumeExam : onResumeRound}>
          {exam ? "Resume exam" : "Resume round"}
        </button>
        {exam && round ? (
          <button className="button link" type="button" onClick={onResumeRound}>
            Resume round
          </button>
        ) : null}
        {onNewRound && round ? (
          <button className="button link" type="button" onClick={onNewRound}>
            New round
          </button>
        ) : null}
      </div>
      <p className="paused-discard">
        {exam ? (
          <button className="link-button" type="button" onClick={onDiscardExam}>
            Discard exam
          </button>
        ) : null}
        {round ? (
          <button className="link-button" type="button" onClick={onDiscardRound}>
            Discard round
          </button>
        ) : null}
      </p>
    </div>
  );
}
