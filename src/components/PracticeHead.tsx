/* Parts of the head of the Practice page: title, switch between round and exam and the suggested round. A paused
   round or exam is shown by PausedWork, the same block as on Home. */
import { stepHint, stepLabel } from "../home-focus";
import type { NextStep } from "../home-focus";
import { Choice } from "./parts";

export type PracticeView = "round" | "exam";

// The title is the word of the tab, so the tab and the page say the same; the catalog is named under it
export function PracticeTitle({ catalogTitle }: { catalogTitle: string }) {
  return (
    <>
      <h1 className="page-title">
        <strong>Practice</strong>
      </h1>
      <p className="practice-catalog">{catalogTitle}</p>
    </>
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
      <div className="choice-group even" role="group" aria-label="Practice type">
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
