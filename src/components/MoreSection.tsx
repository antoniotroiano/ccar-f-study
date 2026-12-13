/* "Your data" and "More" at the bottom of the start page: backup, import of own catalogs, exam date.
   Safe areas: the page content already sits inside the padded .screen. */
import { useRef, useState, type ChangeEvent } from "react";
import { useApp } from "../context";
import { downloadText } from "../lib/download";
import { localDateString } from "../lib/dates";
import {
  BACKUP_CREATED_MESSAGE,
  backupFileTooLarge,
  catalogFileTooLarge,
  checkBackupText,
  checkCatalogText,
  chooseExamDate,
  exportBackup,
  importCatalog,
  replaceCatalogQuestion,
  restoreBackup,
  unreadableFileReport,
  type ImportReport,
} from "../more-flow";
import { loadBackupInfo } from "../storage";
import { APP_VERSION } from "../version";

interface MoreSectionProps {
  onReport: (report: ImportReport | null) => void;
}

function lastBackupText(): string {
  const { lastExportAt } = loadBackupInfo();
  const date = lastExportAt ? new Date(lastExportAt) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString() : "never";
}

export function MoreSection({ onReport }: MoreSectionProps) {
  const { state, dispatch, updateSettings, navigate, showToast } = useApp();
  const backupInput = useRef<HTMLInputElement>(null);
  const catalogInput = useRef<HTMLInputElement>(null);
  const [lastBackup, setLastBackup] = useState(lastBackupText);
  const [today] = useState(() => localDateString(Date.now())); // earliest day to pick
  const [dateError, setDateError] = useState<string | null>(null);
  const { examDate } = state.settings;

  function exportProgress() {
    const { fileName, text } = exportBackup(Date.now(), APP_VERSION);
    downloadText(fileName, text);
    setLastBackup(lastBackupText());
    navigate({ name: "home" }, BACKUP_CREATED_MESSAGE);
    showToast("Backup file created.");
    onReport(null);
  }

  // Reads the chosen file; the same file can be chosen again afterwards
  async function readFile(event: ChangeEvent<HTMLInputElement>, name: "catalog" | "backup") {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const tooLarge =
      name === "catalog"
        ? catalogFileTooLarge(file.name, file.size)
        : backupFileTooLarge(file.name, file.size);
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
    if (name === "catalog") importCatalogText(file.name, text);
    else restoreBackupText(file.name, text);
  }

  function importCatalogText(fileName: string, text: string) {
    const check = checkCatalogText(fileName, text, state.catalogs);
    if ("report" in check) {
      onReport(check.report);
      return;
    }
    if (check.isReplacing && !window.confirm(replaceCatalogQuestion(check.catalog.id))) return;
    const result = importCatalog(fileName, check, state.catalogs);
    dispatch({ type: "setCatalogs", catalogs: result.catalogs });
    onReport(result.report);
  }

  function restoreBackupText(fileName: string, text: string) {
    const check = checkBackupText(fileName, text);
    if ("report" in check) {
      onReport(check.report);
      return;
    }
    if (!window.confirm(check.question)) return;
    const result = restoreBackup(check.backup, state.catalogs);
    dispatch({ type: "setCatalogs", catalogs: result.catalogs });
    onReport(result.report);
  }

  // A day in the past is refused: the field then shows the saved value again
  function changeExamDate(value: string) {
    const choice = chooseExamDate(value, Date.now());
    if ("error" in choice) {
      setDateError(choice.error);
      return;
    }
    setDateError(null);
    updateSettings({ examDate: choice.date });
  }

  return (
    <>
      <h2 className="group-title">Your data</h2>
      <p className="hint">
        Your progress is saved only in this browser on this device. Export it to keep a copy or to
        move it to another device, and restore it from the file there.
      </p>
      <div className="button-row">
        <button className="button secondary" type="button" onClick={exportProgress}>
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
      <p className="hint">Last backup: {lastBackup}</p>
      <input
        ref={backupInput}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label="Backup file"
        onChange={(event) => void readFile(event, "backup")}
      />

      <h2 className="group-title">More</h2>
      <p className="hint">Have your own questions? Import a catalog from a JSON file.</p>
      <div className="button-row">
        <button
          className="button secondary"
          type="button"
          onClick={() => catalogInput.current?.click()}
        >
          Import catalog
        </button>
      </div>
      <input
        ref={catalogInput}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label="Catalog file"
        onChange={(event) => void readFile(event, "catalog")}
      />
      <p className="hint">Planning an exam day? Set a date and the start page counts the days.</p>
      <div className="exam-date">
        <label className="exam-date-field">
          <span>Exam date</span>
          <input
            type="date"
            value={examDate ?? ""}
            min={today}
            onChange={(event) => changeExamDate(event.target.value)}
          />
        </label>
        {examDate ? (
          <button
            className="button ghost"
            type="button"
            onClick={() => {
              setDateError(null);
              updateSettings({ examDate: null });
            }}
          >
            Remove
          </button>
        ) : null}
      </div>
      {dateError ? (
        <p className="notice" role="status">
          {dateError}
        </p>
      ) : null}
    </>
  );
}
