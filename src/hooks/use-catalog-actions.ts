/* Actions on catalogs that the start page and Settings share */
import { useApp } from "../context";
import { removeImported, removeQuestion } from "../more-flow";
import { loadBackupInfo } from "../storage";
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

  return { removeCatalog };
}
