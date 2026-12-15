/* Data written by the old app (0.2.0, plain JavaScript) must still be read by this one: the new app runs
   under the same address and reads the same localStorage.
   The fixture is synthetic: the real legacy code answered a few questions of the core catalog, paused a round
   and an exam, and its localStorage and backup export were dumped (no personal data). */
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { buildBackup, mergeBackup, parseBackup } from "../backup";
import { BUILT_IN_CATALOGS } from "../data/catalogs";
import { TASK_STATEMENTS } from "../data/task-statements";
import { wholeText } from "../test-helpers";
import { restoreExam } from "../exam";
import { restoreRound } from "../quiz";
import {
  KEY_PROGRESS,
  loadBackupInfo,
  loadDiagnostics,
  loadExam,
  loadExamResults,
  loadFlags,
  loadHistory,
  loadPractice,
  loadProgress,
  loadRounds,
  loadRun,
  loadSettings,
  loadTheme,
  sumDevices,
} from "../storage";
import type { BackupFile } from "../types";
import fixture from "./legacy-0.2.0.fixture.json";

const CORE_ID = "core-ccar-f";
const BUILT_IN_IDS = BUILT_IN_CATALOGS.map((catalog) => catalog.id);
// the day after the fixture was written, so the exam date in it lies in the future
const TODAY = new Date(2026, 10, 21, 12, 0, 0);

const legacyBackupText = () => JSON.stringify(fixture.backup);
const core = () => BUILT_IN_CATALOGS.find((catalog) => catalog.id === CORE_ID)!;

function seedLegacyStorage() {
  Object.entries(fixture.storage).forEach(([key, value]) => localStorage.setItem(key, value));
}

function answerCount(): number {
  return Object.values(loadProgress()).reduce(
    (sum, entry) => sum + sumDevices(entry.byDevice).right + sumDevices(entry.byDevice).wrong,
    0,
  );
}

beforeEach(() => {
  localStorage.clear();
});

describe("localStorage written by the old app", () => {
  beforeEach(seedLegacyStorage);

  it("reads the progress of every answered question with its box and device counts", () => {
    const progress = loadProgress();
    const stored = JSON.parse(fixture.storage[KEY_PROGRESS]) as Record<string, unknown>;
    expect(Object.keys(progress).sort()).toEqual(Object.keys(stored).sort());
    expect(Object.keys(progress).length).toBeGreaterThan(0);
    Object.keys(progress).forEach((key) => {
      expect(key.startsWith(`${CORE_ID}::`)).toBe(true);
      expect(progress[key]!.box).toBeGreaterThanOrEqual(1);
      expect(progress[key]!.box).toBeLessThanOrEqual(5);
    });
  });

  it("reads old progress as not starred", () => {
    Object.values(loadProgress()).forEach((entry) => expect(entry.bookmark).toBeUndefined());
  });

  it("reads history, finished rounds, exam results, diagnostic, practice, reports and backup info", () => {
    expect(loadHistory().length).toBeGreaterThan(0);
    expect(loadRounds()).toHaveLength(1);
    expect(loadExamResults()).toHaveLength(1);
    expect(loadDiagnostics()[CORE_ID]?.perDomain.D1).toEqual({ correct: 3, wrong: 1 });
    expect(Object.keys(loadPractice())).toEqual(["d1-loop"]);
    expect(Object.values(loadFlags())[0]?.note).toBe("Check this one");
    expect(loadBackupInfo().lastExportAt).toBe("2026-11-20T10:08:00.000Z");
  });

  it("reads the settings and the theme", () => {
    expect(loadSettings()).toMatchObject({
      length: 10,
      domain: "D2",
      checkFirst: true,
      examDate: "2027-01-15",
      repeat: { [CORE_ID]: true },
    });
    expect(loadTheme()).toBe("dark");
  });

  it("resumes the paused round with the answers given so far", () => {
    const round = restoreRound(core(), loadRun(CORE_ID));
    expect(round).not.toBeNull();
    expect(round!.answers.filter(Boolean)).toHaveLength(2);
    expect(round!.mode).toBe("mixed");
  });

  it("resumes the running exam with its mode, mark and position", () => {
    const exam = restoreExam(core(), loadExam(CORE_ID));
    expect(exam).not.toBeNull();
    expect(exam!.mode).toBe("review");
    expect(exam!.currentIndex).toBe(1);
    expect(exam!.marked[1]).toBe(true);
  });

  it("reads a paused round that still uses the old rating names", () => {
    const saved = structuredClone(loadRun(CORE_ID)) as { questions: { rating: string }[] };
    saved.questions[0]!.rating = "good";
    saved.questions[1]!.rating = "hard";
    const round = restoreRound(core(), saved);
    expect(round!.answers[0]!.rating).toBe("sure");
    expect(round!.answers[1]!.rating).toBe("unsure");
  });
});

