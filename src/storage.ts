/* Everything lives in localStorage, per browser and device.
   Broken or missing data never throws: every reader falls back to an empty value. */
import {
  CONFIG,
  DOMAINS,
  EXAM,
  EXAM_MODES,
  FONT_SIZES,
  MOTION_SETTINGS,
  NEW_QUESTION_SHARE_CHOICES,
} from "./config";
import { isValidDateString } from "./lib/dates";
import { isImportId, isPlainObject } from "./lib/validation";
import type {
  Bookmark,
  BackupInfo,
  Catalog,
  DeviceCount,
  DiagnosticEntry,
  ExamResult,
  FlagEntry,
  HistoryEntry,
  ProgressEntry,
  ProgressMap,
  RoundRecord,
  SavedExam,
  SavedRound,
  Settings,
  Theme,
} from "./types";

export const KEY_RUNS = "ccarf.runs.v2"; // paused rounds, one per catalog
export const KEY_PROGRESS = "ccarf.progress.v1"; // per question: box, right, wrong, last answered
export const KEY_HISTORY = "ccarf.history.v1"; // one entry per counted answer
export const KEY_ROUNDS = "ccarf.rounds.v1"; // one entry per finished round
export const KEY_SETTINGS = "ccarf.settings.v1"; // last chosen round length and domain
export const KEY_EXAMS = "ccarf.exams.v1"; // running exam, one per catalog
export const KEY_EXAM_RESULTS = "ccarf.examresults.v1"; // finished exams
export const KEY_IMPORTED = "ccarf.imported.v1"; // catalogs imported from JSON files, by catalog id
export const KEY_THEME = "ccarf.theme.v1"; // "dark" or "light"
export const KEY_BACKUP = "ccarf.backup.v1"; // when the progress was last exported
export const KEY_PRACTICE = "ccarf.practice.v1"; // ticked practice exercises of the study notes: id -> time
export const KEY_DIAGNOSTIC = "ccarf.diagnostic.v1"; // last diagnostic result per catalog id
export const KEY_FLAGS = "ccarf.flags.v1"; // questions reported as possibly wrong, with a note
export const KEY_DEVICE = "ccarf.device.v1"; // random id of this browser (not part of the backup)

const MAX_DIAGNOSTIC_ANSWERS_PER_DOMAIN = 1000;
const PRACTICE_ID_PATTERN = /^[a-z0-9-]{1,40}$/;
const DEVICE_ID_PATTERN = /^[a-z0-9]{8,32}$/;
const DEVICE_ID_LENGTH = 16;

export function readJson<T>(key: string, isValid: (value: unknown) => value is T, fallback: T): T {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    return isValid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

// Returns false when the browser refuses to store (private mode, storage disabled).
export function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// Raw copy of some keys, so a multi-key write can be undone when one of the writes fails.
export function snapshotKeys(keys: string[]): Record<string, string | null> {
  const snapshot: Record<string, string | null> = {};
  for (const key of keys) {
    try {
      snapshot[key] = localStorage.getItem(key);
    } catch {
      snapshot[key] = null;
    }
  }
  return snapshot;
}

export function restoreKeys(snapshot: Record<string, string | null>): void {
  for (const [key, value] of Object.entries(snapshot)) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      /* nothing more to do */
    }
  }
}

function isArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

/* Paused rounds */
export function saveRun(catalogId: string, run: SavedRound): boolean {
  const runs = readJson(KEY_RUNS, isPlainObject, {});
  runs[catalogId] = run;
  return writeJson(KEY_RUNS, runs);
}

export function loadRun(catalogId: string): unknown {
  return readJson(KEY_RUNS, isPlainObject, {})[catalogId] ?? null;
}

export function clearRun(catalogId: string): void {
  const runs = readJson(KEY_RUNS, isPlainObject, {});
  delete runs[catalogId];
  writeJson(KEY_RUNS, runs);
}

