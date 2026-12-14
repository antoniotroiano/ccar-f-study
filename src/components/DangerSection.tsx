/* Settings, "Danger zone": reset the progress of one catalog, delete all data.
   Every action asks first and points to the backup. Safe areas: the page sits inside the padded .screen. */
import { useApp } from "../context";
import { useCatalogActions } from "../hooks/use-catalog-actions";
import {
  DELETE_ALL_FAILED_MESSAGE,
  DELETE_ALL_NO_BACKUP_QUESTION,
  DELETE_ALL_QUESTION,
  deleteAllData,
} from "../more-flow";
import { loadBackupInfo, resolveTheme, systemPrefersDark } from "../storage";
import type { Catalog } from "../types";

export function DangerSection() {
  const { state, dispatch, navigate, showToast } = useApp();
  const { resetCatalog } = useCatalogActions();

  function reset(catalog: Catalog) {
    if (resetCatalog(catalog)) showToast("Progress reset.");
  }

  function deleteEverything() {
    if (!window.confirm(DELETE_ALL_QUESTION)) return;
    const hasBackup = loadBackupInfo().lastExportAt !== null;
    if (!hasBackup && !window.confirm(DELETE_ALL_NO_BACKUP_QUESTION)) return;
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
      <p className="hint">
        These actions cannot be undone. Export a backup first if you might want your progress back.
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
      <div className="button-row">
        <button className="button ghost danger" type="button" onClick={deleteEverything}>
          Delete all data
        </button>
      </div>
    </>
  );
}
