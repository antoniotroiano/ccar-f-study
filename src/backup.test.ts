import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BACKUP_VERSION,
  buildBackup,
  mergeBackup,
  mergeProgressEntries,
  parseBackup,
  summarizeBackup,
  type ParsedBackup,
} from "./backup";
import { validateCatalogJson } from "./catalog-import";
import { CONFIG } from "./config";
import {
  KEY_HISTORY,
  KEY_PROGRESS,
  LEGACY_DEVICE,
  loadDiagnostics,
  loadExamResults,
  loadFlags,
  loadHistory,
  loadImportedRaw,
  loadPractice,
  loadProgress,
  loadRounds,
  saveDiagnostics,
  saveExamResults,
  saveFlags,
  saveHistory,
  saveImportedCatalog,
  saveProgress,
  saveRounds,
  writeJson,
} from "./storage";
import type { ExamResult, HistoryEntry, ProgressEntry } from "./types";

const NOW = Date.UTC(2026, 11, 13, 10, 0, 0);

function progress(box: number, last: number, byDevice: ProgressEntry["byDevice"]): ProgressEntry {
  const right = Object.values(byDevice).reduce((sum, item) => sum + item.right, 0);
  const wrong = Object.values(byDevice).reduce((sum, item) => sum + item.wrong, 0);
  return { box, last, right, wrong, byDevice };
}

function history(t: number, questionId = "q1", catalogId = "core"): HistoryEntry {
  return { t, catalogId, questionId, domain: "D1", correct: true, mode: "learn" };
}

function examResult(t: number): ExamResult {
  return {
    t,
    catalogId: "core",
    total: 60,
    correct: 45,
    percent: 75,
    perDomain: { D1: { correct: 12, total: 16 } },
    timedOut: false,
    mode: "timed",
    durationSeconds: 3000,
  };
}

function emptyBackup(overrides: Partial<ParsedBackup> = {}): ParsedBackup {
  return {
    exportedAt: null,
    progress: {},
    history: [],
    rounds: [],
    examResults: [],
    flags: {},
    practice: {},
    diagnostic: {},
    importedCatalogs: {},
    ...overrides,
  };
}

function backupText(data: Record<string, unknown>, extra: Record<string, unknown> = {}): string {
  return JSON.stringify({ format: "ccarf-backup", version: 1, data, ...extra });
}

function parsed(text: string): ParsedBackup {
  const result = parseBackup(text);
  if (!("backup" in result)) throw new Error(result.error);
  return result.backup;
}

function seedLocalData(): void {
  saveProgress({ "core::q1": progress(3, 100, { devicea1: { right: 2, wrong: 1 } }) });
  saveHistory([history(10), history(20, "q2")]);
  saveRounds([{ t: 30, catalogId: "core", length: 10, correct: 7, percent: 70 }]);
  saveExamResults([examResult(40)]);
  saveFlags({ "core::q1": { catalogId: "core", questionId: "q1", note: "odd", t: 50 } });
  writeJson("ccarf.practice.v1", { "ex-one": 60 });
  saveDiagnostics({ core: { t: 70, perDomain: { D1: { correct: 3, wrong: 1 } } } });
  const { catalog } = validateCatalogJson({
    id: "mine",
    title: "Mine",
    questions: [{ id: "a", domain: "D1", question: "Q?", options: ["x", "y"], correct: [0] }],
  });
  saveImportedCatalog(catalog!);
}

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("buildBackup", () => {
  it("writes format, version, time and app version", () => {
    const backup = buildBackup(NOW, "0.3.0");
    expect(backup).toMatchObject({
      format: "ccarf-backup",
      version: BACKUP_VERSION,
      exportedAt: "2026-12-13T10:00:00.000Z",
      appVersion: "0.3.0",
    });
  });

  it("contains an empty data set on a fresh browser", () => {
    expect(buildBackup(NOW, "0.3.0").data).toEqual({
      progress: {},
      history: [],
      rounds: [],
      examResults: [],
      flags: {},
      practice: {},
      diagnostic: {},
      importedCatalogs: {},
    });
  });

  it("leaves out paused rounds, exams and settings", () => {
    writeJson("ccarf.runs.v2", { core: {} });
    writeJson("ccarf.exams.v1", { core: {} });
    writeJson("ccarf.settings.v1", { length: 5 });
    expect(Object.keys(buildBackup(NOW, "0.3.0").data)).not.toContain("runs");
    expect(JSON.stringify(buildBackup(NOW, "0.3.0"))).not.toContain("length");
  });
});

