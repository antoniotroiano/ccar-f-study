/* "Exam simulation" block of the catalog page: mode, start, and resume or discard of a running exam */
import { useReducer, useState } from "react";
import { EXAM, EXAM_MODES, DOMAINS, type ExamMode } from "../config";
import { useApp } from "../context";
import {
  EXAM_SCENARIO_COUNT,
  examAvailability,
  examQuotas,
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
  timed: `${EXAM.MINUTES} minutes`,
  untimed: "No time limit",
  review: "Review each answer",
};

export const MODE_TEXTS: Record<ExamMode, string> = {
  timed: `Like the real exam: ${EXAM.MINUTES} minutes, no feedback until you submit. When time runs out, the exam is submitted automatically. You can pause the exam and the timer stops (the real exam cannot be paused).`,
  untimed:
    "No clock and no feedback until you submit. Good when you want to test your knowledge without time pressure. The result does not count for the ready indicator.",
  review:
    "No clock. After each answer you check it and see the explanation before you move on. The answer is then final. The result does not count for the ready indicator.",
};

export function ExamSetup({ catalog }: { catalog: Catalog }) {
  const { state, updateSettings } = useApp();
  const { start, resume, discard } = useExamActions();
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const [now] = useState(() => Date.now()); // the page is drawn again on every visit

  const mode = state.settings.examMode;
  const quotas = examQuotas();
  const distribution = DOMAINS.filter((domain) => quotas[domain] > 0)
    .map((domain) => `${domain} ${quotas[domain]}`)
    .join(" · ");
  const availability = examAvailability(catalog);
  const isScenarioExam = scenarioExamAvailability(catalog).isAvailable;
  const running = pausedExamOf(catalog);
  const remaining = running ? examRemainingMs(running, now) : null;

  let actions;
  if (running && remaining !== null) {
    actions = (
      <>
        <p className="round-summary">
          An exam is {running.pausedAt === null ? "in progress" : "paused"} ·{" "}
          {Number.isFinite(remaining)
            ? `${formatDuration(remaining / 1000)} left.`
            : "no time limit."}
        </p>
        <div className="button-row">
          <button className="button" type="button" onClick={() => resume(catalog)}>
            Resume exam
          </button>
          <button className="button secondary" type="button" onClick={() => start(catalog, false)}>
            Start a new exam
          </button>
          {isScenarioExam ? (
            <button className="button secondary" type="button" onClick={() => start(catalog, true)}>
              Start a new scenario exam
            </button>
          ) : null}
          <button
            className="button ghost"
            type="button"
            onClick={async () => {
              if (await discard(catalog)) refresh();
            }}
          >
            Discard exam
          </button>
        </div>
      </>
    );
  } else if (availability.isAvailable) {
    actions = (
      <div className="button-row">
        <button className="button" type="button" onClick={() => start(catalog, false)}>
          Start exam
        </button>
        {isScenarioExam ? (
          <button className="button secondary" type="button" onClick={() => start(catalog, true)}>
            Start scenario exam
          </button>
        ) : null}
      </div>
    );
  } else {
    actions = (
      <>
        <p className="round-summary short">
          Not available yet: this catalog needs at least {EXAM.QUESTIONS} questions with enough in
          every domain ({availability.shortages.join("; ")}).
        </p>
        <div className="button-row">
          <button className="button" type="button" disabled>
            Start exam
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <h2>Exam simulation</h2>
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
      <p className="hint">
        {EXAM.QUESTIONS} questions · {MODE_TEXTS[mode]}
      </p>
      <p className="hint">
        Answer each question before moving on. You can go back, change answers and mark questions to
        review them at the end.
      </p>
      <p className="hint">Questions per domain: {distribution}.</p>
      {isScenarioExam ? (
        <p className="hint">
          <strong>Scenario exam:</strong> like the real exam, it picks {EXAM_SCENARIO_COUNT} of the{" "}
          {examScenarioIds(catalog).length} scenarios at random and draws all {EXAM.QUESTIONS}{" "}
          questions from them. The domain split follows the weights as far as these scenarios allow.
        </p>
      ) : null}
      {actions}
    </>
  );
}
