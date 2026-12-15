import { beforeEach, describe, expect, it, vi } from "vitest";
import { BACKUP_MAX_BYTES, parseBackup } from "./backup";
import { catalogTemplateText } from "./catalog-template";
import { IMPORT_LIMITS } from "./catalog-import";
import {
  backupFileName,
  backupFileTooLarge,
  catalogFileTooLarge,
  checkBackupText,
  checkCatalogText,
  chooseExamDate,
  exportBackup,
  importCatalog,
  removeImported,
  removeQuestion,
  restoreBackup,
  backupReminderText,
  backupStatusText,
  deleteAllData,
  resetConfirmLabel,
  resetQuestion,
} from "./more-flow";
import {
  KEY_PROGRESS,
  KEY_IMPORTED,
  loadBackupInfo,
  loadImportedRaw,
  countAnswer,
  loadProgress,
  progressEntry,
  saveProgress,
} from "./storage";
import { makeCatalog, makeQuestion } from "./test-helpers";

// one right answer stored for a question of a catalog
function storeAnswer(catalogId: string, questionId: string): void {
  const progress = loadProgress();
  const entry = progressEntry(progress, catalogId, questionId);
  entry.box = 2;
  entry.last = 1;
  countAnswer(entry, true);
  progress[`${catalogId}::${questionId}`] = entry;
  saveProgress(progress);
}

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

const NOW = new Date(2026, 11, 13, 12).getTime();
const BUILT_IN = makeCatalog([makeQuestion("b-1")], { id: "core", title: "Core" });

function templateWith(id: string): string {
  return JSON.stringify({
    ...JSON.parse(catalogTemplateText()),
    id,
    questions: JSON.parse(catalogTemplateText()).questions.map(
      (question: { id: string }, index: number) => ({
        ...question,
        id: `${id}-00${index + 1}`,
      }),
    ),
  });
}

describe("catalog import", () => {
  it("refuses a file above the size limit and accepts one at the limit", () => {
    expect(catalogFileTooLarge("a.json", IMPORT_LIMITS.MAX_FILE_BYTES + 1)?.title).toBe(
      '"a.json" is too large',
    );
    expect(catalogFileTooLarge("a.json", IMPORT_LIMITS.MAX_FILE_BYTES)).toBeNull();
  });

  it("names a file that is not JSON", () => {
    const check = checkCatalogText("a.json", "{not json", [BUILT_IN]);
    expect("report" in check && check.report.errors[0]).toMatch(/not valid JSON/);
  });

  it("names the problems of a catalog that fails the check", () => {
    const check = checkCatalogText("a.json", JSON.stringify({ id: "x" }), [BUILT_IN]);
    expect("report" in check && check.report.title).toBe('"a.json" has problems');
    expect("report" in check && check.report.errors.length).toBeGreaterThan(0);
  });

  it("refuses the id of a built-in catalog", () => {
    const check = checkCatalogText("a.json", templateWith("core"), [BUILT_IN]);
    expect("report" in check).toBe(true);
  });

  it("accepts the template and saves the catalog as imported", () => {
    const check = checkCatalogText("a.json", templateWith("mine"), [BUILT_IN]);
    if (!("catalog" in check)) throw new Error("expected a catalog");
    expect(check.isReplacing).toBe(false);
    const result = importCatalog("a.json", check, [BUILT_IN]);
    expect(result.catalogs.map((catalog) => catalog.id)).toEqual(["core", "mine"]);
    expect(result.catalogs[1]?.imported).toBe(true);
    expect(result.report.title).toBe('Imported "My questions" (2 questions)');
    expect(Object.keys(loadImportedRaw())).toEqual(["mine"]);
  });

  it("marks an import of an existing id as a replacement and replaces it in place", () => {
    const first = checkCatalogText("a.json", templateWith("mine"), [BUILT_IN]);
    if (!("catalog" in first)) throw new Error("expected a catalog");
    const catalogs = importCatalog("a.json", first, [BUILT_IN]).catalogs;
    const second = checkCatalogText("a.json", templateWith("mine"), catalogs);
    if (!("catalog" in second)) throw new Error("expected a catalog");
    expect(second.isReplacing).toBe(true);
    expect(importCatalog("a.json", second, catalogs).catalogs).toHaveLength(2);
  });

  it("changes nothing when the browser has no room", () => {
    const check = checkCatalogText("a.json", templateWith("mine"), [BUILT_IN]);
    if (!("catalog" in check)) throw new Error("expected a catalog");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const result = importCatalog("a.json", check, [BUILT_IN]);
    expect(result.catalogs).toEqual([BUILT_IN]);
    expect(result.report.errors[0]).toMatch(/no storage space/);
  });

  it("removes an imported catalog with its progress", () => {
    const check = checkCatalogText("a.json", templateWith("mine"), [BUILT_IN]);
    if (!("catalog" in check)) throw new Error("expected a catalog");
    const catalogs = importCatalog("a.json", check, [BUILT_IN]).catalogs;
    storeAnswer("mine", "mine-001");
    storeAnswer("core", "b-1");

    const remaining = removeImported(catalogs[1]!, catalogs);
    expect(remaining).toEqual([BUILT_IN]);
    expect(loadImportedRaw()).toEqual({});
    expect(Object.keys(loadProgress())).toEqual(["core::b-1"]);
  });

  it("points to the backup in the remove question only while there is none", () => {
    const catalog = makeCatalog([], { title: "Mine" });
    expect(removeQuestion(catalog, false)).toContain("not exported a backup");
    expect(removeQuestion(catalog, true)).not.toContain("not exported a backup");
  });
});