/* Progress per question, identified by catalog id plus question id */
// The id under which progress, answers and reports of a catalog are stored. A catalog made from another one
// (for example one domain of the core catalog) names its source in progressId and shares its progress.
export function dataId(catalog: Pick<Catalog, "id" | "progressId">): string {
  return catalog.progressId || catalog.id;
}

// Pseudo catalog under which the glossary stores its terms in the progress. An imported catalog may not use it.
export const GLOSSARY_CATALOG_ID = "glossary";

export function isGlossaryKey(key: string): boolean {
  return key.startsWith(`${GLOSSARY_CATALOG_ID}::`);
}

export function progressKey(catalogId: string, questionId: string): string {
  return `${catalogId}::${questionId}`;
}

export function loadProgress(): ProgressMap {
  return readJson(KEY_PROGRESS, isPlainObject, {}) as ProgressMap;
}

export function saveProgress(progress: ProgressMap): boolean {
  return writeJson(KEY_PROGRESS, progress);
}

/* Counters per device: every browser counts only its own answers in byDevice[<device id>], and right/wrong are the
   sum over all devices. A backup import takes the larger value per device, so repeating an import or moving a backup
   back and forth never counts an answer twice. Counters without a device (older data) sit in the bucket "legacy". */
export const LEGACY_DEVICE = "legacy";
let cachedDeviceId: string | null = null;

export function isDeviceId(value: unknown): value is string {
  return typeof value === "string" && (value === LEGACY_DEVICE || DEVICE_ID_PATTERN.test(value));
}

function newDeviceId(): string {
  let id = "";
  while (id.length < DEVICE_ID_LENGTH) id += Math.floor(Math.random() * 36).toString(36);
  return id;
}

// Created once per browser. When storage is blocked, the id lives only until the page is closed.
export function deviceId(): string {
  if (cachedDeviceId) return cachedDeviceId;
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(KEY_DEVICE);
  } catch {
    /* use a new one */
  }
  if (isDeviceId(stored) && stored !== LEGACY_DEVICE) {
    cachedDeviceId = stored;
  } else {
    cachedDeviceId = newDeviceId();
    try {
      localStorage.setItem(KEY_DEVICE, cachedDeviceId);
    } catch {
      /* stays in memory */
    }
  }
  return cachedDeviceId;
}

export function sumDevices(byDevice: Record<string, DeviceCount>): DeviceCount {
  let right = 0;
  let wrong = 0;
  for (const counts of Object.values(byDevice)) {
    right += counts.right;
    wrong += counts.wrong;
  }
  return { right, wrong };
}

// Counts one answer for this device and updates the totals.
export function countAnswer(entry: ProgressEntry, isCorrect: boolean): void {
  const id = deviceId();
  const own = entry.byDevice[id] ?? { right: 0, wrong: 0 };
  if (isCorrect) own.right++;
  else own.wrong++;
  entry.byDevice[id] = own;
  const sum = sumDevices(entry.byDevice);
  entry.right = sum.right;
  entry.wrong = sum.wrong;
}

function toCount(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : 0;
}

// Always returns a clean entry, even if the stored one is damaged.
export function progressEntry(
  progress: ProgressMap,
  catalogId: string,
  questionId: string,
): ProgressEntry {
  return cleanProgressEntry(progress[progressKey(catalogId, questionId)]);
}

export function cleanProgressEntry(raw: unknown): ProgressEntry {
  const entry = isPlainObject(raw) ? raw : {};
  const byDevice: Record<string, DeviceCount> = {};
  if (isPlainObject(entry.byDevice)) {
    for (const [id, item] of Object.entries(entry.byDevice)) {
      if (isDeviceId(id) && isPlainObject(item)) {
        byDevice[id] = { right: toCount(item.right), wrong: toCount(item.wrong) };
      }
    }
  } else if (toCount(entry.right) + toCount(entry.wrong) > 0) {
    byDevice[LEGACY_DEVICE] = { right: toCount(entry.right), wrong: toCount(entry.wrong) };
  }
  const sum = sumDevices(byDevice);
  const cleaned: ProgressEntry = {
    box: Math.min(toCount(entry.box), CONFIG.MAX_BOX),
    right: sum.right,
    wrong: sum.wrong,
    last: toCount(entry.last),
    byDevice,
  };
  const bookmark = cleanBookmark(entry.bookmark);
  if (bookmark) cleaned.bookmark = bookmark;
  return cleaned;
}

