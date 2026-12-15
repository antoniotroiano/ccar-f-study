import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  KEY_DEVICE,
  KEY_FLAGS,
  KEY_IMPORTED,
  KEY_ROUNDS,
  clearAllData,
  isGlossaryKey,
  storageSummary,
  KEY_HISTORY,
  KEY_PROGRESS,
  KEY_SETTINGS,
  LEGACY_DEVICE,
  cleanDiagnostic,
  cleanProgressEntry,
  isBookmarked,
  setBookmark,
  isTouchDevice,
  clearRun,
  countAnswer,
  dataId,
  loadDiagnostics,
  loadHistory,
  loadPractice,
  loadProgress,
  loadRun,
  loadSettings,
  clearTheme,
  KEY_THEME,
  loadSavedTheme,
  loadTheme,
  resolveTheme,
  progressKey,
  removeFlag,
  repeatWrongEnabled,
  resetCatalogProgress,
  restoreKeys,
  saveFlag,
  flagFor,
  saveHistory,
  saveProgress,
  saveRun,
  saveSettings,
  saveTheme,
  setPracticeDone,
  snapshotKeys,
  writeJson,
} from "./storage";
import type { Catalog, HistoryEntry, SavedRound } from "./types";

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

function catalog(id: string, questionIds: string[], progressId?: string): Catalog {
  return {
    id,
    title: id,
    description: "",
    progressId,
    questions: questionIds.map((questionId) => ({
      id: questionId,
      domain: "D1",
      question: "?",
      options: ["a", "b"],
      correct: [0],
      optionExplanations: ["", ""],
      docs: [],
    })),
  };
}

function historyEntry(catalogId: string, questionId: string): HistoryEntry {
  return { t: 1, catalogId, questionId, domain: "D1", correct: true, mode: "learn" };
}

describe("readers with damaged data", () => {
  it("fall back to empty values when the stored JSON is broken", () => {
    localStorage.setItem(KEY_PROGRESS, "{not json");
    localStorage.setItem(KEY_HISTORY, "{}");
    expect(loadProgress()).toEqual({});
    expect(loadHistory()).toEqual([]);
  });

  it("drop history entries with missing fields", () => {
    localStorage.setItem(
      KEY_HISTORY,
      JSON.stringify([historyEntry("c", "q1"), { catalogId: "c" }, null]),
    );
    expect(loadHistory()).toHaveLength(1);
  });
});

describe("writeJson", () => {
  it("returns false when the browser refuses to store", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(writeJson("k", { a: 1 })).toBe(false);
  });
});

describe("saveHistory", () => {
  it("keeps only the newest entries up to the limit", () => {
    const many = Array.from({ length: 1005 }, (_, index) => historyEntry("c", `q${index}`));
    saveHistory(many);
    const stored = loadHistory();
    expect(stored).toHaveLength(1000);
    expect(stored[0]?.questionId).toBe("q5");
  });
});

describe("paused rounds", () => {
  const run = { catalogId: "c1", currentIndex: 2 } as SavedRound;

  it("saves, loads and clears one run per catalog", () => {
    saveRun("c1", run);
    saveRun("c2", { ...run, catalogId: "c2" });
    expect(loadRun("c1")).toEqual(run);
    clearRun("c1");
    expect(loadRun("c1")).toBeNull();
    expect(loadRun("c2")).not.toBeNull();
  });
});

describe("dataId and progressKey", () => {
  it("uses progressId when a catalog shares progress with another", () => {
    expect(dataId({ id: "d1", progressId: "core" })).toBe("core");
    expect(dataId({ id: "core" })).toBe("core");
    expect(progressKey("core", "q1")).toBe("core::q1");
  });
});

describe("cleanProgressEntry", () => {
  it("moves old counters without device into the legacy bucket", () => {
    const entry = cleanProgressEntry({ box: 3, right: 4, wrong: 1, last: 99 });
    expect(entry.byDevice).toEqual({ [LEGACY_DEVICE]: { right: 4, wrong: 1 } });
    expect(entry).toMatchObject({ box: 3, right: 4, wrong: 1, last: 99 });
  });

  it("sums the devices and ignores invalid device ids", () => {
    const entry = cleanProgressEntry({
      byDevice: { abcdefgh12: { right: 2, wrong: 1 }, "bad id!": { right: 9, wrong: 9 } },
    });
    expect(entry.right).toBe(2);
    expect(entry.wrong).toBe(1);
    expect(Object.keys(entry.byDevice)).toEqual(["abcdefgh12"]);
  });

  it("limits the box to the maximum and replaces junk with zero", () => {
    expect(cleanProgressEntry({ box: 99 }).box).toBe(5);
    expect(cleanProgressEntry({ box: -2, right: "x", wrong: 1.5, last: null })).toMatchObject({
      box: 0,
      right: 0,
      wrong: 0,
      last: 0,
    });
    expect(cleanProgressEntry("text").byDevice).toEqual({});
  });
});

