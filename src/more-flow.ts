/* The Settings page: import of own catalogs, backup export and restore, the exam date.
   The functions take the text of a file (the screen reads it) and return what to show, so they can be tested. */
import { BACKUP_MAX_BYTES, buildBackup, mergeBackup, parseBackup, summarizeBackup } from "./backup";
import type { ParsedBackup } from "./backup";
import { IMPORT_LIMITS, validateCatalogJson } from "./catalog-import";
import { CONFIG } from "./config";
import { daysToExam, isValidDateString } from "./lib/dates";
import {
  clearAllData,
  loadSettings,
  removeImportedCatalog,
  resetCatalogProgress,
  saveBackupInfo,
  saveImportedCatalog,
} from "./storage";
import type { Catalog, Settings } from "./types";

const BYTES_PER_MEGABYTE = 1024 * 1024;
const STORAGE_FULL_IMPORT =
  "This browser has no storage space left. Remove an imported catalog or free up browser data.";
const STORAGE_FULL_RESTORE =
  "The browser has no room left to store it. Nothing was changed. Remove an imported catalog or other data and try again.";

export const EXAM_DATE_PAST_MESSAGE = "Pick today or a later day as your exam date.";
export const BACKUP_TIP =
  "\n\nTip: you have not exported a backup yet. Cancel and use Export backup in Settings first.";

// What an import or restore tells the learner: errors mean nothing was changed
export interface ImportReport {
  title: string;
  errors: string[];
  warnings: string[];
}

export function makeReport(
  title: string,
  errors: string[] = [],
  warnings: string[] = [],
): ImportReport {
  return { title, errors, warnings };
}

const megabytes = (bytes: number) => Math.round(bytes / BYTES_PER_MEGABYTE);
const couldNotRead = (fileName: string) =>
  makeReport(`"${fileName}" could not be read`, ["The browser could not open the file."]);

export function unreadableFileReport(fileName: string): ImportReport {
  return couldNotRead(fileName);
}

/* Catalog import */
export function catalogFileTooLarge(fileName: string, size: number): ImportReport | null {
  if (size <= IMPORT_LIMITS.MAX_FILE_BYTES) return null;
  return makeReport(`"${fileName}" is too large`, [
    `The file is larger than ${megabytes(IMPORT_LIMITS.MAX_FILE_BYTES)} MB.`,
  ]);
}

export type CatalogCheck =
  { catalog: Catalog; warnings: string[]; isReplacing: boolean } | { report: ImportReport };

// Reads and checks the text of a catalog file. isReplacing: an imported catalog with this id exists already.
export function checkCatalogText(
  fileName: string,
  text: string,
  catalogs: Catalog[],
): CatalogCheck {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown error";
    return {
      report: makeReport(`"${fileName}" could not be read`, [
        `This is not valid JSON (${reason}).`,
      ]),
    };
  }
  const builtInIds = catalogs.filter((catalog) => !catalog.imported).map((catalog) => catalog.id);
  const result = validateCatalogJson(data, builtInIds);
  if (!result.catalog) {
    return { report: makeReport(`"${fileName}" has problems`, result.errors, result.warnings) };
  }
  const isReplacing = catalogs.some((catalog) => catalog.id === result.catalog?.id);
  return { catalog: result.catalog, warnings: result.warnings, isReplacing };
}

export function replaceCatalogQuestion(catalogId: string): string {
  return `A catalog with the id "${catalogId}" is already imported. Replace it? Your progress for questions with the same ids stays.`;
}

