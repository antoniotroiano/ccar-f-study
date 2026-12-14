/* Previous and next study topic, across domain borders (1.7 -> 2.1). Pure, so the order is testable. */
import { DOMAINS } from "./config";
import type { DomainNotes, StudyTopic } from "./types";

export interface TopicNeighbours {
  previous: StudyTopic | null;
  next: StudyTopic | null;
}

export function neighboursOf(taskId: string, notes: Record<string, DomainNotes>): TopicNeighbours {
  const topics = DOMAINS.flatMap((domain) => notes[domain]?.topics ?? []);
  const index = topics.findIndex((topic) => topic.id === taskId);
  if (index === -1) return { previous: null, next: null };
  return { previous: topics[index - 1] ?? null, next: topics[index + 1] ?? null };
}
