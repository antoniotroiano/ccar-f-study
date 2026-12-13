/* One catalog per exam domain, made from the questions of the core catalog.
   No question is copied: each domain catalog holds the same question objects, so a fix in the core files shows up here too.
   progressId points at the core catalog, so answers, boxes and statistics are shared with it. */
import { DOMAINS, DOMAIN_NAMES, EXAM } from "../config";
import type { Catalog } from "../types";
import { CORE_CATALOG } from "./core";

export const DOMAIN_CATALOGS: Catalog[] = DOMAINS.map((domain, position) => ({
  id: `${CORE_CATALOG.id}-${domain.toLowerCase()}`,
  progressId: CORE_CATALOG.id,
  title: `Domain ${position + 1}: ${DOMAIN_NAMES[domain]}`,
  description: `Only the ${domain} questions of the core catalog. Exam Guide weight: ${EXAM.DOMAIN_WEIGHTS[domain]} %.`,
  createdAt: CORE_CATALOG.createdAt,
  sourcesCheckedAt: CORE_CATALOG.sourcesCheckedAt,
  basedOn: CORE_CATALOG.basedOn,
  scenarios: CORE_CATALOG.scenarios,
  noExam: true,
  questions: CORE_CATALOG.questions.filter((question) => question.domain === domain),
}));
