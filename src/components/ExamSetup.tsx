/* "Mock exam" block of the catalog page: one main action (start, or resume a running exam) and the
   options behind a fold-out: mode, scenario exam, a new exam, discard */
import { useReducer, useState } from "react";
import { EXAM, EXAM_MODES, type ExamMode } from "../config";
import { useApp } from "../context";
import {
  EXAM_SCENARIO_COUNT,
  examAvailability,
  examRemainingMs,
  examScenarioIds,
  scenarioExamAvailability,
} from "../exam";
import { pausedExamOf } from "../exam-flow";
import { useExamActions } from "../hooks/use-exam-actions";
import { formatDuration } from "../lib/format";
import type { Catalog } from "../types";
import { Choice } from "./parts";

export const MODE_LABELS: Record<ExamMode, string> = {
  timed: `Timed · ${EXAM.MINUTES} min`,
  untimed: "No time limit",
  review: "Review each answer",
};

// The mode in the line above the start button
const MODE_SUMMARIES: Record<ExamMode, string> = {
  timed: `${EXAM.MINUTES} minutes`,
  untimed: "no time limit",
  review: "review each answer",
};

export const MODE_TEXTS: Record<ExamMode, string> = {
  timed: `Like the real exam: ${EXAM.MINUTES} minutes and no feedback until you submit. Pausing stops the timer.`,
  untimed: "No clock and no feedback until you submit. Does not count for the ready indicator.",
  review:
    "No clock. You check each answer and see the explanation before you move on. Does not count for the ready indicator.",
};

export function ExamSetup({ catalog }: { catalog: Catalog }) {
  const { state, updateSettings } = useApp();
  const { start, resume, discard } = useExamActions();
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const [now] = useState(() => Date.now()); // the page is drawn again on every visit
  const [showsOptions, setShowsOptions] = useState(false);

  const mode = state.settings.examMode;
  const availability = examAvailability(catalog);
  const isScenarioExam = scenarioExamAvailability(catalog).isAvailable;
  const running = pausedExamOf(catalog);
  const remaining = running ? examRemainingMs(running, now) : null;
  const isRunning = running !== null && remaining !== null;

  let summary;
  let mainAction;
  if (isRunning) {
    summary = (
      <p className="round-summary">
        An exam is {running.pausedAt === null ? "in progress" : "paused"} ·{" "}
        {Number.isFinite(remaining)
          ? `${formatDuration(remaining / 1000)} left.`
          : "no time limit."}
      </p>
    );
    mainAction = (
      <button className="button" type="button" onClick={() => resume(catalog)}>
        Resume exam
      </button>
    );
  } else if (availability.isAvailable) {
    summary = (
      <p className="round-summary">
        {EXAM.QUESTIONS} questions · {MODE_SUMMARIES[mode]}
      </p>
    );
    mainAction = (
      <button className="button" type="button" onClick={() => start(catalog, false)}>
        Start exam
      </button>
    );
  } else {
    summary = (
      <p className="round-summary short">
        Not available yet: this catalog needs at least {EXAM.QUESTIONS} questions with enough in
        every domain ({availability.shortages.join("; ")}).
      </p>
    );
    mainAction = (
      <button className="button" type="button" disabled>
        Start exam
      </button>
    );
  }
  const hasOptions = isRunning || availability.isAvailable;

  return (
    <>
      <h2 className="sr-only">Exam setup</h2>
      {summary}
      <div className="button-row practice-start">{mainAction}</div>
      {hasOptions ? (
        <>
          <button
            className="text-toggle exam-options-toggle"
            type="button"
            aria-expanded={showsOptions}
            onClick={() => setShowsOptions(!showsOptions)}
          >
            Options
          </button>
          {showsOptions ? (
            <div className="exam-options">
              <div className="choice-group" role="group" aria-label="Exam mode">
                {EXAM_MODES.map((item) => (
                  <Choice
                    key={item}
                    label={MODE_LABELS[item]}
                    isSelected={mode === item}
                    onSelect={() => updateSettings({ examMode: item })}
                  />
                ))}
              </div>
              <p className="hint">{MODE_TEXTS[mode]}</p>
              {isScenarioExam ? (
                <p className="hint">
                  Scenario exam: {EXAM_SCENARIO_COUNT} of the {examScenarioIds(catalog).length}{" "}
                  scenarios at random, all {EXAM.QUESTIONS} questions from them.
                </p>
              ) : null}
              <div className="button-row">
                {isRunning ? (
                  <button
                    className="button secondary"
                    type="button"
                    onClick={() => start(catalog, false)}
                  >
                    Start a new exam
                  </button>
                ) : null}
                {isScenarioExam ? (
                  <button
                    className="button secondary"
                    type="button"
                    onClick={() => start(catalog, true)}
                  >
                    {isRunning ? "Start a new scenario exam" : "Start scenario exam"}
                  </button>
                ) : null}
                {isRunning ? (
                  <button
                    className="button ghost"
                    type="button"
                    onClick={async () => {
                      if (await discard(catalog)) refresh();
                    }}
                  >
                    Discard exam
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </>
  );
}