// A damaged bookmark counts as never starred.
function cleanBookmark(raw: unknown): Bookmark | null {
  if (!isPlainObject(raw) || typeof raw.on !== "boolean") return null;
  return { on: raw.on, t: toCount(raw.t) };
}

export function isBookmarked(
  progress: ProgressMap,
  catalogId: string,
  questionId: string,
): boolean {
  return progressEntry(progress, catalogId, questionId).bookmark?.on === true;
}

// Stars or un-stars a question in the given map (the caller saves). An un-star keeps the entry with on: false and
// its time, so that a later merge does not bring the star back from an older backup.
export function setBookmark(
  progress: ProgressMap,
  catalogId: string,
  questionId: string,
  on: boolean,
  now: number = Date.now(),
): void {
  const entry = progressEntry(progress, catalogId, questionId);
  entry.bookmark = { on, t: now };
  progress[progressKey(catalogId, questionId)] = entry;
}

/* Answer history */
function isValidHistoryEntry(entry: unknown): entry is HistoryEntry {
  return (
    isPlainObject(entry) &&
    typeof entry.catalogId === "string" &&
    typeof entry.questionId === "string" &&
    typeof entry.domain === "string" &&
    typeof entry.correct === "boolean"
  );
}

export function loadHistory(): HistoryEntry[] {
  return readJson(KEY_HISTORY, isArray, []).filter(isValidHistoryEntry);
}

export function saveHistory(history: HistoryEntry[]): boolean {
  return writeJson(KEY_HISTORY, history.slice(-CONFIG.HISTORY_LIMIT));
}

/* Finished rounds */
function isValidRoundRecord(entry: unknown): entry is RoundRecord {
  return (
    isPlainObject(entry) &&
    typeof entry.catalogId === "string" &&
    Number.isFinite(entry.length) &&
    Number.isFinite(entry.correct) &&
    Number.isFinite(entry.percent)
  );
}

export function loadRounds(): RoundRecord[] {
  return readJson(KEY_ROUNDS, isArray, []).filter(isValidRoundRecord);
}

export function saveRounds(rounds: RoundRecord[]): boolean {
  return writeJson(KEY_ROUNDS, rounds.slice(-CONFIG.ROUNDS_LIMIT));
}

/* Running exam: answers, marks and the end time, so a reload keeps the exam alive */
export function saveExam(catalogId: string, exam: SavedExam): boolean {
  const exams = readJson(KEY_EXAMS, isPlainObject, {});
  exams[catalogId] = exam;
  return writeJson(KEY_EXAMS, exams);
}

export function loadExam(catalogId: string): unknown {
  return readJson(KEY_EXAMS, isPlainObject, {})[catalogId] ?? null;
}

export function clearExam(catalogId: string): void {
  const exams = readJson(KEY_EXAMS, isPlainObject, {});
  delete exams[catalogId];
  writeJson(KEY_EXAMS, exams);
}

/* Finished exams */
function isValidExamResult(entry: unknown): entry is ExamResult {
  return (
    isPlainObject(entry) &&
    typeof entry.catalogId === "string" &&
    Number.isFinite(entry.total) &&
    Number.isFinite(entry.correct) &&
    Number.isFinite(entry.percent) &&
    isPlainObject(entry.perDomain)
  );
}

export function loadExamResults(): ExamResult[] {
  return readJson(KEY_EXAM_RESULTS, isArray, []).filter(isValidExamResult);
}

export function saveExamResults(results: ExamResult[]): boolean {
  return writeJson(KEY_EXAM_RESULTS, results.slice(-EXAM.RESULTS_LIMIT));
}

