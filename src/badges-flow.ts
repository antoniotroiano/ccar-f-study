/* Reads the stored data a badge is computed from. Nothing is written. */
import { computeBadges, type Badge } from "./badges";
import { browseCatalogOf } from "./browse";
import { GLOSSARY } from "./data/glossary";
import { glossaryProgress } from "./glossary";
import type { TaskStatements } from "./focus";
import { allCatalogIds, computeStats } from "./stats";
import { loadDiagnostics, loadExamResults, loadProgress } from "./storage";
import type { Catalog } from "./types";

export function loadBadges(catalogs: Catalog[], taskStatements: TaskStatements): Badge[] {
  const catalog = browseCatalogOf(catalogs);
  if (!catalog) return [];
  const progress = loadProgress();
  const ownIds = allCatalogIds(catalog, catalogs);
  return computeBadges({
    catalog,
    progress,
    statements: computeStats(catalog, { allCatalogs: catalogs, taskStatements }).statements,
    exams: loadExamResults().filter((entry) => ownIds.includes(entry.catalogId)),
    hasDiagnostic: catalog.id in loadDiagnostics(),
    glossary: glossaryProgress(GLOSSARY, progress),
  });
}
