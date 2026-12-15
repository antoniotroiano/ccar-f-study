/* Settings, "Danger zone": reset the progress of one catalog, delete all data.
   Every action asks first and points to the backup. Safe areas: the page sits inside the padded .screen. */
import { useApp } from "../context";
import { Icon } from "./Icon";
import { useBackupExport } from "../hooks/use-backup-export";
import { useCatalogActions } from "../hooks/use-catalog-actions";
import {
  DELETE_ALL_FAILED_MESSAGE,
  DELETE_ALL_NO_BACKUP_QUESTION,
  DELETE_ALL_QUESTION,
  deleteAllData,
} from "../more-flow";
import { loadBackupInfo, resolveTheme, systemPrefersDark } from "../storage";
import type { Catalog } from "../types";

// The button names what it deletes, so a quick tap on "Delete" cannot be read as something smaller
export const DELETE_ALL_CONFIRM_LABEL = "Delete all data";
const DELETE_OPTIONS = { confirmLabel: DELETE_ALL_CONFIRM_LABEL };

export function DangerSection({ onExported }: { onExported: (fileName: string) => void }) {
  const { state, dispatch, navigate, showToast, confirm } = useApp();
  const { resetCatalog } = useCatalogActions();
  const exportProgress = useBackupExport(onExported);

  async function reset(catalog: Catalog) {
    if (await resetCatalog(catalog)) showToast("Progress reset.");
  }

  async function deleteEverything() {
    if (!(await confirm(DELETE_ALL_QUESTION, DELETE_OPTIONS))) return;
    const hasBackup = loadBackupInfo().lastExportAt !== null;
    if (!hasBackup && !(await confirm(DELETE_ALL_NO_BACKUP_QUESTION, DELETE_OPTIONS))) return;
    const result = deleteAllData(state.catalogs);
    if (!result) {
      showToast(DELETE_ALL_FAILED_MESSAGE);
      return;
    }
    dispatch({ type: "setCatalogs", catalogs: result.catalogs });
    dispatch({ type: "setSettings", settings: result.settings });
    dispatch({
      type: "setTheme",
      theme: resolveTheme(null, systemPrefersDark()),
      source: "device",
    });
    navigate({ name: "home" });
    showToast("All data deleted.");
  }

  return (
    <>
      <h3>Before you start</h3>
      <p className="hint">Export a backup first if you might want your progress back.</p>
      <div className="button-row">
        <button className="button secondary" type="button" onClick={exportProgress}>
          Export backup first
        </button>
      </div>
      <p className="danger-lead">
        <Icon name="warning" />
        <strong>This cannot be undone.</strong>
      </p>
      <ul className="settings-catalogs">
        {state.catalogs
          .filter((catalog) => !catalog.progressId)
          .map((catalog) => (
            <li className="settings-catalog" key={catalog.id}>
              <span>{catalog.title}</span>
              <button
                className="button ghost danger"
                type="button"
                aria-label={`Reset progress for ${catalog.title}`}
                onClick={() => reset(catalog)}
              >
                Reset progress
              </button>
            </li>
          ))}
      </ul>
      <div className="button-row danger-all">
        <button className="button ghost danger" type="button" onClick={deleteEverything}>
          Delete all data
        </button>
      </div>
    </>
  );
}