describe("export and restore roundtrip", () => {
  it("restores everything into an empty browser", () => {
    seedLocalData();
    const text = JSON.stringify(buildBackup(NOW, "0.3.0"));
    const expected = {
      progress: loadProgress(),
      history: loadHistory(),
      rounds: loadRounds(),
      exams: loadExamResults(),
      flags: loadFlags(),
      practice: loadPractice(),
      diagnostic: loadDiagnostics(),
      imported: loadImportedRaw(),
    };
    localStorage.clear();

    const result = mergeBackup(parsed(text), [], []);

    expect(result.failed).toBe(false);
    expect(loadProgress()).toEqual(expected.progress);
    expect(loadHistory()).toEqual(expected.history);
    expect(loadRounds()).toEqual(expected.rounds);
    expect(loadExamResults()).toEqual(expected.exams);
    expect(loadFlags()).toEqual(expected.flags);
    expect(loadPractice()).toEqual(expected.practice);
    expect(loadDiagnostics()).toEqual(expected.diagnostic);
    expect(Object.keys(loadImportedRaw())).toEqual(["mine"]);
    expect(result).toMatchObject({
      questionsUpdated: 1,
      answersAdded: 2,
      roundsAdded: 1,
      examsAdded: 1,
      reportsAdded: 1,
    });
    expect(result.catalogsAdded.map((catalog) => catalog.id)).toEqual(["mine"]);
    expect(result.catalogsAdded[0]?.imported).toBe(true);
  });

  it("summarizes what a backup holds", () => {
    seedLocalData();
    expect(summarizeBackup(parsed(JSON.stringify(buildBackup(NOW, "0.3.0"))))).toEqual({
      answers: 2,
      questions: 1,
      terms: 0,
      rounds: 1,
      exams: 1,
      reports: 1,
      catalogs: 1,
    });
  });
});

describe("glossary progress in a backup", () => {
  const TERM_KEY = "glossary::gl-d1-001";

  it("counts glossary terms apart from questions in the summary", () => {
    const backup = emptyBackup({
      progress: {
        "core::q1": progress(2, 1, {}),
        [TERM_KEY]: progress(3, 1, {}),
        "glossary::gl-d2-001": progress(1, 1, {}),
      },
    });
    expect(summarizeBackup(backup)).toMatchObject({ questions: 1, terms: 2 });
  });

  it("restores glossary progress into an empty browser", () => {
    saveProgress({ [TERM_KEY]: progress(4, 7, { devicea1: { right: 3, wrong: 1 } }) });
    const text = JSON.stringify(buildBackup(NOW, "0.6.0"));
    const expected = loadProgress();
    localStorage.clear();

    mergeBackup(parsed(text), [], []);

    expect(loadProgress()).toEqual(expected);
  });

  it("keeps the box of the newer answer when two devices learned the same term", () => {
    saveProgress({ [TERM_KEY]: progress(2, 100, { devicea1: { right: 1, wrong: 0 } }) });
    const incoming = emptyBackup({
      progress: { [TERM_KEY]: progress(5, 200, { deviceb1: { right: 4, wrong: 0 } }) },
    });

    mergeBackup(incoming, [], []);

    expect(loadProgress()[TERM_KEY]?.box).toBe(5);
  });
});

describe("importing the same backup twice", () => {
  it("does not count answers, rounds or exams twice", () => {
    seedLocalData();
    const backup = parsed(JSON.stringify(buildBackup(NOW, "0.3.0")));
    const first = mergeBackup(backup, [], ["mine"]);
    const second = mergeBackup(backup, [], ["mine"]);

    expect(first.answersAdded).toBe(0);
    expect(second).toMatchObject({
      questionsUpdated: 0,
      answersAdded: 0,
      roundsAdded: 0,
      examsAdded: 0,
      reportsAdded: 0,
      catalogsAdded: [],
      failed: false,
    });
    expect(loadProgress()["core::q1"]).toMatchObject({ right: 2, wrong: 1 });
    expect(loadHistory()).toHaveLength(2);
  });

  it("takes the larger counter per device instead of adding", () => {
    saveProgress({ "core::q1": progress(2, 100, { devicea1: { right: 5, wrong: 1 } }) });
    const backup = emptyBackup({
      progress: { "core::q1": progress(2, 100, { devicea1: { right: 3, wrong: 2 } }) },
    });
    mergeBackup(backup, [], []);
    expect(loadProgress()["core::q1"]?.byDevice).toEqual({ devicea1: { right: 5, wrong: 2 } });
  });
});

