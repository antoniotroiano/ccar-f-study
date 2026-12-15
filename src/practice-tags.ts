/* What the small marks of the Practice entries need from storage: whether the diagnostic was done and how far the
   glossary is. Only reads. */
import { GLOSSARY } from "./data/glossary";
import { glossaryProgress } from "./glossary";
import { practiceRoute, type PracticeTagContext } from "./nav";
import { loadDiagnostics, loadProgress } from "./storage";
import type { Catalog } from "./types";

export function readPracticeTagContext(catalogs: Catalog[]): PracticeTagContext {
  const route = practiceRoute(catalogs);
  const catalogId = route.name === "catalog" ? route.catalogId : null;
  const progress = glossaryProgress(GLOSSARY, loadProgress());
  return {
    hasDiagnostic: catalogId !== null && catalogId in loadDiagnostics(),
    glossarySeen: progress.seen,
    glossaryTotal: progress.total,
  };
}
