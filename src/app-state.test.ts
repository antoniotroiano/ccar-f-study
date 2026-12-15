import { describe, expect, it } from "vitest";
import { appReducer, createInitialState, type AppState } from "./app-state";
import { createExam } from "./exam";
import { createRound } from "./quiz";
import { makeCatalog, makeFullCatalog, makeQuestion } from "./test-helpers";
import type { Settings } from "./types";

const SETTINGS: Settings = {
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
};

function initial(overrides: Partial<Parameters<typeof createInitialState>[0]> = {}): AppState {
  return createInitialState({
    catalogs: [makeCatalog([makeQuestion("q1")])],
    skippedImports: [],
    theme: "light",
    settings: SETTINGS,
    ...overrides,
  });
}

function startedState(): AppState {
  const catalog = makeCatalog([makeQuestion("q1"), makeQuestion("q2")]);
  const round = createRound(catalog, catalog.questions, "all", 10, false, "mixed");
  return appReducer(initial({ catalogs: [catalog] }), { type: "startRound", round });
}

describe("createInitialState", () => {
  it("starts on the start page without a round", () => {
    const state = initial();
    expect(state.route).toEqual({ name: "home" });
    expect(state.round).toBeNull();
    expect(state.notice).toBeNull();
  });

  it("starts on the given route", () => {
    expect(initial({ route: { name: "help" } }).route).toEqual({ name: "help" });
  });

  it("tells about imported catalogs that could not be loaded", () => {
    const state = initial({ skippedImports: ["mine", "other"] });
    expect(state.notice).toContain("mine, other");
  });
});

describe("startRound", () => {
  it("opens the round on its first question", () => {
    const state = startedState();
    expect(state.route).toEqual({ name: "run" });
    expect(state.round?.questions).toHaveLength(2);
    expect(state.view).toBe("question");
    expect(state.pendingSelection).toEqual([]);
  });

  it("replaces a selection that was open in an earlier round", () => {
    const first = appReducer(startedState(), { type: "setPending", selection: [1] });
    const round = first.round;
    if (!round) throw new Error("no round");
    const again = appReducer(first, { type: "startRound", round });
    expect(again.pendingSelection).toEqual([]);
  });
});

describe("roundChanged", () => {
  it("raises the revision so the screen is drawn again", () => {
    const state = startedState();
    expect(appReducer(state, { type: "roundChanged" }).revision).toBe(state.revision + 1);
  });

  it("marks a fresh answer only when asked", () => {
    const state = startedState();
    expect(appReducer(state, { type: "roundChanged", isFresh: true }).isFresh).toBe(true);
    expect(appReducer(state, { type: "roundChanged" }).isFresh).toBe(false);
  });
});

describe("goToQuestion", () => {
  it("clears the open selection, the report note and the overview", () => {
    let state = startedState();
    state = appReducer(state, { type: "setPending", selection: [0] });
    state = appReducer(state, { type: "setEditingFlag", isEditing: true });
    state = appReducer(state, { type: "setView", view: "overview" });
    state = appReducer(state, { type: "goToQuestion", index: 1 });
    expect(state).toMatchObject({ view: "question", pendingSelection: [], isEditingFlag: false });
  });
});

describe("navigate", () => {
  it("drops the round when the learner leaves it", () => {
    const state = appReducer(startedState(), { type: "navigate", route: { name: "home" } });
    expect(state.round).toBeNull();
    expect(state.route).toEqual({ name: "home" });
  });

  it("shows the notice only on the screen it was meant for", () => {
    let state = appReducer(startedState(), {
      type: "navigate",
      route: { name: "home" },
      notice: "Round paused.",
    });
    expect(state.notice).toBe("Round paused.");
    state = appReducer(state, { type: "navigate", route: { name: "catalog", catalogId: "test" } });
    expect(state.notice).toBeNull();
  });
});