describe("the app on top of old data", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(TODAY);
    seedLegacyStorage();
  });
  afterEach(() => vi.useRealTimers());

  it("offers to resume the paused round and the exam and shows the exam countdown", () => {
    render(<App catalogs={BUILT_IN_CATALOGS} taskStatements={TASK_STATEMENTS} />);
    expect(screen.getByRole("button", { name: /^Resume round$/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Resume exam/ })).toBeInTheDocument();
    expect(screen.getByText(wholeText(/^55 days/))).toBeInTheDocument();
  });

  it("starts without changing any stored value", () => {
    render(<App catalogs={BUILT_IN_CATALOGS} taskStatements={TASK_STATEMENTS} />);
    Object.entries(fixture.storage).forEach(([key, value]) => {
      // the app may only add values, never rewrite what the old version stored
      expect(localStorage.getItem(key)).toBe(value);
    });
  });
});

describe("backup file written by the old app", () => {
  it("is accepted", () => {
    expect(parseBackup(legacyBackupText())).toHaveProperty("backup");
  });

  it("restores into an empty browser with the same progress as the old export", () => {
    const parsed = parseBackup(legacyBackupText());
    if ("error" in parsed) throw new Error(parsed.error);
    const result = mergeBackup(parsed.backup, BUILT_IN_IDS, BUILT_IN_IDS);
    expect(result.failed).toBeFalsy();
    expect(loadProgress()).toEqual(fixture.backup.data.progress);
    expect(loadHistory()).toEqual(fixture.backup.data.history);
    expect(loadRounds()).toEqual(fixture.backup.data.rounds);
    expect(loadExamResults()).toEqual(fixture.backup.data.examResults);
  });

  it("does not count answers twice when it is restored into the browser that wrote it", () => {
    seedLegacyStorage();
    const before = answerCount();
    const parsed = parseBackup(legacyBackupText());
    if ("error" in parsed) throw new Error(parsed.error);
    mergeBackup(parsed.backup, BUILT_IN_IDS, BUILT_IN_IDS);
    mergeBackup(parsed.backup, BUILT_IN_IDS, BUILT_IN_IDS);
    expect(answerCount()).toBe(before);
    expect(loadHistory()).toHaveLength(fixture.backup.data.history.length);
  });

  it("adds up with the answers of another device in this browser", () => {
    const parsed = parseBackup(legacyBackupText());
    if ("error" in parsed) throw new Error(parsed.error);
    mergeBackup(parsed.backup, BUILT_IN_IDS, BUILT_IN_IDS);
    const answersFromBackup = answerCount();
    // a second browser answered nothing yet: its own device id must not hide the legacy counts
    localStorage.setItem("ccarf.device.v1", "otherdeviceid0001");
    mergeBackup(parsed.backup, BUILT_IN_IDS, BUILT_IN_IDS);
    expect(answerCount()).toBe(answersFromBackup);
  });
});

describe("backup written by this app from old data", () => {
  it("holds the same data as the export of the old app", () => {
    seedLegacyStorage();
    const now = Date.parse(fixture.backup.exportedAt);
    const exported: BackupFile = buildBackup(now, "0.3.0");
    expect(exported.format).toBe(fixture.backup.format);
    expect(exported.version).toBe(fixture.backup.version);
    expect(exported.data).toEqual(fixture.backup.data);
  });
});