describe("backup", () => {
  it("names the file after the day", () => {
    expect(backupFileName(Date.UTC(2026, 11, 13, 12))).toBe("ccarf-backup-2026-12-13.json");
  });

  it("exports a file that can be read again and stores the time of the export", () => {
    const { fileName, text } = exportBackup(NOW, "0.3.0");
    expect(fileName).toMatch(/^ccarf-backup-\d{4}-\d{2}-\d{2}\.json$/);
    expect("backup" in parseBackup(text)).toBe(true);
    expect(loadBackupInfo().lastExportAt).toBe(new Date(NOW).toISOString());
  });

  it("refuses a backup above the size limit", () => {
    expect(backupFileTooLarge("b.json", BACKUP_MAX_BYTES + 1)).not.toBeNull();
    expect(backupFileTooLarge("b.json", BACKUP_MAX_BYTES)).toBeNull();
  });

  it("names a file that is not a backup", () => {
    const check = checkBackupText("b.json", "nope");
    expect("report" in check && check.report.title).toBe('"b.json" could not be restored');
  });

  it("describes a backup before it is merged", () => {
    const { text } = exportBackup(NOW, "0.3.0");
    const check = checkBackupText("b.json", text);
    expect("question" in check && check.question).toMatch(/^Backup from .*:\n0 answers/);
  });

  it("merges a backup, adds its imported catalog and keeps the others", () => {
    const check = checkCatalogText("a.json", templateWith("mine"), [BUILT_IN]);
    if (!("catalog" in check)) throw new Error("expected a catalog");
    const withMine = importCatalog("a.json", check, [BUILT_IN]).catalogs;
    const { text } = exportBackup(NOW, "0.3.0");

    // a fresh browser: only the built-in catalog
    localStorage.clear();
    const parsed = checkBackupText("b.json", text);
    if (!("backup" in parsed)) throw new Error("expected a backup");
    const result = restoreBackup(parsed.backup, [BUILT_IN]);
    expect(result.catalogs.map((catalog) => catalog.id)).toEqual(["core", "mine"]);
    expect(result.catalogs[1]?.imported).toBe(true);
    expect(result.report.title).toBe("Backup restored");
    expect(result.report.warnings[0]).toMatch(/1 catalog\(s\) added/);
    expect(withMine).toHaveLength(2);
  });

  it("does not count the same backup twice", () => {
    storeAnswer("core", "b-1");
    const { text } = exportBackup(NOW, "0.3.0");
    const parsed = checkBackupText("b.json", text);
    if (!("backup" in parsed)) throw new Error("expected a backup");
    restoreBackup(parsed.backup, [BUILT_IN]);
    restoreBackup(parsed.backup, [BUILT_IN]);
    expect(loadProgress()["core::b-1"]?.right).toBe(1);
  });

  it("changes nothing and says so when the browser has no room", () => {
    const { text } = exportBackup(NOW, "0.3.0");
    const parsed = checkBackupText("b.json", text);
    if (!("backup" in parsed)) throw new Error("expected a backup");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const result = restoreBackup(parsed.backup, [BUILT_IN]);
    expect(result.catalogs).toEqual([BUILT_IN]);
    expect(result.report.title).toBe("Backup not restored");
    expect(result.report.errors[0]).toMatch(/Nothing was changed/);
  });
});

describe("exam date", () => {
  it("accepts today and a later day", () => {
    expect(chooseExamDate("2026-12-13", NOW)).toEqual({ date: "2026-12-13" });
    expect(chooseExamDate("2027-03-01", NOW)).toEqual({ date: "2027-03-01" });
  });

  it("refuses a day in the past", () => {
    expect(chooseExamDate("2026-12-12", NOW)).toEqual({
      error: "Pick today or a later day as your exam date.",
    });
  });

  it("refuses text that is no date", () => {
    expect(chooseExamDate("soon", NOW)).toHaveProperty("error");
    expect(chooseExamDate("2026-02-31", NOW)).toHaveProperty("error");
  });

  it("removes the date for an empty field", () => {
    expect(chooseExamDate("", NOW)).toEqual({ date: null });
  });
});