// Saves a checked catalog and returns the new catalog list. Without room in the storage nothing changes.
export function importCatalog(
  fileName: string,
  check: { catalog: Catalog; warnings: string[] },
  catalogs: Catalog[],
): { catalogs: Catalog[]; report: ImportReport } {
  if (!saveImportedCatalog(check.catalog)) {
    return {
      catalogs,
      report: makeReport(`"${fileName}" could not be saved`, [STORAGE_FULL_IMPORT]),
    };
  }
  const imported: Catalog = { ...check.catalog, imported: true };
  const exists = catalogs.some((catalog) => catalog.id === imported.id);
  return {
    catalogs: exists
      ? catalogs.map((catalog) => (catalog.id === imported.id ? imported : catalog))
      : [...catalogs, imported],
    report: makeReport(
      `Imported "${imported.title}" (${imported.questions.length} questions)`,
      [],
      check.warnings,
    ),
  };
}

export function removeQuestion(catalog: Catalog, hasBackup: boolean): string {
  return `Remove "${catalog.title}"? Your progress and statistics for it are deleted too.${hasBackup ? "" : BACKUP_TIP}`;
}

// Text of the confirmation for "Reset progress"; the same on the catalog page and in Settings
export function resetQuestion(catalog: Pick<Catalog, "title">, hasBackup: boolean): string {
  const tip = hasBackup
    ? ""
    : "\n\nTip: you have not exported a backup yet. Cancel and export one first.";
  return `Reset all progress, statistics, exam results and paused work for "${catalog.title}"? This cannot be undone.${tip}`;
}

const RESET_LABEL_TITLE_LENGTH = 24;

// The confirm button names the catalog, so the learner sees what is reset at the moment of the tap.
// A long title is cut so the button stays one line on a phone.
export function resetConfirmLabel(catalog: Pick<Catalog, "title">): string {
  const title =
    catalog.title.length > RESET_LABEL_TITLE_LENGTH
      ? `${catalog.title.slice(0, RESET_LABEL_TITLE_LENGTH).trimEnd()}…`
      : catalog.title;
  return `Reset ${title}`;
}

// A browser, and an installed phone app above all, may block a download without telling the page
export const DOWNLOAD_STARTED_MESSAGE = "Download started. Check your Files or Downloads.";
export const BACKUP_RESTORED_MESSAGE = "Backup restored.";
export const DELETE_ALL_QUESTION =
  "Delete all data of this app in this browser? This removes your progress, answer history, rounds, exams, imported catalogs, reports and settings. This cannot be undone.";
export const DELETE_ALL_NO_BACKUP_QUESTION =
  "You have not exported a backup yet. Without one, your progress is gone for good. Delete everything anyway?";
export const DELETE_ALL_FAILED_MESSAGE = "Could not delete: this browser blocks local storage.";

// Deletes all stored data and returns the built-in catalogs and the default settings, or null when the storage is blocked
export function deleteAllData(
  catalogs: Catalog[],
): { catalogs: Catalog[]; settings: Settings } | null {
  if (!clearAllData()) return null;
  return { catalogs: catalogs.filter((catalog) => !catalog.imported), settings: loadSettings() };
}

// Deletes an imported catalog with its progress and returns the remaining catalogs
export function removeImported(catalog: Catalog, catalogs: Catalog[]): Catalog[] {
  resetCatalogProgress(catalog, catalogs);
  removeImportedCatalog(catalog.id);
  return catalogs.filter((item) => item.id !== catalog.id);
}

/* Backup */
const DAY_MILLISECONDS = 86_400_000;

export function backupFileName(now: number): string {
  return `ccarf-backup-${new Date(now).toISOString().slice(0, 10)}.json`;
}

// The file to download. The time of the export is stored for the line "Last backup".
export function exportBackup(now: number, appVersion: string): { fileName: string; text: string } {
  const text = JSON.stringify(buildBackup(now, appVersion), null, 2);
  saveBackupInfo({ lastExportAt: new Date(now).toISOString() });
  return { fileName: backupFileName(now), text };
}

// The line above the backup buttons: how old the last backup is, in words a person can judge at a glance
export function backupStatusText(lastExportAt: string | null, now: number): string {
  const exportedAt = lastExportAt ? new Date(lastExportAt).getTime() : Number.NaN;
  if (Number.isNaN(exportedAt)) return "No backup yet";
  const days = Math.floor((now - exportedAt) / DAY_MILLISECONDS);
  if (days <= 0) return "Last backup: today";
  if (days === 1) return "Last backup: yesterday";
  return `Last backup: ${days} days ago`;
}

