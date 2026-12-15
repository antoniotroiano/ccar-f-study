/* Settings, "Your data": backup export and restore. Safe areas: the page sits inside the padded .screen. */
import { useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { CONFIG } from "../config";
import { useApp } from "../context";
import { useBackupExport } from "../hooks/use-backup-export";
import {
  BACKUP_RESTORED_MESSAGE,
  backupFileTooLarge,
  backupStatusText,
  checkBackupText,
  restoreBackup,
  unreadableFileReport,
  type ImportReport,
} from "../more-flow";
import { loadBackupInfo } from "../storage";
import { ReportedQuestionsRow } from "./ReportedQuestionsRow";
import { StorageOverview } from "./StorageOverview";
import { SwitchRow } from "./parts";

type DataSectionProps = {
  onReport: (report: ImportReport | null) => void;
  onExported: (fileName: string) => void;
  // Name of the file the last export made, shown until the page is left
  exportedFile: string | null;
  // The result of a restore stands right under the buttons that caused it
  reportBox: ReactNode;
};

export function DataSection({ onReport, onExported, exportedFile, reportBox }: DataSectionProps) {
  const { state, dispatch, showToast, updateSettings, confirm } = useApp();
  const backupInput = useRef<HTMLInputElement>(null);
  const exportProgress = useBackupExport(onExported);
  const [now] = useState(() => Date.now()); // the page is drawn again on every visit

  // Reads the chosen file; the same file can be chosen again afterwards
  async function readBackupFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const tooLarge = backupFileTooLarge(file.name, file.size);
    if (tooLarge) {
      onReport(tooLarge);
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      onReport(unreadableFileReport(file.name));
      return;
    }
    await restoreBackupText(file.name, text);
  }

  async function restoreBackupText(fileName: string, text: string) {
    const check = checkBackupText(fileName, text);
    if ("report" in check) {
      onReport(check.report);
      return;
    }
    if (!(await confirm(check.question, { confirmLabel: "Restore" }))) return;
    const result = restoreBackup(check.backup, state.catalogs);
    dispatch({ type: "setCatalogs", catalogs: result.catalogs });
    onReport(result.report);
    if (result.report.errors.length === 0) showToast(BACKUP_RESTORED_MESSAGE);
  }

  return (
    <>
      <p className="hint">
        Your progress is saved only in this browser on this device. Export a backup to keep a copy
        or to move it to another device.
      </p>
      <p className="backup-status">{backupStatusText(loadBackupInfo().lastExportAt, now)}</p>
      <div className="button-row backup-buttons">
        <button className="button" type="button" onClick={exportProgress}>
          Export backup
        </button>
        <button
          className="button secondary"
          type="button"
          onClick={() => backupInput.current?.click()}
        >
          Restore backup
        </button>
      </div>
      {exportedFile ? (
        <p className="hint" role="status">
          Saved as {exportedFile}. Keep it somewhere safe, for example in your cloud folder.
        </p>
      ) : null}
      {reportBox}
      <SwitchRow
        id="settings-backup-reminder-label"
        label="Remind me to back up"
        isOn={state.settings.backupReminder}
        onToggle={() => updateSettings({ backupReminder: !state.settings.backupReminder })}
      >
        Shows a line on the start page when your last backup is more than{" "}
        {CONFIG.BACKUP_REMINDER_DAYS} days old.
      </SwitchRow>
      <ReportedQuestionsRow />
      <StorageOverview />
      <input
        ref={backupInput}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label="Backup file"
        onChange={(event) => void readBackupFile(event)}
      />
    </>
  );
}
