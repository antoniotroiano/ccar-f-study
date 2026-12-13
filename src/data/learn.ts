/* Study notes ("Learn" screen), one object per domain */
import type { Domain } from "../config";
import type { DomainNotes } from "../types";
import { LEARN_D1 } from "./learn/d1";
import { LEARN_D2 } from "./learn/d2";
import { LEARN_D3 } from "./learn/d3";
import { LEARN_D4 } from "./learn/d4";
import { LEARN_D5 } from "./learn/d5";

export const LEARN: Record<Domain, DomainNotes> = {
  D1: LEARN_D1,
  D2: LEARN_D2,
  D3: LEARN_D3,
  D4: LEARN_D4,
  D5: LEARN_D5,
};
