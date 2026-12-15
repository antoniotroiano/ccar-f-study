/* Exporting a backup file, shared by "Your data" and the danger zone in Settings */
import { useApp } from "../context";
import { downloadText } from "../lib/download";
import { DOWNLOAD_STARTED_MESSAGE, exportBackup } from "../more-flow";
import { APP_VERSION } from "../version";

export function useBackupExport(onExported: (fileName: string) => void) {
  const { showToast } = useApp();

  return function exportProgress() {
    const { fileName, text } = exportBackup(Date.now(), APP_VERSION);
    downloadText(fileName, text);
    onExported(fileName);
    showToast(DOWNLOAD_STARTED_MESSAGE);
  };
}