/* Last diagnostic result per catalog id. Only the latest is kept, so it can be looked at again.
   cleanDiagnostic returns a rebuilt entry from known fields, or null (also used when a backup is read). */
export function cleanDiagnostic(entry: unknown): DiagnosticEntry | null {
  if (
    !isPlainObject(entry) ||
    typeof entry.t !== "number" ||
    !Number.isFinite(entry.t) ||
    entry.t <= 0 ||
    !isPlainObject(entry.perDomain)
  ) {
    return null;
  }
  const perDomain: DiagnosticEntry["perDomain"] = {};
  for (const domain of DOMAINS) {
    const item = entry.perDomain[domain];
    if (
      isPlainObject(item) &&
      Number.isInteger(item.correct) &&
      Number.isInteger(item.wrong) &&
      (item.correct as number) >= 0 &&
      (item.wrong as number) >= 0 &&
      (item.correct as number) + (item.wrong as number) <= MAX_DIAGNOSTIC_ANSWERS_PER_DOMAIN
    ) {
      perDomain[domain] = { correct: item.correct as number, wrong: item.wrong as number };
    }
  }
  if (Object.keys(perDomain).length === 0) return null;
  return { t: entry.t, perDomain };
}

export function loadDiagnostics(): Record<string, DiagnosticEntry> {
  const stored = readJson(KEY_DIAGNOSTIC, isPlainObject, {});
  const clean: Record<string, DiagnosticEntry> = {};
  for (const [id, raw] of Object.entries(stored)) {
    const entry = cleanDiagnostic(raw);
    if (isImportId(id) && entry) clean[id] = entry;
  }
  return clean;
}

export function saveDiagnostics(diagnostics: Record<string, DiagnosticEntry>): boolean {
  return writeJson(KEY_DIAGNOSTIC, diagnostics);
}

/* Practice checklist of the study notes: { exerciseId: timeTicked }. Only well-formed entries are kept. */
export function loadPractice(): Record<string, number> {
  const stored = readJson(KEY_PRACTICE, isPlainObject, {});
  const clean: Record<string, number> = {};
  for (const [id, time] of Object.entries(stored)) {
    if (PRACTICE_ID_PATTERN.test(id) && typeof time === "number" && Number.isFinite(time)) {
      clean[id] = time;
    }
  }
  return clean;
}

export function setPracticeDone(id: string, isDone: boolean): boolean {
  const practice = loadPractice();
  if (isDone) practice[id] = Date.now();
  else delete practice[id];
  return writeJson(KEY_PRACTICE, practice);
}

/* Reported questions: kept separately from progress, so "Reset progress" does not remove them */
function isValidFlag(flag: unknown): flag is FlagEntry {
  return (
    isPlainObject(flag) &&
    typeof flag.catalogId === "string" &&
    typeof flag.questionId === "string" &&
    Number.isFinite(flag.t)
  );
}

export function loadFlags(): Record<string, FlagEntry> {
  const stored = readJson(KEY_FLAGS, isPlainObject, {});
  const flags: Record<string, FlagEntry> = {};
  for (const [key, flag] of Object.entries(stored)) {
    if (isValidFlag(flag)) flags[key] = flag;
  }
  return flags;
}

export function flagFor(catalogId: string, questionId: string): FlagEntry | null {
  return loadFlags()[progressKey(catalogId, questionId)] ?? null;
}

export function saveFlags(flags: Record<string, FlagEntry>): boolean {
  return writeJson(KEY_FLAGS, flags);
}

export function saveFlag(catalogId: string, questionId: string, note: string): boolean {
  const flags = loadFlags();
  flags[progressKey(catalogId, questionId)] = { catalogId, questionId, note, t: Date.now() };
  return writeJson(KEY_FLAGS, flags);
}

export function removeFlag(catalogId: string, questionId: string): void {
  const flags = loadFlags();
  delete flags[progressKey(catalogId, questionId)];
  writeJson(KEY_FLAGS, flags);
}

