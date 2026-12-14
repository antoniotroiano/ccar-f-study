/* Starting, resuming, discarding and submitting an exam, from the catalog page, the start page and the exam itself. */
import { useCallback } from "react";
import { useApp } from "../context";
import {
  discardExam,
  pausedExamOf,
  resumeExam,
  startNewExam,
  submitExam,
  isTimeUp,
} from "../exam-flow";
import type { Catalog, Exam } from "../types";

const REPLACE_EXAM_QUESTION = "Starting a new exam discards the exam in progress. Continue?";
const DISCARD_EXAM_QUESTION =
  "Discard the exam in progress? Its answers are not counted and the time is gone.";

export function useExamActions() {
  const { state, dispatch, navigate, confirm } = useApp();
  const examMode = state.settings.examMode;

  // Shows the result, or the start page with a message when the result could not be stored
  const submit = useCallback(
    (exam: Exam, timedOut: boolean) => {
      const result = submitExam(exam, timedOut, Date.now());
      if ("message" in result) navigate({ name: "home" }, result.message);
      else dispatch({ type: "finishExam", finished: { exam, score: result.score } });
    },
    [dispatch, navigate],
  );

  const start = useCallback(
    async (catalog: Catalog, byScenario: boolean) => {
      if (
        pausedExamOf(catalog) &&
        !(await confirm(REPLACE_EXAM_QUESTION, { confirmLabel: "Replace" }))
      ) {
        return;
      }
      const exam = startNewExam(catalog, byScenario, examMode, Date.now());
      dispatch({ type: "startExam", exam });
    },
    [dispatch, examMode, confirm],
  );

  const resume = useCallback(
    (catalog: Catalog) => {
      const result = resumeExam(catalog, Date.now());
      if ("message" in result) {
        navigate({ name: "home" }, result.message);
        return;
      }
      if (isTimeUp(result.exam, Date.now())) submit(result.exam, true);
      else dispatch({ type: "startExam", exam: result.exam });
    },
    [dispatch, navigate, submit],
  );

  // Returns true when the exam was discarded
  const discard = useCallback(
    async (catalog: Catalog): Promise<boolean> => {
      if (!(await confirm(DISCARD_EXAM_QUESTION, { confirmLabel: "Discard" }))) return false;
      discardExam(catalog);
      return true;
    },
    [confirm],
  );

  return { start, resume, discard, submit };
}
