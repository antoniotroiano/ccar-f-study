/* Deep dive and "Build it" for single task statements, keyed by task statement id ("1.1").
   Most task statements have none: the short note in learn.ts is the normal case. */
import type { TopicExtras } from "../types";
import { LEARN_EXTRA_D1 } from "./learn-extra/d1";
import { LEARN_EXTRA_D2 } from "./learn-extra/d2";
import { LEARN_EXTRA_D3 } from "./learn-extra/d3";
import { LEARN_EXTRA_D4 } from "./learn-extra/d4";
import { LEARN_EXTRA_D5 } from "./learn-extra/d5";

export const LEARN_EXTRA: Record<string, TopicExtras> = {
  ...LEARN_EXTRA_D1,
  ...LEARN_EXTRA_D2,
  ...LEARN_EXTRA_D3,
  ...LEARN_EXTRA_D4,
  ...LEARN_EXTRA_D5,
};

export function extrasOf(taskId: string): TopicExtras | undefined {
  return Object.hasOwn(LEARN_EXTRA, taskId) ? LEARN_EXTRA[taskId] : undefined;
}