describe("finishRound", () => {
  it("shows the result and keeps the finished round", () => {
    const started = startedState();
    const round = started.round;
    if (!round) throw new Error("no round");
    const results = {
      total: 2,
      correct: 1,
      wrong: 1,
      guessed: 0,
      percent: 50,
      perDomain: {},
      wrongQuestions: [],
      ratingCounts: { again: 1, guessed: 0, unsure: 0, sure: 1 },
      questionIds: ["q1", "q2"],
    };
    const state = appReducer(started, {
      type: "finishRound",
      finished: { round, results, boxes: { 1: 2 } },
    });
    expect(state.route).toEqual({ name: "end" });
    expect(state.finished?.results.percent).toBe(50);
  });

  it("forgets the finished round when the learner goes home", () => {
    const started = startedState();
    const round = started.round;
    if (!round) throw new Error("no round");
    const finished = appReducer(started, {
      type: "finishRound",
      finished: { round, results: { total: 0 } as never, boxes: {} },
    });
    expect(appReducer(finished, { type: "navigate", route: { name: "home" } }).finished).toBeNull();
  });
});

describe("exam", () => {
  function examState(): AppState {
    const catalog = makeFullCatalog(14);
    const exam = createExam(catalog, 1000, false, "timed");
    return appReducer(initial({ catalogs: [catalog] }), { type: "startExam", exam });
  }

  it("shows the exam on the run route and clears a round", () => {
    const state = examState();
    expect(state.route).toEqual({ name: "run" });
    expect(state.exam).not.toBeNull();
    expect(state.round).toBeNull();
    expect(state.finishedExam).toBeNull();
  });

  it("starting a round clears the exam", () => {
    const catalog = makeCatalog([makeQuestion("q1")]);
    const round = createRound(catalog, catalog.questions, "all", 10, false, "mixed");
    const state = appReducer(examState(), { type: "startRound", round });
    expect(state.exam).toBeNull();
    expect(state.round).toBe(round);
  });

  it("shows the result when the exam is finished and drops the exam", () => {
    const started = examState();
    const exam = started.exam;
    if (!exam) throw new Error("no exam");
    const state = appReducer(started, {
      type: "finishExam",
      finished: { exam, score: { percent: 50 } as never },
    });
    expect(state.route).toEqual({ name: "end" });
    expect(state.exam).toBeNull();
    expect(state.finishedExam?.score.percent).toBe(50);
  });

  it("forgets the finished exam when the learner goes home", () => {
    const started = examState();
    const exam = started.exam;
    if (!exam) throw new Error("no exam");
    const finished = appReducer(started, {
      type: "finishExam",
      finished: { exam, score: {} as never },
    });
    const home = appReducer(finished, { type: "navigate", route: { name: "home" } });
    expect(home.finishedExam).toBeNull();
  });

  it("leaving the exam for another screen clears it", () => {
    const state = appReducer(examState(), { type: "navigate", route: { name: "home" } });
    expect(state.exam).toBeNull();
  });
});

describe("settings, theme, toast", () => {
  it("stores settings, theme, toast and announcement", () => {
    let state = initial();
    state = appReducer(state, { type: "setSettings", settings: { ...SETTINGS, length: 5 } });
    state = appReducer(state, { type: "setTheme", theme: "dark", source: "saved" });
    state = appReducer(state, { type: "toast", message: "Saved" });
    state = appReducer(state, { type: "announce", text: "Correct." });
    expect(state).toMatchObject({
      settings: { length: 5 },
      theme: "dark",
      themeSource: "saved",
      toast: "Saved",
      announcement: "Correct.",
    });
    expect(appReducer(state, { type: "toast", message: null }).toast).toBeNull();
  });
});

describe("search query", () => {
  it("is empty at the start", () => {
    expect(initial().searchQuery).toBe("");
  });

  it("is kept when the learner navigates away", () => {
    const typed = appReducer(initial(), { type: "setSearchQuery", query: "caching" });
    const moved = appReducer(typed, { type: "navigate", route: { name: "learn", taskId: "1.1" } });
    expect(moved.searchQuery).toBe("caching");
  });
});
