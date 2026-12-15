/* Actions on catalogs that the start page, the catalog page and Settings share */
import { useApp } from "../context";
import { removeImported, removeQuestion, resetConfirmLabel, resetQuestion } from "../more-flow";
import { loadBackupInfo, resetCatalogProgress } from "../storage";
import type { Catalog } from "../types";

export function useCatalogActions() {
  const { state, dispatch, confirm } = useApp();

  // Asks first. Returns true when the imported catalog was removed with its progress.
  async function removeCatalog(catalog: Catalog): Promise<boolean> {
    const hasBackup = loadBackupInfo().lastExportAt !== null;
    if (!(await confirm(removeQuestion(catalog, hasBackup), { confirmLabel: "Remove" })))
      return false;
    dispatch({ type: "setCatalogs", catalogs: removeImported(catalog, state.catalogs) });
    return true;
  }

  // Asks first. Returns true when the progress of the catalog was reset.
  async function resetCatalog(catalog: Catalog): Promise<boolean> {
    const hasBackup = loadBackupInfo().lastExportAt !== null;
    if (
      !(await confirm(resetQuestion(catalog, hasBackup), {
        confirmLabel: resetConfirmLabel(catalog),
      }))
    )
      return false;
    resetCatalogProgress(catalog, state.catalogs);
    return true;
  }

  return { removeCatalog, resetCatalog };
}
