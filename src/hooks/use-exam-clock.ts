/* The current time for a running exam, drawn again every second. At zero it calls onTimeUp once. */
import { useEffect, useRef, useState } from "react";
import { examRemainingMs, isTimedExam } from "../exam";
import type { Exam } from "../types";

const TICK_MILLISECONDS = 1000;

export function useExamClock(exam: Exam, onTimeUp: () => void): number {
  const [now, setNow] = useState(() => Date.now());
  const onTimeUpRef = useRef(onTimeUp);
  useEffect(() => {
    onTimeUpRef.current = onTimeUp;
  });

  useEffect(() => {
    if (!isTimedExam(exam)) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      if (examRemainingMs(exam, current) <= 0) {
        window.clearInterval(timer);
        onTimeUpRef.current();
        return;
      }
      setNow(current);
    }, TICK_MILLISECONDS);
    return () => window.clearInterval(timer);
  }, [exam]);

  return now;
}