describe("mergeProgressEntries", () => {
  it("adds counters of different devices and takes the box of the newer entry", () => {
    const local = progress(2, 100, { devicea1: { right: 4, wrong: 1 } });
    const incoming = progress(5, 200, { deviceb2: { right: 3, wrong: 2 } });
    expect(mergeProgressEntries(local, incoming)).toEqual({
      box: 5,
      last: 200,
      right: 7,
      wrong: 3,
      byDevice: { devicea1: { right: 4, wrong: 1 }, deviceb2: { right: 3, wrong: 2 } },
    });
  });

  it("keeps the local box when the local answer is newer", () => {
    const local = progress(4, 300, { devicea1: { right: 1, wrong: 0 } });
    const incoming = progress(1, 200, { devicea1: { right: 1, wrong: 0 } });
    expect(mergeProgressEntries(local, incoming)).toMatchObject({ box: 4, last: 300 });
  });
});

describe("bookmarks in a merge", () => {
  const stars = (on: boolean, t: number) => ({ bookmark: { on, t } });

  it("takes the star that changed later, independent of the last answer", () => {
    const local = {
      ...progress(4, 900, { devicea1: { right: 1, wrong: 0 } }),
      ...stars(true, 100),
    };
    const incoming = {
      ...progress(1, 200, { devicea1: { right: 1, wrong: 0 } }),
      ...stars(false, 300),
    };
    const merged = mergeProgressEntries(local, incoming);
    expect(merged.bookmark).toEqual({ on: false, t: 300 });
    expect(merged).toMatchObject({ box: 4, last: 900 });
  });

  it("keeps the local star when it is newer or the times are equal", () => {
    const local = { ...progress(0, 0, {}), ...stars(true, 300) };
    expect(
      mergeProgressEntries(local, { ...progress(0, 0, {}), ...stars(false, 100) }).bookmark?.on,
    ).toBe(true);
    expect(
      mergeProgressEntries(local, { ...progress(0, 0, {}), ...stars(false, 300) }).bookmark?.on,
    ).toBe(true);
  });

  it("takes the star from the side that has one", () => {
    const starred = { ...progress(0, 0, {}), ...stars(true, 50) };
    expect(mergeProgressEntries(progress(2, 10, {}), starred).bookmark).toEqual({
      on: true,
      t: 50,
    });
    expect(mergeProgressEntries(starred, progress(2, 10, {})).bookmark).toEqual({
      on: true,
      t: 50,
    });
    expect(mergeProgressEntries(progress(0, 0, {}), progress(0, 0, {}))).not.toHaveProperty(
      "bookmark",
    );
  });

  it("brings a star of a never answered question in and counts it as updated", () => {
    const incoming = { "core::q1": { ...progress(0, 0, {}), ...stars(true, 70) } };
    const result = mergeBackup(parsed(backupText({ progress: incoming })), [], []);
    expect(loadProgress()["core::q1"]?.bookmark).toEqual({ on: true, t: 70 });
    expect(result.questionsUpdated).toBe(1);
  });

  it("does not bring a removed star back from an older backup", () => {
    writeJson(KEY_PROGRESS, { "core::q1": { ...progress(0, 0, {}), ...stars(false, 200) } });
    mergeBackup(
      parsed(
        backupText({ progress: { "core::q1": { ...progress(0, 0, {}), ...stars(true, 100) } } }),
      ),
      [],
      [],
    );
    expect(loadProgress()["core::q1"]?.bookmark).toEqual({ on: false, t: 200 });
  });

  it("survives export and parse, and an old backup without the field still loads", () => {
    writeJson(KEY_PROGRESS, { "core::q1": { ...progress(2, 5, {}), ...stars(true, 9) } });
    const again = parsed(JSON.stringify(buildBackup(NOW, "0.6.0")));
    expect(again.progress["core::q1"]?.bookmark).toEqual({ on: true, t: 9 });
    const old = parsed(
      backupText({ progress: { "core::q2": { box: 1, right: 0, wrong: 1, last: 4 } } }),
    );
    expect(old.progress["core::q2"]).not.toHaveProperty("bookmark");
  });
});