/* Settings */
function isOneOf<T extends string>(allowed: readonly T[], value: unknown): value is T {
  return allowed.includes(value as T);
}

// A phone or tablet: the main pointer is a finger and nothing hovers. Same condition as the keyboard hint in CSS, inverted.
const TOUCH_QUERY = "(hover: none) and (pointer: coarse)";

export function isTouchDevice(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(TOUCH_QUERY).matches;
}

export function loadSettings(): Settings {
  const settings = readJson(KEY_SETTINGS, isPlainObject, {});
  const length = settings.length as number;
  const examMode = settings.examMode as Settings["examMode"];
  return {
    length: CONFIG.ROUND_LENGTHS.includes(length as never) ? length : CONFIG.DEFAULT_ROUND_LENGTH,
    domain: typeof settings.domain === "string" ? settings.domain : "all",
    // A saved choice wins. Without one a touch screen starts with "check before answering", because a thumb on a
    // scrolling page easily taps an answer that then counts at once.
    checkFirst: typeof settings.checkFirst === "boolean" ? settings.checkFirst : isTouchDevice(),
    examMode: EXAM_MODES.includes(examMode) ? examMode : "timed",
    shortcuts: settings.shortcuts !== false, // single-key shortcuts (A-F, 1-4) on question screens
    repeat: isPlainObject(settings.repeat) ? (settings.repeat as Record<string, boolean>) : {},
    examDate: isValidDateString(settings.examDate) ? settings.examDate : null,
    repeatDefault:
      typeof settings.repeatDefault === "boolean"
        ? settings.repeatDefault
        : CONFIG.REPEAT_WRONG_DEFAULT,
    newQuestionShare: isOneOf(NEW_QUESTION_SHARE_CHOICES, settings.newQuestionShare)
      ? settings.newQuestionShare
      : "balanced",
    fontSize: isOneOf(FONT_SIZES, settings.fontSize) ? settings.fontSize : "normal",
    reduceMotion: isOneOf(MOTION_SETTINGS, settings.reduceMotion)
      ? settings.reduceMotion
      : "device",
    backupReminder: settings.backupReminder !== false,
    notesDomain: isOneOf(DOMAINS, settings.notesDomain) ? settings.notesDomain : null,
  };
}

export function repeatWrongEnabled(settings: Settings, catalog: Pick<Catalog, "id">): boolean {
  const value = settings.repeat[catalog.id];
  return typeof value === "boolean" ? value : settings.repeatDefault;
}

export function saveSettings(settings: Settings): boolean {
  return writeJson(KEY_SETTINGS, settings);
}

/* Reset: removes progress, history, rounds and the paused round of one catalog.
   allCatalogs is needed because resetting a source catalog also resets the catalogs made from it. */
export function resetCatalogProgress(catalog: Catalog, allCatalogs: Catalog[]): void {
  const dataKey = dataId(catalog);
  const isDerived = Boolean(catalog.progressId);
  const questionIds = new Set(catalog.questions.map((question) => question.id));

  // Resetting a derived catalog only touches its own questions.
  const affectedIds = isDerived
    ? [catalog.id]
    : allCatalogs.filter((item) => dataId(item) === dataKey).map((item) => item.id);

  const progress = loadProgress();
  for (const key of Object.keys(progress)) {
    const belongs = isDerived
      ? catalog.questions.some((question) => key === progressKey(dataKey, question.id))
      : key.startsWith(`${dataKey}::`);
    if (belongs) delete progress[key];
  }
  saveProgress(progress);
  saveHistory(
    loadHistory().filter(
      (entry) =>
        !(entry.catalogId === dataKey && (!isDerived || questionIds.has(entry.questionId))),
    ),
  );
  saveRounds(loadRounds().filter((entry) => !affectedIds.includes(entry.catalogId)));
  saveExamResults(loadExamResults().filter((entry) => !affectedIds.includes(entry.catalogId)));
  const diagnostics = loadDiagnostics();
  for (const id of affectedIds) {
    clearRun(id);
    clearExam(id);
    delete diagnostics[id];
  }
  saveDiagnostics(diagnostics);
}

