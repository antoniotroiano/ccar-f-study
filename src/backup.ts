/* Backup: export all progress to a file, and merge such a file back in.
   The file holds progress, answer history, finished rounds and exams, reports and imported catalogs.
   Paused rounds, a running exam, settings and the theme stay on the device on purpose. */
import { validateCatalogJson } from "./catalog-import";
import { CONFIG, DOMAINS, EXAM, EXAM_MODES } from "./config";
import { isImportId, isPlainObject } from "./lib/validation";
import {
  KEY_DIAGNOSTIC,
  KEY_EXAM_RESULTS,
  KEY_FLAGS,
  KEY_HISTORY,
  KEY_IMPORTED,
  KEY_PRACTICE,
  KEY_PROGRESS,
  KEY_ROUNDS,
  cleanDiagnostic,
  cleanProgressEntry,
  loadDiagnostics,
  loadExamResults,
  loadFlags,
  loadHistory,
  loadImportedRaw,
  loadPractice,
  loadProgress,
  loadRounds,
  progressEntry,
  progressKey,
  restoreKeys,
  saveDiagnostics,
  saveExamResults,
  isGlossaryKey,
  saveFlags,
  saveHistory,
  saveImportedCatalog,
  saveProgress,
  saveRounds,
  snapshotKeys,
  sumDevices,
  writeJson,
} from "./storage";
import type {
  BackupFile,
  Bookmark,
  Catalog,
  DeviceCount,
  DiagnosticEntry,
  ExamResult,
  FlagEntry,
  HistoryEntry,
  ProgressEntry,
  ProgressMap,
  RoundRecord,
} from "./types";

export const BACKUP_FORMAT = "ccarf-backup";
export const BACKUP_VERSION = 1;
export const BACKUP_MAX_BYTES = 10 * 1024 * 1024;

const MAX_FLAG_NOTE_LENGTH = 1000;
const PRACTICE_ID_PATTERN = /^[a-z0-9-]{1,40}$/;
const PROGRESS_KEY_SEPARATOR = "::";

/* What a backup holds after parseBackup: every part cleaned, imported catalogs fully validated */
export interface ParsedBackup {
  exportedAt: string | null;
  progress: ProgressMap;
  history: HistoryEntry[];
  rounds: RoundRecord[];
  examResults: ExamResult[];
  flags: Record<string, FlagEntry>;
  practice: Record<string, number>;
  diagnostic: Record<string, DiagnosticEntry>;
  importedCatalogs: Record<string, Catalog>;
}

export interface BackupSummary {
  answers: number;
  questions: number;
  terms: number; // glossary terms with progress
  rounds: number;
  exams: number;
  reports: number;
  catalogs: number;
}

export interface MergeResult {
  questionsUpdated: number;
  answersAdded: number;
  roundsAdded: number;
  examsAdded: number;
  reportsAdded: number;
  catalogsAdded: Catalog[];
  failed: boolean;
}

export type ParseResult = { backup: ParsedBackup } | { error: string };

// appVersion is a parameter: the version number lives in package.json, not in a global
export function buildBackup(now: number, appVersion: string): BackupFile {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date(now).toISOString(),
    appVersion,
    data: {
      progress: loadProgress(),
      history: loadHistory(),
      rounds: loadRounds(),
      examResults: loadExamResults(),
      flags: loadFlags(),
      practice: loadPractice(),
      diagnostic: loadDiagnostics(),
      importedCatalogs: loadImportedRaw(),
    },
  };
}

