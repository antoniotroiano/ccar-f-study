/* Parts of the head of the Practice page: title, switch between round and exam and the suggested round. A paused
   round or exam is shown by PausedWork, the same block as on Home. */
import { stepHint, stepLabel } from "../home-focus";
import type { NextStep } from "../home-focus";

export type PracticeView = "round" | "exam";

// The title names the entry of the Practice menu the learner chose (Questions or Mock exam: one page, two views);
// the catalog is named under it
export function PracticeTitle({
  view,
  catalogTitle,
}: {
  view: PracticeView;
  catalogTitle: string;
}) {
  return (
    <>
      <h1 className="page-title">
        <strong>{view === "exam" ? "Mock exam" : "Questions"}</strong>
      </h1>
      <p className="practice-catalog">{catalogTitle}</p>
    </>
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
