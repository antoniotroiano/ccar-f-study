/* Tells a screen reader once when the time of a timed exam falls to a set point (10 and 1 minute).
   The timer itself is not a live region, because it changes every second. */
import { useEffect, useRef } from "react";
import { examRemainingMs, reachedAnnouncements } from "../exam";
import type { Exam } from "../types";

export function announcementText(minutes: number): string {
  return `${minutes} ${minutes === 1 ? "minute" : "minutes"} left.`;
}

export function useTimeAnnouncements(exam: Exam, now: number, announce: (text: string) => void) {
  const told = useRef(new Set<number>());
  useEffect(() => {
    const reached = reachedAnnouncements(examRemainingMs(exam, now)).filter(
      (minutes) => !told.current.has(minutes),
    );
    if (reached.length === 0) return;
    reached.forEach((minutes) => told.current.add(minutes));
    // resuming inside the last minute reached both points: only the closest one is worth saying
    announce(announcementText(Math.min(...reached)));
  }, [exam, now, announce]);
}