describe("countAnswer", () => {
  it("counts for this device and keeps the totals in sync", () => {
    const entry = cleanProgressEntry({ right: 2, wrong: 1 });
    countAnswer(entry, true);
    countAnswer(entry, false);
    expect(entry.right).toBe(3);
    expect(entry.wrong).toBe(2);
    expect(entry.byDevice[LEGACY_DEVICE]).toEqual({ right: 2, wrong: 1 });
  });
});

describe("device id", () => {
  it("is created once and reused after a reload", async () => {
    vi.resetModules();
    const first = await import("./storage");
    const id = first.deviceId();
    expect(id).toMatch(/^[a-z0-9]{16}$/);
    expect(localStorage.getItem(KEY_DEVICE)).toBe(id);

    vi.resetModules();
    const second = await import("./storage");
    expect(second.deviceId()).toBe(id);
  });

  it("stays in memory when storage is blocked", async () => {
    vi.resetModules();
    const fresh = await import("./storage");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const id = fresh.deviceId();
    expect(id).toMatch(/^[a-z0-9]{16}$/);
    expect(fresh.deviceId()).toBe(id);
  });
});

describe("diagnostics", () => {
  it("rebuilds an entry from known fields", () => {
    const entry = cleanDiagnostic({
      t: 5,
      extra: "x",
      perDomain: { D1: { correct: 2, wrong: 1, more: 1 }, D9: { correct: 1, wrong: 1 } },
    });
    expect(entry).toEqual({ t: 5, perDomain: { D1: { correct: 2, wrong: 1 } } });
  });

  it("rejects entries without time or without any valid domain", () => {
    expect(cleanDiagnostic({ t: 0, perDomain: { D1: { correct: 1, wrong: 0 } } })).toBeNull();
    expect(cleanDiagnostic({ t: 1, perDomain: { D1: { correct: -1, wrong: 0 } } })).toBeNull();
    expect(cleanDiagnostic({ t: 1, perDomain: {} })).toBeNull();
    expect(cleanDiagnostic(null)).toBeNull();
  });

  it("loadDiagnostics skips entries stored under a bad catalog id", () => {
    const good = { t: 1, perDomain: { D2: { correct: 1, wrong: 1 } } };
    localStorage.setItem("ccarf.diagnostic.v1", JSON.stringify({ core: good, "bad id": good }));
    expect(Object.keys(loadDiagnostics())).toEqual(["core"]);
  });
});

describe("practice checklist", () => {
  it("ticks and unticks an exercise", () => {
    setPracticeDone("d1-a", true);
    expect(Object.keys(loadPractice())).toEqual(["d1-a"]);
    setPracticeDone("d1-a", false);
    expect(loadPractice()).toEqual({});
  });

  it("ignores stored entries with a bad id or time", () => {
    localStorage.setItem("ccarf.practice.v1", JSON.stringify({ "Bad Id": 1, ok: "no", fine: 5 }));
    expect(loadPractice()).toEqual({ fine: 5 });
  });
});

describe("flags", () => {
  it("saves a note, finds it again and removes it", () => {
    saveFlag("core", "q1", "looks wrong");
    expect(flagFor("core", "q1")?.note).toBe("looks wrong");
    removeFlag("core", "q1");
    expect(flagFor("core", "q1")).toBeNull();
  });
});

describe("check before answering by device", () => {
  const originalMatchMedia = window.matchMedia;
  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  function setTouch(isTouch: boolean) {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: isTouch && query === "(hover: none) and (pointer: coarse)",
    })) as unknown as typeof window.matchMedia;
  }

  it("is on by default on a touch screen", () => {
    setTouch(true);
    expect(loadSettings().checkFirst).toBe(true);
  });

  it("is off by default with a mouse", () => {
    setTouch(false);
    expect(loadSettings().checkFirst).toBe(false);
  });

  it("keeps a saved choice of off on a touch screen", () => {
    setTouch(true);
    localStorage.setItem(KEY_SETTINGS, JSON.stringify({ checkFirst: false }));
    expect(loadSettings().checkFirst).toBe(false);
  });

  it("keeps a saved choice of on with a mouse", () => {
    setTouch(false);
    localStorage.setItem(KEY_SETTINGS, JSON.stringify({ checkFirst: true }));
    expect(loadSettings().checkFirst).toBe(true);
  });

  it("is off without matchMedia", () => {
    window.matchMedia = undefined as unknown as typeof window.matchMedia;
    expect(loadSettings().checkFirst).toBe(false);
    expect(isTouchDevice()).toBe(false);
  });

  it("treats an invalid saved value like no choice", () => {
    setTouch(true);
    localStorage.setItem(KEY_SETTINGS, JSON.stringify({ checkFirst: "yes" }));
    expect(loadSettings().checkFirst).toBe(true);
  });
});