describe("older backups without byDevice", () => {
  const OLD_PROGRESS = { "core::q1": { box: 2, right: 3, wrong: 1, last: 500 } };

  it("moves the counters into the legacy device", () => {
    const backup = parsed(backupText({ progress: OLD_PROGRESS }));
    expect(backup.progress["core::q1"]).toEqual({
      box: 2,
      right: 3,
      wrong: 1,
      last: 500,
      byDevice: { [LEGACY_DEVICE]: { right: 3, wrong: 1 } },
    });
  });

  it("does not double the counters when imported on top of the same legacy data", () => {
    writeJson(KEY_PROGRESS, OLD_PROGRESS);
    mergeBackup(parsed(backupText({ progress: OLD_PROGRESS })), [], []);
    expect(loadProgress()["core::q1"]).toMatchObject({ right: 3, wrong: 1 });
  });

  it("accepts a backup that lacks whole sections", () => {
    const backup = parsed(backupText({}));
    expect(summarizeBackup(backup)).toEqual({
      answers: 0,
      questions: 0,
      terms: 0,
      rounds: 0,
      exams: 0,
      reports: 0,
      catalogs: 0,
    });
  });
});

describe("parseBackup: broken files", () => {
  it("rejects text that is not JSON", () => {
    expect(parseBackup("{nope")).toEqual({ error: expect.stringMatching(/not valid JSON/) });
  });

  it("rejects JSON from another app", () => {
    for (const text of [
      "[]",
      "null",
      '{"format":"other","data":{}}',
      '{"format":"ccarf-backup"}',
    ]) {
      expect(parseBackup(text)).toEqual({ error: "This is not a backup file from this app." });
    }
  });

  it("rejects a newer backup version and a missing version", () => {
    expect(parseBackup(backupText({}, { version: 2 }))).toEqual({
      error: expect.stringMatching(/newer version/),
    });
    expect(parseBackup(backupText({}, { version: "1" }))).toEqual({
      error: expect.stringMatching(/newer version/),
    });
  });

  it("drops damaged records and keeps the good ones", () => {
    const backup = parsed(
      backupText({
        history: [history(10), { t: -1 }, "text", { ...history(20), domain: "D9" }, history(30)],
        rounds: [{ t: 5, catalogId: "core", length: 10, correct: 7, percent: 70 }, { t: 6 }],
        examResults: [examResult(7), { ...examResult(8), perDomain: "x" }],
      }),
    );
    expect(backup.history.map((entry) => entry.t)).toEqual([10, 30]);
    expect(backup.rounds).toHaveLength(1);
    expect(backup.examResults).toHaveLength(1);
  });

  it("drops progress with an invalid key", () => {
    const entry = { box: 1, right: 1, wrong: 0, last: 1 };
    const backup = parsed(
      backupText({
        progress: {
          "::q": entry,
          "core::": entry,
          nokey: entry,
          "bad id::q": entry,
          "core::q1": entry,
        },
      }),
    );
    expect(Object.keys(backup.progress)).toEqual(["core::q1"]);
  });

  it("rebuilds flags from their ids and cuts long notes", () => {
    const backup = parsed(
      backupText({
        flags: {
          "wrong-key": {
            catalogId: "core",
            questionId: "q1",
            note: "x".repeat(2000),
            t: 5,
            extra: 1,
          },
          broken: { catalogId: "core" },
        },
      }),
    );
    expect(Object.keys(backup.flags)).toEqual(["core::q1"]);
    expect(backup.flags["core::q1"]?.note).toHaveLength(1000);
    expect(backup.flags["core::q1"]).not.toHaveProperty("extra");
  });

  it("keeps only well-formed practice entries, diagnostics and catalogs", () => {
    const backup = parsed(
      backupText({
        practice: { "ex-one": 5, "BAD ID": 5, "ex-two": "x" },
        diagnostic: {
          core: { t: 9, perDomain: { D1: { correct: 1, wrong: 1 } } },
          "bad id": { t: 9, perDomain: { D1: { correct: 1, wrong: 1 } } },
          other: { t: 9 },
        },
        importedCatalogs: {
          good: {
            id: "good",
            title: "G",
            questions: [
              { id: "a", domain: "D1", question: "Q", options: ["x", "y"], correct: [0] },
            ],
          },
          mismatch: { id: "other", title: "G", questions: [] },
        },
      }),
    );
    expect(Object.keys(backup.practice)).toEqual(["ex-one"]);
    expect(Object.keys(backup.diagnostic)).toEqual(["core"]);
    expect(Object.keys(backup.importedCatalogs)).toEqual(["good"]);
  });

  it("uses a clean exam mode and defaults for missing exam fields", () => {
    const raw = { ...examResult(8), mode: "hack", durationSeconds: undefined, timedOut: "yes" };
    const [entry] = parsed(backupText({ examResults: [raw] })).examResults;
    expect(entry).toMatchObject({ mode: "timed", durationSeconds: 0, timedOut: false });
  });
});

