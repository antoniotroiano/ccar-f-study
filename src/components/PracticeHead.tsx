/* Parts of the head of the Practice page: title, switch between round and exam, the suggested round
   and the notes about a paused round or a running exam */
import { stepHint, stepLabel } from "../home-focus";
import type { NextStep } from "../home-focus";
import { describePausedRound } from "../lib/format";
import { countCompleted, percent } from "../quiz";
import type { Exam, Round } from "../types";
import { Bar, Choice } from "./parts";
import { RunningExam } from "./RunningExam";

export type PracticeView = "round" | "exam";

// The last word of the title is set bold, like "CCAR-F Study" on Home
export function PracticeTitle({ title }: { title: string }) {
  const split = title.lastIndexOf(" ");
  return (
    <h1 className="page-title">
      {split < 0 ? (
        title
      ) : (
        <>
          {title.slice(0, split)} <strong>{title.slice(split + 1)}</strong>
        </>
      )}
    </h1>
  );
}

export function PracticeViewSwitch({
  view,
  onChange,
}: {
  view: PracticeView;
  onChange: (view: PracticeView) => void;
}) {
  return (
    <div className="practice-switch">
      <div className="choice-group" role="group" aria-label="Practice type">
        <Choice label="Round" isSelected={view === "round"} onSelect={() => onChange("round")} />
        <Choice label="Mock exam" isSelected={view === "exam"} onSelect={() => onChange("exam")} />
      </div>
    </div>
  );
}

// The step the learner should take next, as one quiet action above the round setup
export function SuggestedStep({ step, onRun }: { step: NextStep; onRun: () => void }) {
  return (
    <div className="practice-suggestion">
      <p className="hint">{stepHint(step)}</p>
      <div className="button-row practice-start">
        <button className="button" type="button" onClick={onRun}>
          {stepLabel(step)}
        </button>
      </div>
    </div>
  );
}

export function PausedRound({
  round,
  onResume,
  onDiscard,
}: {
  round: Round;
  onResume: () => void;
  onDiscard: () => void;
}) {
  const done = countCompleted(round);
  const scenarioIds = (round.catalog.scenarios ?? []).map((scenario) => scenario.id);
  const subject = describePausedRound(round.domainFilter, round.mode, scenarioIds);
  return (
    <div className="practice-suggestion">
      <div className="paused-run">
        <div className="paused-label">
          <span>Paused round{subject ? ` · ${subject}` : ""}</span>
          <span>
            {done} of {round.questions.length} done
          </span>
        </div>
        <Bar percent={percent(done, round.questions.length)} />
      </div>
      <div className="button-row practice-start">
        <button className="button" type="button" onClick={onResume}>
          Resume round
        </button>
        <button className="button ghost" type="button" onClick={onDiscard}>
          Discard
        </button>
      </div>
    </div>
  );
}

// Shown on the round view while an exam runs, so it is not lost behind the switch
export function RunningExamNote({
  exam,
  now,
  onResume,
  onDiscard,
}: {
  exam: Exam;
  now: number;
  onResume: () => void;
  onDiscard: () => void;
}) {
  return (
    <div className="practice-suggestion">
      <RunningExam exam={exam} now={now} />
      <div className="button-row practice-start">
        <button className="button secondary" type="button" onClick={onResume}>
          Resume exam
        </button>
        <button className="button ghost" type="button" onClick={onDiscard}>
          Discard exam
        </button>
      </div>
    </div>
  );
}