describe("settings", () => {
  it("returns defaults for empty or invalid storage", () => {
    localStorage.setItem(
      KEY_SETTINGS,
      JSON.stringify({ length: 7, examMode: "x", examDate: "2026-02-31" }),
    );
    expect(loadSettings()).toEqual({
      length: 10,
      domain: "all",
      checkFirst: false,
      examMode: "timed",
      shortcuts: true,
      repeat: {},
      examDate: null,
      repeatDefault: false,
      newQuestionShare: "balanced",
      fontSize: "normal",
      reduceMotion: "device",
      backupReminder: true,
      notesDomain: null,
    });
  });

  it("fills the fields of an older save with defaults", () => {
    // as written by 0.4.0: none of the newer fields exist
    localStorage.setItem(
      KEY_SETTINGS,
      JSON.stringify({ length: 15, checkFirst: true, repeat: { core: true } }),
    );
    expect(loadSettings()).toMatchObject({
      length: 15,
      checkFirst: true,
      repeatDefault: false,
      newQuestionShare: "balanced",
      fontSize: "normal",
      reduceMotion: "device",
    });
  });

  it("replaces invalid values of the newer fields with defaults", () => {
    localStorage.setItem(
      KEY_SETTINGS,
      JSON.stringify({
        repeatDefault: "yes",
        newQuestionShare: "all",
        fontSize: "huge",
        reduceMotion: "off",
        backupReminder: "no",
        notesDomain: "D9",
      }),
    );
    expect(loadSettings()).toMatchObject({
      repeatDefault: false,
      newQuestionShare: "balanced",
      fontSize: "normal",
      reduceMotion: "device",
      backupReminder: true,
      notesDomain: null,
    });
  });

  it("keeps the backup reminder switched off", () => {
    localStorage.setItem(KEY_SETTINGS, JSON.stringify({ backupReminder: false }));
    expect(loadSettings().backupReminder).toBe(false);
  });

  it("keeps valid saved values", () => {
    saveSettings({
      length: 15,
      domain: "D2",
      checkFirst: true,
      examMode: "review",
      shortcuts: false,
      repeat: { core: true },
      examDate: "2027-01-15",
      repeatDefault: true,
      newQuestionShare: "many",
      fontSize: "large",
      reduceMotion: "on",
      backupReminder: false,
      notesDomain: "D4",
    });
    const settings = loadSettings();
    expect(settings).toMatchObject({
      length: 15,
      domain: "D2",
      checkFirst: true,
      examMode: "review",
      repeatDefault: true,
      newQuestionShare: "many",
      fontSize: "large",
      reduceMotion: "on",
      notesDomain: "D4",
    });
    expect(settings.shortcuts).toBe(false);
    expect(repeatWrongEnabled(settings, { id: "core" })).toBe(true);
    expect(repeatWrongEnabled(settings, { id: "other" })).toBe(true); // the default applies
  });

  it("lets an own choice per catalog win over the default, both ways", () => {
    const base = loadSettings();
    const on = { ...base, repeatDefault: true, repeat: { core: false } };
    const off = { ...base, repeatDefault: false, repeat: { core: true } };
    expect(repeatWrongEnabled(on, { id: "core" })).toBe(false);
    expect(repeatWrongEnabled(off, { id: "core" })).toBe(true);
    expect(repeatWrongEnabled(on, { id: "other" })).toBe(true);
    expect(repeatWrongEnabled(off, { id: "other" })).toBe(false);
  });
});