function isFiniteTime(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

// Every record is rebuilt from the fields we know, so nothing else from the file can reach storage or the screen.
function cleanHistoryEntry(entry: unknown): HistoryEntry | null {
  if (
    !isPlainObject(entry) ||
    !isFiniteTime(entry.t) ||
    !isImportId(entry.catalogId) ||
    !isImportId(entry.questionId) ||
    !DOMAINS.includes(entry.domain as never) ||
    typeof entry.correct !== "boolean"
  ) {
    return null;
  }
  return {
    t: entry.t,
    catalogId: entry.catalogId,
    questionId: entry.questionId,
    domain: entry.domain as HistoryEntry["domain"],
    correct: entry.correct,
    mode: entry.mode === "exam" ? "exam" : "learn",
  };
}

function cleanRoundRecord(entry: unknown): RoundRecord | null {
  if (
    !isPlainObject(entry) ||
    !isFiniteTime(entry.t) ||
    !isImportId(entry.catalogId) ||
    !isCount(entry.length) ||
    !isCount(entry.correct) ||
    !isFiniteNumber(entry.percent)
  ) {
    return null;
  }
  return {
    t: entry.t,
    catalogId: entry.catalogId,
    length: entry.length,
    correct: entry.correct,
    percent: entry.percent,
  };
}

function cleanExamResult(entry: unknown): ExamResult | null {
  if (
    !isPlainObject(entry) ||
    !isFiniteTime(entry.t) ||
    !isImportId(entry.catalogId) ||
    !isCount(entry.total) ||
    !isCount(entry.correct) ||
    !isFiniteNumber(entry.percent) ||
    !isPlainObject(entry.perDomain)
  ) {
    return null;
  }
  const perDomain: ExamResult["perDomain"] = {};
  for (const domain of DOMAINS) {
    const item = entry.perDomain[domain];
    if (isPlainObject(item) && isCount(item.correct) && isCount(item.total)) {
      perDomain[domain] = { correct: item.correct, total: item.total };
    }
  }
  const mode = EXAM_MODES.find((candidate) => candidate === entry.mode);
  return {
    t: entry.t,
    catalogId: entry.catalogId,
    total: entry.total,
    correct: entry.correct,
    percent: entry.percent,
    perDomain,
    timedOut: entry.timedOut === true,
    mode: mode ?? "timed",
    durationSeconds: isCount(entry.durationSeconds) ? entry.durationSeconds : 0,
  };
}

function cleanList<T>(list: unknown, clean: (entry: unknown) => T | null): T[] {
  return (Array.isArray(list) ? list : []).map(clean).filter((entry): entry is T => entry !== null);
}

function cleanProgress(raw: unknown): ProgressMap {
  const progress: ProgressMap = {};
  if (!isPlainObject(raw)) return progress;
  for (const key of Object.keys(raw)) {
    const at = key.indexOf(PROGRESS_KEY_SEPARATOR);
    if (at < 1 || at === key.length - PROGRESS_KEY_SEPARATOR.length) continue;
    const catalogId = key.slice(0, at);
    const questionId = key.slice(at + PROGRESS_KEY_SEPARATOR.length);
    if (!isImportId(catalogId) || !isImportId(questionId)) continue;
    // rebuilt from known fields, byDevice included
    progress[progressKey(catalogId, questionId)] = cleanProgressEntry(raw[key]);
  }
  return progress;
}

// The key is built from the two ids, never taken from the file
function cleanFlags(raw: unknown): Record<string, FlagEntry> {
  const flags: Record<string, FlagEntry> = {};
  if (!isPlainObject(raw)) return flags;
  for (const flag of Object.values(raw)) {
    if (
      isPlainObject(flag) &&
      isImportId(flag.catalogId) &&
      isImportId(flag.questionId) &&
      isFiniteTime(flag.t)
    ) {
      flags[progressKey(flag.catalogId, flag.questionId)] = {
        catalogId: flag.catalogId,
        questionId: flag.questionId,
        note: typeof flag.note === "string" ? flag.note.slice(0, MAX_FLAG_NOTE_LENGTH) : "",
        t: flag.t,
      };
    }
  }
  return flags;
}

function cleanPractice(raw: unknown): Record<string, number> {
  const practice: Record<string, number> = {};
  if (!isPlainObject(raw)) return practice;
  for (const [id, time] of Object.entries(raw)) {
    if (PRACTICE_ID_PATTERN.test(id) && isFiniteTime(time)) practice[id] = time;
  }
  return practice;
}

function cleanDiagnostics(raw: unknown): Record<string, DiagnosticEntry> {
  const diagnostic: Record<string, DiagnosticEntry> = {};
  if (!isPlainObject(raw)) return diagnostic;
  for (const [id, value] of Object.entries(raw)) {
    const entry = cleanDiagnostic(value);
    if (isImportId(id) && entry) diagnostic[id] = entry;
  }
  return diagnostic;
}

function cleanImportedCatalogs(raw: unknown): Record<string, Catalog> {
  const catalogs: Record<string, Catalog> = {};
  if (!isPlainObject(raw)) return catalogs;
  for (const [id, value] of Object.entries(raw)) {
    const { catalog } = validateCatalogJson(value, []);
    if (catalog && catalog.id === id) catalogs[id] = catalog;
  }
  return catalogs;
}

// Reads backup text. Returns { backup } with cleaned data, or { error }. Broken parts are dropped, never trusted.
export function parseBackup(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { error: `This is not valid JSON (${reason}).` };
  }
  if (!isPlainObject(raw) || raw.format !== BACKUP_FORMAT || !isPlainObject(raw.data)) {
    return { error: "This is not a backup file from this app." };
  }
  if (!Number.isInteger(raw.version) || (raw.version as number) > BACKUP_VERSION) {
    return { error: "This backup comes from a newer version of the app. Update the app first." };
  }

  const data = raw.data;
  return {
    backup: {
      exportedAt: typeof raw.exportedAt === "string" ? raw.exportedAt : null,
      progress: cleanProgress(data.progress),
      history: cleanList(data.history, cleanHistoryEntry),
      rounds: cleanList(data.rounds, cleanRoundRecord),
      examResults: cleanList(data.examResults, cleanExamResult),
      flags: cleanFlags(data.flags),
      practice: cleanPractice(data.practice),
      diagnostic: cleanDiagnostics(data.diagnostic),
      importedCatalogs: cleanImportedCatalogs(data.importedCatalogs),
    },
  };
}