describe("reset and delete texts", () => {
  const catalog = makeCatalog([makeQuestion("q1")], { title: "Core" });

  it("names the catalog and warns without a backup", () => {
    const text = resetQuestion(catalog, false);
    expect(text).toContain('"Core"');
    expect(text).toContain("not exported a backup");
  });

  it("has no backup tip when a backup exists", () => {
    expect(resetQuestion(catalog, true)).not.toContain("backup");
  });
});

describe("deleteAllData", () => {
  it("clears the storage and returns the built-in catalogs with default settings", () => {
    const builtIn = makeCatalog([makeQuestion("q1")], { id: "core" });
    const imported = makeCatalog([makeQuestion("q2")], { id: "own", imported: true });
    localStorage.setItem(KEY_PROGRESS, "{}");
    localStorage.setItem(KEY_IMPORTED, "{}");
    const result = deleteAllData([builtIn, imported]);
    expect(result?.catalogs).toEqual([builtIn]);
    expect(result?.settings.length).toBe(10);
    expect(localStorage.getItem(KEY_PROGRESS)).toBeNull();
  });

  it("returns null when the storage is blocked", () => {
    localStorage.setItem(KEY_PROGRESS, "{}");
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(deleteAllData([])).toBeNull();
  });
});

describe("backupStatusText", () => {
  const now = Date.parse("2026-12-15T12:00:00Z");
  const hoursAgo = (hours: number) => new Date(now - hours * 3_600_000).toISOString();

  it("says there is no backup yet without a time", () => {
    expect(backupStatusText(null, now)).toBe("No backup yet");
  });

  it("treats an unreadable time like no backup", () => {
    expect(backupStatusText("garbage", now)).toBe("No backup yet");
  });

  it("says today for a backup a few hours old", () => {
    expect(backupStatusText(hoursAgo(3), now)).toBe("Last backup: today");
  });

  it("says today for a time slightly in the future (clock change)", () => {
    expect(backupStatusText(hoursAgo(-2), now)).toBe("Last backup: today");
  });

  it("says yesterday after one day", () => {
    expect(backupStatusText(hoursAgo(30), now)).toBe("Last backup: yesterday");
  });

  it("counts days for an older backup", () => {
    expect(backupStatusText(hoursAgo(24 * 3 + 1), now)).toBe("Last backup: 3 days ago");
  });
});

describe("backupReminderText", () => {
  const NOW = Date.UTC(2026, 11, 14);
  const DAY = 86_400_000;
  const base = { isEnabled: true, answerCount: 50, now: NOW };
  const daysAgo = (days: number) => new Date(NOW - days * DAY).toISOString();

  it("asks for a first backup when there is none", () => {
    expect(backupReminderText({ ...base, lastExportAt: null })).toBe("No backup yet");
  });

  it("stays quiet after a fresh backup", () => {
    expect(backupReminderText({ ...base, lastExportAt: daysAgo(3) })).toBeNull();
  });

  it("stays quiet at exactly 30 days", () => {
    expect(backupReminderText({ ...base, lastExportAt: daysAgo(30) })).toBeNull();
  });

  it("names the age of an older backup", () => {
    expect(backupReminderText({ ...base, lastExportAt: daysAgo(45) })).toBe(
      "Last backup 45 days ago",
    );
  });

  it("stays quiet with too few answers", () => {
    expect(backupReminderText({ ...base, answerCount: 19, lastExportAt: null })).toBeNull();
  });

  it("stays quiet when the reminder is off", () => {
    expect(backupReminderText({ ...base, isEnabled: false, lastExportAt: null })).toBeNull();
  });

  it("treats an invalid date like no backup", () => {
    expect(backupReminderText({ ...base, lastExportAt: "not a date" })).toBe("No backup yet");
  });
});

describe("resetConfirmLabel", () => {
  it("names the catalog on the button", () => {
    expect(resetConfirmLabel({ title: "Core" })).toBe("Reset Core");
  });

  it("keeps a title of the limit length whole", () => {
    const title = "a".repeat(24);
    expect(resetConfirmLabel({ title })).toBe(`Reset ${title}`);
  });

  it("cuts a longer title and marks the cut", () => {
    expect(resetConfirmLabel({ title: `${"a".repeat(24)} tail` })).toBe(`Reset ${"a".repeat(24)}…`);
  });

  it("does not leave a space before the cut mark", () => {
    expect(resetConfirmLabel({ title: `${"a".repeat(23)} bbbbbb` })).toBe(
      `Reset ${"a".repeat(23)}…`,
    );
  });
});