describe("bookmarks", () => {
  it("is not starred for old data and for a damaged field", () => {
    expect(cleanProgressEntry({ box: 2 })).not.toHaveProperty("bookmark");
    expect(cleanProgressEntry({ bookmark: "yes" })).not.toHaveProperty("bookmark");
    expect(cleanProgressEntry({ bookmark: { on: 1, t: 5 } })).not.toHaveProperty("bookmark");
    expect(cleanProgressEntry({ bookmark: { on: true, t: -3 } }).bookmark).toEqual({
      on: true,
      t: 0,
    });
  });

  it("keeps a valid star through cleaning", () => {
    expect(cleanProgressEntry({ bookmark: { on: true, t: 42 } }).bookmark).toEqual({
      on: true,
      t: 42,
    });
  });

  it("stars, un-stars and stars again, and keeps the counters", () => {
    const progress = { "core::q1": cleanProgressEntry({ box: 3, right: 2, last: 9 }) };
    setBookmark(progress, "core", "q1", true, 100);
    expect(isBookmarked(progress, "core", "q1")).toBe(true);
    setBookmark(progress, "core", "q1", false, 200);
    expect(isBookmarked(progress, "core", "q1")).toBe(false);
    expect(progress["core::q1"]?.bookmark).toEqual({ on: false, t: 200 });
    setBookmark(progress, "core", "q1", true, 300);
    expect(progress["core::q1"]).toMatchObject({
      box: 3,
      right: 2,
      last: 9,
      bookmark: { on: true, t: 300 },
    });
  });

  it("makes an entry for a question never answered, with box 0 and last 0", () => {
    const progress = {};
    setBookmark(progress, "core", "q9", true, 5);
    expect(progress).toMatchObject({ "core::q9": { box: 0, right: 0, wrong: 0, last: 0 } });
  });
});

describe("resetCatalogProgress", () => {
  function seed() {
    saveProgress({
      "core::q1": cleanProgressEntry({ box: 2, right: 1 }),
      "core::q2": cleanProgressEntry({ box: 3, right: 1 }),
      "other::q1": cleanProgressEntry({ box: 1, wrong: 1 }),
    });
    saveHistory([
      historyEntry("core", "q1"),
      historyEntry("core", "q2"),
      historyEntry("other", "q1"),
    ]);
  }

  it("resets a source catalog and every catalog made from it, not unrelated ones", () => {
    seed();
    const core = catalog("core", ["q1", "q2"]);
    const domain = catalog("core-d1", ["q1"], "core");
    resetCatalogProgress(core, [core, domain, catalog("other", ["q1"])]);
    expect(Object.keys(loadProgress())).toEqual(["other::q1"]);
    expect(loadHistory().map((entry) => entry.catalogId)).toEqual(["other"]);
  });

  it("leaves the glossary progress alone", () => {
    saveProgress({
      "core::q1": cleanProgressEntry({ box: 2 }),
      "glossary::gl-d1-001": cleanProgressEntry({ box: 3 }),
    });
    const core = catalog("core", ["q1"]);
    resetCatalogProgress(core, [core]);
    expect(Object.keys(loadProgress())).toEqual(["glossary::gl-d1-001"]);
  });

  it("removes the stars with the progress", () => {
    const progress = { "core::q1": cleanProgressEntry({ bookmark: { on: true, t: 3 } }) };
    saveProgress(progress);
    const core = catalog("core", ["q1"]);
    resetCatalogProgress(core, [core]);
    expect(loadProgress()).toEqual({});
  });

  it("resets only its own questions for a derived catalog", () => {
    seed();
    const core = catalog("core", ["q1", "q2"]);
    const domain = catalog("core-d1", ["q1"], "core");
    resetCatalogProgress(domain, [core, domain]);
    expect(Object.keys(loadProgress()).sort()).toEqual(["core::q2", "other::q1"]);
    expect(
      loadHistory()
        .map((entry) => entry.questionId)
        .sort(),
    ).toEqual(["q1", "q2"]);
  });

  it("removes the paused round of the reset catalog", () => {
    const core = catalog("core", ["q1"]);
    saveRun("core", { catalogId: "core" } as SavedRound);
    resetCatalogProgress(core, [core]);
    expect(loadRun("core")).toBeNull();
  });
});