export function summarizeBackup(backup: ParsedBackup): BackupSummary {
  const progressKeys = Object.keys(backup.progress);
  return {
    answers: backup.history.length,
    questions: progressKeys.filter((key) => !isGlossaryKey(key)).length,
    terms: progressKeys.filter(isGlossaryKey).length,
    rounds: backup.rounds.length,
    exams: backup.examResults.length,
    reports: Object.keys(backup.flags).length,
    catalogs: Object.keys(backup.importedCatalogs).length,
  };
}

// Union of two lists of records, without duplicates, oldest first
function mergeRecords<T extends { t: number }>(
  local: T[],
  incoming: T[],
  keyOf: (record: T) => string,
): T[] {
  const seen = new Set<string>();
  const merged: T[] = [];
  for (const record of [...local, ...incoming]) {
    const key = keyOf(record);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(record);
  }
  return merged.sort((a, b) => a.t - b.t);
}

// How many records of the final (possibly shortened) list were not there before
function countNew<T>(local: T[], finalList: T[], keyOf: (record: T) => string): number {
  const known = new Set(local.map(keyOf));
  return finalList.filter((record) => !known.has(keyOf(record))).length;
}

// The star has its own time: the later change wins, the local one on a tie. It does not follow the last answer.
function mergeBookmark(local: ProgressEntry, incoming: ProgressEntry): Bookmark | undefined {
  if (!incoming.bookmark) return local.bookmark;
  if (!local.bookmark) return incoming.bookmark;
  return incoming.bookmark.t > local.bookmark.t ? incoming.bookmark : local.bookmark;
}

// Box and last answer come from the newer entry. The counters take the larger value per device and add them up.
export function mergeProgressEntries(local: ProgressEntry, incoming: ProgressEntry): ProgressEntry {
  const newer = incoming.last > local.last ? incoming : local;
  const byDevice: Record<string, DeviceCount> = {};
  for (const entry of [local, incoming]) {
    for (const [id, counts] of Object.entries(entry.byDevice)) {
      const have = byDevice[id] ?? { right: 0, wrong: 0 };
      byDevice[id] = {
        right: Math.max(have.right, counts.right),
        wrong: Math.max(have.wrong, counts.wrong),
      };
    }
  }
  const sum = sumDevices(byDevice);
  const merged: ProgressEntry = {
    box: newer.box,
    last: newer.last,
    right: sum.right,
    wrong: sum.wrong,
    byDevice,
  };
  const bookmark = mergeBookmark(local, incoming);
  if (bookmark) merged.bookmark = bookmark;
  return merged;
}

const historyKey = (entry: HistoryEntry) => `${entry.t}|${entry.catalogId}|${entry.questionId}`;
const recordKey = (entry: { t: number; catalogId: string }) => `${entry.t}|${entry.catalogId}`;

