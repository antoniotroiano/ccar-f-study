/* Overview of a round: one cell per question. Only questions up to the first open one can be opened. */
import { Icon } from "../components/Icon";
import { useApp } from "../context";
import { firstOpenIndex } from "../quiz";
import { openQuestion, saveRound } from "../round-flow";

export function OverviewScreen() {
  const { state, dispatch, navigate } = useApp();
  const { round } = state;
  if (!round) return null;

  const reachable = firstOpenIndex(round);
  const right = round.answers.filter((answer) => answer?.isCorrect).length;
  const wrong = round.answers.filter((answer) => answer && !answer.isCorrect).length;

  function open(index: number) {
    if (!round) return;
    openQuestion(round, index);
    dispatch({ type: "goToQuestion", index });
  }

  function pause() {
    if (!round) return;
    const isSaved = saveRound(round);
    navigate(
      { name: "home" },
      isSaved
        ? "Round paused. Your progress is saved."
        : "Could not save: this browser blocks local storage.",
    );
  }

  return (
    <section className="screen">
      <div className="topbar">
        <button
          className="pause-button"
          type="button"
          aria-label="Pause and save progress"
          onClick={pause}
        >
          <Icon name="pause" />
          <span>Pause</span>
        </button>
        <h1 className="hint exam-overview-title">Overview</h1>
      </div>
      <p className="round-summary">
        {right} correct · {wrong} wrong · {round.questions.length - right - wrong} open
      </p>
      <div className="qgrid">
        {round.questions.map((question, index) => {
          const answer = round.answers[index];
          const status = answer ? (answer.isCorrect ? "right" : "wrong") : "open";
          const word = answer ? (answer.isCorrect ? "correct" : "wrong") : "not answered yet";
          return (
            <button
              key={`${question.id}-${question.repeatNumber}`}
              className={`qcell ${status}${index === round.currentIndex ? " current" : ""}`}
              type="button"
              aria-label={`Question ${index + 1}, ${word}${question.isRepeat ? ", repeat" : ""}`}
              disabled={index > reachable}
              onClick={() => open(index)}
            >
              {answer ? (
                <span className="qcell-state">
                  <Icon name={answer.isCorrect ? "check" : "cross"} />
                </span>
              ) : null}
              {index + 1}
              {question.isRepeat ? <span className="qcell-tag">R</span> : null}
            </button>
          );
        })}
      </div>
      <p className="hint">
        Tick = correct. Cross = wrong. Outline = open. R = repeat of a wrong question.
      </p>
      <div className="button-row">
        <button
          className="button"
          type="button"
          onClick={() => dispatch({ type: "setView", view: "question" })}
        >
          Back to question
        </button>
      </div>
    </section>
  );
}