/* Storage overview and "Delete all data" */
const KEY_PREFIX = "ccarf.";

const STORAGE_AREAS: { label: string; keys: string[] }[] = [
  { label: "Progress", keys: [KEY_PROGRESS] },
  { label: "Answer history", keys: [KEY_HISTORY] },
  {
    label: "Rounds and exams",
    keys: [KEY_ROUNDS, KEY_RUNS, KEY_EXAMS, KEY_EXAM_RESULTS, KEY_DIAGNOSTIC],
  },
  { label: "Imported catalogs", keys: [KEY_IMPORTED] },
  {
    label: "Settings and notes",
    keys: [KEY_SETTINGS, KEY_THEME, KEY_BACKUP, KEY_PRACTICE, KEY_FLAGS],
  },
];

export interface StorageSummary {
  areas: { label: string; characters: number }[];
  totalCharacters: number;
  answers: number;
  rounds: number;
}

// Only reads. Returns null when the browser does not let the page read its storage.
export function storageSummary(): StorageSummary | null {
  try {
    const areas = STORAGE_AREAS.map(({ label, keys }) => ({
      label,
      characters: keys.reduce((sum, key) => sum + (localStorage.getItem(key)?.length ?? 0), 0),
    }));
    return {
      areas,
      totalCharacters: areas.reduce((sum, area) => sum + area.characters, 0),
      answers: loadHistory().length,
      rounds: loadRounds().length,
    };
  } catch {
    return null;
  }
}

// Removes every ccarf.* key except the id of this browser, and nothing else. Returns false when storage is blocked.
export function clearAllData(): boolean {
  try {
    const keys: string[] = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key?.startsWith(KEY_PREFIX) && key !== KEY_DEVICE) keys.push(key);
    }
    for (const key of keys) localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/* Imported catalogs. They are stored as given and checked again on every load by the import module,
   so damaged or edited data never reaches the app. */
export function loadImportedRaw(): Record<string, unknown> {
  return readJson(KEY_IMPORTED, isPlainObject, {});
}

// Returns false when the browser has no room left (about 5 MB per site).
export function saveImportedCatalog(catalog: Catalog): boolean {
  const stored = loadImportedRaw();
  const copy = JSON.parse(JSON.stringify(catalog)) as Partial<Catalog>;
  delete copy.imported;
  stored[catalog.id] = copy;
  return writeJson(KEY_IMPORTED, stored);
}

export function removeImportedCatalog(catalogId: string): void {
  const stored = loadImportedRaw();
  delete stored[catalogId];
  writeJson(KEY_IMPORTED, stored);
}

/* Backup info */
export function loadBackupInfo(): BackupInfo {
  const info = readJson(KEY_BACKUP, isPlainObject, {});
  return { lastExportAt: typeof info.lastExportAt === "string" ? info.lastExportAt : null };
}

export function saveBackupInfo(info: BackupInfo): boolean {
  return writeJson(KEY_BACKUP, info);
}

/* Theme */
// A saved choice wins; without one the system setting decides (kept in step with index.html)
export function systemPrefersDark(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

// The saved choice, or null when the learner picked "Device" (or nothing was ever saved)
export function loadSavedTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(KEY_THEME);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    /* fall through to the system setting */
  }
  return null;
}

// A saved choice wins, anything else (nothing, a broken value) follows the device
export function resolveTheme(saved: string | null, prefersDark: boolean): Theme {
  if (saved === "dark" || saved === "light") return saved;
  return prefersDark ? "dark" : "light";
}

export function loadTheme(): Theme {
  return resolveTheme(loadSavedTheme(), systemPrefersDark());
}

// "Device": forget the choice, the system setting decides again
export function clearTheme(): void {
  try {
    localStorage.removeItem(KEY_THEME);
  } catch {
    /* nothing was saved that could be kept */
  }
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(KEY_THEME, theme);
  } catch {
    /* the theme still applies for this visit */
  }
}
