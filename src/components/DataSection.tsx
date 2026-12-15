/* Settings, "Your data": backup export and restore. Safe areas: the page sits inside the padded .screen. */
import { useRef, type ChangeEvent, type ReactNode } from "react";
import { CONFIG } from "../config";
import { useApp } from "../context";
import { useBackupExport } from "../hooks/use-backup-export";
import {
  BACKUP_RESTORED_MESSAGE,
  backupFileTooLarge,
  checkBackupText,
  restoreBackup,
  unreadableFileReport,
  type ImportReport,
} from "../more-flow";
import { loadBackupInfo } from "../storage";
import { ReportedQuestionsRow } from "./ReportedQuestionsRow";
import { StorageOverview } from "./StorageOverview";
import { SwitchRow } from "./parts";

function lastBackupText(): string {
  const { lastExportAt } = loadBackupInfo();
  const date = lastExportAt ? new Date(lastExportAt) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString() : "never";
}

type DataSectionProps = {
  onReport: (report: ImportReport | null) => void;
  onExported: () => void;
  // The result of a restore stands right under the buttons that caused it
  reportBox: ReactNode;
};

export function DataSection({ onReport, onExported, reportBox }: DataSectionProps) {
  const { state, dispatch, showToast, updateSettings, confirm } = useApp();
  const backupInput = useRef<HTMLInputElement>(null);
  const exportProgress = useBackupExport(onExported);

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
        Your progress is saved only in this browser on this device. Export it to keep a copy or to
        move it to another device, and restore it from the file there. Check that the file appears
        in your downloads, and keep it somewhere safe, for example in your cloud folder.
      </p>
      <div className="button-row backup-buttons">
        <button className="button" type="button" onClick={exportProgress}>
          Export progress
        </button>
        <button
          className="button secondary"
          type="button"
          onClick={() => backupInput.current?.click()}
        >
          Restore from backup
        </button>
      </div>
      <p className="hint">Last backup: {lastBackupText()}</p>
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
