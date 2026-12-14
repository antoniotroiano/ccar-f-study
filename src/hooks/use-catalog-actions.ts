/* Actions on catalogs that the start page, the catalog page and Settings share */
import { useApp } from "../context";
import { removeImported, removeQuestion, resetQuestion } from "../more-flow";
import { loadBackupInfo, resetCatalogProgress } from "../storage";
import type { Catalog } from "../types";

export function useCatalogActions() {
  const { state, dispatch } = useApp();

  // Asks first. Returns true when the imported catalog was removed with its progress.
  function removeCatalog(catalog: Catalog): boolean {
    const hasBackup = loadBackupInfo().lastExportAt !== null;
    if (!window.confirm(removeQuestion(catalog, hasBackup))) return false;
    dispatch({ type: "setCatalogs", catalogs: removeImported(catalog, state.catalogs) });
    return true;
  }

  // Asks first. Returns true when the progress of the catalog was reset.
  function resetCatalog(catalog: Catalog): boolean {
    const hasBackup = loadBackupInfo().lastExportAt !== null;
    if (!window.confirm(resetQuestion(catalog, hasBackup))) return false;
    resetCatalogProgress(catalog, state.catalogs);
    return true;
  }

  return { removeCatalog, resetCatalog };
}