describe("mergeBackup", () => {
  it("combines history from both sides, oldest first, without duplicates", () => {
    saveHistory([history(10), history(30)]);
    const result = mergeBackup(emptyBackup({ history: [history(20), history(30)] }), [], []);
    expect(loadHistory().map((entry) => entry.t)).toEqual([10, 20, 30]);
    expect(result.answersAdded).toBe(1);
  });

  it("keeps only the newest records when the limit is exceeded", () => {
    saveHistory(
      Array.from({ length: CONFIG.HISTORY_LIMIT }, (_, index) =>
        history(index + 1000, `l${index}`),
      ),
    );
    const result = mergeBackup(
      emptyBackup({ history: [history(1, "old"), history(5000, "new")] }),
      [],
      [],
    );
    const stored = loadHistory();
    expect(stored).toHaveLength(CONFIG.HISTORY_LIMIT);
    expect(stored.some((entry) => entry.questionId === "old")).toBe(false);
    expect(result.answersAdded).toBe(1);
  });

  it("lets the newer report win and counts only new reports", () => {
    saveFlags({ "core::q1": { catalogId: "core", questionId: "q1", note: "old", t: 10 } });
    const result = mergeBackup(
      emptyBackup({
        flags: {
          "core::q1": { catalogId: "core", questionId: "q1", note: "new", t: 20 },
          "core::q2": { catalogId: "core", questionId: "q2", note: "fresh", t: 5 },
        },
      }),
      [],
      [],
    );
    expect(loadFlags()["core::q1"]?.note).toBe("new");
    expect(result.reportsAdded).toBe(1);
  });

  it("keeps the earlier time of a ticked exercise and adds new ones", () => {
    writeJson("ccarf.practice.v1", { "ex-one": 10 });
    mergeBackup(emptyBackup({ practice: { "ex-one": 99, "ex-two": 50 } }), [], []);
    expect(loadPractice()).toEqual({ "ex-one": 10, "ex-two": 50 });
  });

  it("lets the newer diagnostic result win", () => {
    saveDiagnostics({ core: { t: 100, perDomain: { D1: { correct: 5, wrong: 0 } } } });
    mergeBackup(
      emptyBackup({
        diagnostic: {
          core: { t: 50, perDomain: { D1: { correct: 0, wrong: 5 } } },
          other: { t: 50, perDomain: { D1: { correct: 1, wrong: 1 } } },
        },
      }),
      [],
      [],
    );
    expect(loadDiagnostics().core?.t).toBe(100);
    expect(loadDiagnostics().other?.t).toBe(50);
  });

  it("does not take over catalogs with a built-in or existing id", () => {
    const catalog = (id: string) =>
      validateCatalogJson({
        id,
        title: id,
        questions: [{ id: "a", domain: "D1", question: "Q", options: ["x", "y"], correct: [0] }],
      }).catalog!;
    const result = mergeBackup(
      emptyBackup({
        importedCatalogs: { core: catalog("core"), have: catalog("have"), fresh: catalog("fresh") },
      }),
      ["core"],
      ["have"],
    );
    expect(result.catalogsAdded.map((item) => item.id)).toEqual(["fresh"]);
    expect(Object.keys(loadImportedRaw())).toEqual(["fresh"]);
  });

  it("changes nothing and reports failure when a write fails", () => {
    saveHistory([history(10)]);
    saveProgress({ "core::q1": progress(1, 1, { devicea1: { right: 1, wrong: 0 } }) });
    const before = {
      history: localStorage.getItem(KEY_HISTORY),
      progress: localStorage.getItem(KEY_PROGRESS),
    };
    const realSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
      if (key === KEY_HISTORY && value.includes('"t":20')) throw new Error("quota");
      realSetItem.call(this, key, value);
    });

    const result = mergeBackup(
      emptyBackup({
        progress: { "core::q1": progress(5, 999, { deviceb2: { right: 9, wrong: 0 } }) },
        history: [history(20)],
      }),
      [],
      [],
    );

    expect(result).toEqual({
      questionsUpdated: 0,
      answersAdded: 0,
      roundsAdded: 0,
      examsAdded: 0,
      reportsAdded: 0,
      catalogsAdded: [],
      failed: true,
    });
    expect(localStorage.getItem(KEY_HISTORY)).toBe(before.history);
    expect(localStorage.getItem(KEY_PROGRESS)).toBe(before.progress);
  });
});