function emptyResult(failed: boolean): MergeResult {
  return {
    questionsUpdated: 0,
    answersAdded: 0,
    roundsAdded: 0,
    examsAdded: 0,
    reportsAdded: 0,
    catalogsAdded: [],
    failed,
  };
}

/* Merges a parsed backup into this browser. For a question that exists on both sides, box and last answer come from
   the newer one and the counters are combined per device. History, rounds, exams and reports are combined without
   duplicates. An imported catalog that already exists is kept as it is.
   Everything is computed first and then written. When one write fails, the old values are put back and
   result.failed is true.
   builtInIds: catalog ids that an imported catalog must not take over. */
export function mergeBackup(
  backup: ParsedBackup,
  builtInIds: string[],
  existingCatalogIds: string[],
): MergeResult {
  const result = emptyResult(false);

  const progress = loadProgress();
  for (const [key, incoming] of Object.entries(backup.progress)) {
    const at = key.indexOf(PROGRESS_KEY_SEPARATOR);
    const local = progressEntry(
      progress,
      key.slice(0, at),
      key.slice(at + PROGRESS_KEY_SEPARATOR.length),
    );
    const merged = mergeProgressEntries(local, incoming);
    const isChanged =
      !progress[key] ||
      merged.last !== local.last ||
      merged.right !== local.right ||
      merged.wrong !== local.wrong ||
      merged.box !== local.box ||
      merged.bookmark?.on !== local.bookmark?.on;
    if (isChanged) result.questionsUpdated++;
    progress[key] = merged;
  }

  const history = loadHistory();
  const mergedHistory = mergeRecords(history, backup.history, historyKey).slice(
    -CONFIG.HISTORY_LIMIT,
  );
  result.answersAdded = countNew(history, mergedHistory, historyKey);

  const rounds = loadRounds();
  const mergedRounds = mergeRecords(rounds, backup.rounds, recordKey).slice(-CONFIG.ROUNDS_LIMIT);
  result.roundsAdded = countNew(rounds, mergedRounds, recordKey);

  const exams = loadExamResults();
  const mergedExams = mergeRecords(exams, backup.examResults, recordKey).slice(-EXAM.RESULTS_LIMIT);
  result.examsAdded = countNew(exams, mergedExams, recordKey);

  const flags = loadFlags();
  for (const [key, incoming] of Object.entries(backup.flags)) {
    const local = flags[key];
    if (local && incoming.t <= local.t) continue;
    if (!local) result.reportsAdded++;
    flags[key] = incoming;
  }

  // ticked exercises: union, the earlier time stays
  const practice = loadPractice();
  for (const [id, time] of Object.entries(backup.practice)) {
    if (!(id in practice)) practice[id] = time;
  }

  // last diagnostic result: the newer one wins
  const diagnostics = loadDiagnostics();
  for (const [id, incoming] of Object.entries(backup.diagnostic)) {
    const local = diagnostics[id];
    if (!local || incoming.t > local.t) diagnostics[id] = incoming;
  }

  const newCatalogs = Object.values(backup.importedCatalogs).filter(
    (catalog) => !builtInIds.includes(catalog.id) && !existingCatalogIds.includes(catalog.id),
  );

  const snapshot = snapshotKeys([
    KEY_PROGRESS,
    KEY_HISTORY,
    KEY_ROUNDS,
    KEY_EXAM_RESULTS,
    KEY_FLAGS,
    KEY_PRACTICE,
    KEY_DIAGNOSTIC,
    KEY_IMPORTED,
  ]);
  const isWritten =
    saveProgress(progress) &&
    saveHistory(mergedHistory) &&
    saveRounds(mergedRounds) &&
    saveExamResults(mergedExams) &&
    saveFlags(flags) &&
    writeJson(KEY_PRACTICE, practice) &&
    saveDiagnostics(diagnostics) &&
    newCatalogs.every(saveImportedCatalog);
  if (!isWritten) {
    restoreKeys(snapshot);
    return emptyResult(true);
  }
  result.catalogsAdded = newCatalogs.map((catalog) => ({ ...catalog, imported: true }));
  return result;
}