describe("theme", () => {
  it("defaults to light and remembers dark", () => {
    expect(loadTheme()).toBe("light");
    saveTheme("dark");
    expect(loadTheme()).toBe("dark");
  });

  function setSystemDark(isDark: boolean) {
    window.matchMedia = vi
      .fn()
      .mockReturnValue({ matches: isDark }) as unknown as typeof window.matchMedia;
  }

  it("follows a dark system when nothing is saved", () => {
    setSystemDark(true);
    expect(loadTheme()).toBe("dark");
  });

  it("follows a light system when nothing is saved", () => {
    setSystemDark(false);
    expect(loadTheme()).toBe("light");
  });

  it("prefers the saved choice over the system", () => {
    setSystemDark(true);
    saveTheme("light");
    expect(loadTheme()).toBe("light");
  });

  it("falls back to light without matchMedia", () => {
    window.matchMedia = undefined as unknown as typeof window.matchMedia;
    expect(loadTheme()).toBe("light");
  });

  it("clearTheme removes the key so the device decides again", () => {
    setSystemDark(true);
    saveTheme("light");
    expect(loadSavedTheme()).toBe("light");
    clearTheme();
    expect(localStorage.getItem(KEY_THEME)).toBeNull();
    expect(loadSavedTheme()).toBeNull();
    expect(loadTheme()).toBe("dark");
    clearTheme(); // a second time is harmless
  });
});

describe("resolveTheme", () => {
  it("lets a saved value win over the device", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("follows the device without a saved value", () => {
    expect(resolveTheme(null, true)).toBe("dark");
    expect(resolveTheme(null, false)).toBe("light");
  });

  it("treats a broken saved value like none", () => {
    expect(resolveTheme("blue", true)).toBe("dark");
    expect(resolveTheme("", false)).toBe("light");
  });
});

describe("snapshotKeys and restoreKeys", () => {
  it("restores changed and removed keys, and removes keys that did not exist", () => {
    localStorage.setItem("a", "1");
    const snapshot = snapshotKeys(["a", "b"]);
    localStorage.setItem("a", "2");
    localStorage.setItem("b", "new");
    restoreKeys(snapshot);
    expect(localStorage.getItem("a")).toBe("1");
    expect(localStorage.getItem("b")).toBeNull();
  });
});

describe("storage overview", () => {
  it("is empty without stored data", () => {
    const summary = storageSummary();
    expect(summary).toMatchObject({ totalCharacters: 0, answers: 0, rounds: 0 });
    expect(summary?.areas.every((area) => area.characters === 0)).toBe(true);
  });

  it("counts the characters per area and the kept answers and rounds", () => {
    localStorage.setItem(KEY_PROGRESS, "x".repeat(100));
    localStorage.setItem(KEY_IMPORTED, "y".repeat(50));
    localStorage.setItem(KEY_ROUNDS, JSON.stringify([]));
    const summary = storageSummary();
    expect(summary?.areas.find((area) => area.label === "Progress")?.characters).toBe(100);
    expect(summary?.areas.find((area) => area.label === "Imported catalogs")?.characters).toBe(50);
    expect(summary?.totalCharacters).toBe(100 + 50 + 2);
  });

  it("returns null when the browser blocks reading", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(storageSummary()).toBeNull();
  });
});

describe("isGlossaryKey", () => {
  it("tells glossary keys from question keys", () => {
    expect(isGlossaryKey("glossary::gl-d1-001")).toBe(true);
    expect(isGlossaryKey("core::q1")).toBe(false);
    expect(isGlossaryKey("glossary-extra::q1")).toBe(false);
  });
});

describe("clearAllData", () => {
  it("removes every ccarf key but keeps the device id and foreign keys", () => {
    localStorage.setItem(KEY_PROGRESS, "{}");
    localStorage.setItem(KEY_FLAGS, "{}");
    localStorage.setItem(KEY_DEVICE, "abcdefgh12345678");
    localStorage.setItem("other.app", "keep");
    expect(clearAllData()).toBe(true);
    expect(localStorage.getItem(KEY_PROGRESS)).toBeNull();
    expect(localStorage.getItem(KEY_FLAGS)).toBeNull();
    expect(localStorage.getItem(KEY_DEVICE)).toBe("abcdefgh12345678");
    expect(localStorage.getItem("other.app")).toBe("keep");
  });

  it("removes the glossary progress with the rest of the progress", () => {
    saveProgress({ "glossary::gl-d1-001": cleanProgressEntry({ box: 3 }) });
    expect(clearAllData()).toBe(true);
    expect(loadProgress()).toEqual({});
  });

  it("is harmless to run twice", () => {
    localStorage.setItem(KEY_PROGRESS, "{}");
    expect(clearAllData()).toBe(true);
    expect(clearAllData()).toBe(true);
    expect(localStorage.getItem(KEY_PROGRESS)).toBeNull();
  });

  it("returns false when the browser blocks storage", () => {
    localStorage.setItem(KEY_PROGRESS, "{}");
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(clearAllData()).toBe(false);
  });
});
