import type { Catalog } from "../../types";
import { CORE_CATALOG_INFO } from "./catalog";
import { D1_QUESTIONS } from "./d1";
import { D2_QUESTIONS } from "./d2";
import { D3_QUESTIONS } from "./d3";
import { D4_QUESTIONS } from "./d4";
import { D5_QUESTIONS } from "./d5";

export const CORE_CATALOG: Catalog = {
  ...CORE_CATALOG_INFO,
  questions: [...D1_QUESTIONS, ...D2_QUESTIONS, ...D3_QUESTIONS, ...D4_QUESTIONS, ...D5_QUESTIONS],
};