export function backupFileTooLarge(fileName: string, size: number): ImportReport | null {
  if (size <= BACKUP_MAX_BYTES) return null;
  return makeReport(`"${fileName}" is too large`, [
    `A backup file is at most ${megabytes(BACKUP_MAX_BYTES)} MB.`,
  ]);
}

export type BackupCheck = { backup: ParsedBackup; question: string } | { report: ImportReport };

export function checkBackupText(fileName: string, text: string): BackupCheck {
  const parsed = parseBackup(text);
  if ("error" in parsed) {
    return { report: makeReport(`"${fileName}" could not be restored`, [parsed.error]) };
  }
  const counts = summarizeBackup(parsed.backup);
  const exportedAt = parsed.backup.exportedAt ? new Date(parsed.backup.exportedAt) : null;
  const when =
    exportedAt && !Number.isNaN(exportedAt.getTime())
      ? exportedAt.toLocaleString()
      : "unknown date";
  const question =
    `Backup from ${when}:\n${counts.answers} answers, ${counts.questions} questions and ${counts.terms} glossary terms with progress, ` +
    `${counts.rounds} rounds, ${counts.exams} exams, ${counts.reports} reports, ${counts.catalogs} imported catalogs.\n\n` +
    "Merge it into this browser? For a question that exists in both, the box of the newer answer is kept and the answers counted on each device are added up. Nothing is deleted: " +
    "reports and progress you removed here come back if they are in the file, and an imported catalog you already have is not replaced.";
  return { backup: parsed.backup, question };
}

export function restoreBackup(
  backup: ParsedBackup,
  catalogs: Catalog[],
): { catalogs: Catalog[]; report: ImportReport } {
  const builtInIds = catalogs.filter((catalog) => !catalog.imported).map((catalog) => catalog.id);
  const result = mergeBackup(
    backup,
    builtInIds,
    catalogs.map((catalog) => catalog.id),
  );
  if (result.failed) {
    return { catalogs, report: makeReport("Backup not restored", [STORAGE_FULL_RESTORE]) };
  }
  const added = result.catalogsAdded.length;
  const summary =
    `${result.questionsUpdated} questions updated, ${result.answersAdded} answers, ${result.roundsAdded} rounds, ` +
    `${result.examsAdded} exams and ${result.reportsAdded} reports added` +
    (added > 0 ? `, ${added} catalog(s) added.` : ".");
  return {
    catalogs: [...catalogs, ...result.catalogsAdded],
    report: makeReport("Backup restored", [], [summary]),
  };
}

/* Exam date: an empty field removes it, a day in the past is refused */
export type ExamDateChoice = { date: string | null } | { error: string };

export function chooseExamDate(value: string, now: number): ExamDateChoice {
  if (value === "") return { date: null };
  const days = daysToExam(value, now);
  if (!isValidDateString(value) || days === null || days < 0) {
    return { error: EXAM_DATE_PAST_MESSAGE };
  }
  return { date: value };
}

/* Backup reminder on the start page: text, or null when no reminder is due */
export interface BackupReminderInput {
  isEnabled: boolean;
  lastExportAt: string | null;
  answerCount: number;
  now: number;
}

export function backupReminderText(input: BackupReminderInput): string | null {
  if (!input.isEnabled || input.answerCount < CONFIG.BACKUP_REMINDER_MIN_ANSWERS) return null;
  const exportedAt = input.lastExportAt ? new Date(input.lastExportAt).getTime() : Number.NaN;
  if (Number.isNaN(exportedAt)) return "No backup yet";
  const days = Math.floor((input.now - exportedAt) / DAY_MILLISECONDS);
  return days > CONFIG.BACKUP_REMINDER_DAYS ? `Last backup ${days} days ago` : null;
}
