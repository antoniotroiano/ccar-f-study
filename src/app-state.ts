/* The state of the app as one reducer. The reducer is pure: saving to localStorage happens in the
   context (context.tsx) before an action is dispatched.
   The round (and the exam) is a plain object that quiz.ts and exam.ts change in place. After such a change
   the screen calls "roundChanged", which only raises the revision so React draws it again. */
import { HOME_ROUTE, type Route } from "./router";
import type {
  Catalog,
  Exam,
  ExamScore,
  Round,
  RoundResults,
  Settings,
  Theme,
  ThemeSource,
} from "./types";

export type RoundView = "question" | "overview";

export interface FinishedRound {
  round: Round;
  results: RoundResults;
  boxes: Record<number, number>; // questions per Leitner box after the round
}

export interface FinishedExam {
  exam: Exam;
  score: ExamScore;
}

export interface AppState {
  route: Route;
  catalogs: Catalog[]; // built-in and imported
  skippedImports: string[]; // stored imported catalogs that failed the check
  theme: Theme;
  themeSource: ThemeSource;
  settings: Settings;
  notice: string | null; // message on the start page
  toast: string | null; // short message at the bottom
  announcement: string; // read out by screen readers
  round: Round | null;
  view: RoundView;
  pendingSelection: number[]; // options toggled on a multiple-response question before "Check answer"
  isEditingFlag: boolean; // the "report a problem" note is open
  isFresh: boolean; // an answer was just given: scroll to the verdict
  revision: number;
  finished: FinishedRound | null;
  exam: Exam | null; // an exam on screen; the "run" route shows it instead of a round
  finishedExam: FinishedExam | null;
  searchQuery: string; // kept while a result is read, so "back" returns to the same search; never stored
}

export type Action =
  | { type: "navigate"; route: Route; notice?: string | null }
  | { type: "startRound"; round: Round }
  | { type: "roundChanged"; isFresh?: boolean }
  | { type: "goToQuestion"; index: number }
  | { type: "setPending"; selection: number[] }
  | { type: "setView"; view: RoundView }
  | { type: "setEditingFlag"; isEditing: boolean }
  | { type: "finishRound"; finished: FinishedRound }
  | { type: "startExam"; exam: Exam }
  | { type: "finishExam"; finished: FinishedExam }
  | { type: "setSettings"; settings: Settings }
  | { type: "setTheme"; theme: Theme; source: ThemeSource }
  | { type: "setCatalogs"; catalogs: Catalog[] }
  | { type: "toast"; message: string | null }
  | { type: "announce"; text: string }
  | { type: "setSearchQuery"; query: string };

export function createInitialState(init: {
  catalogs: Catalog[];
  skippedImports: string[];
  theme: Theme;
  themeSource?: ThemeSource;
  settings: Settings;
  route?: Route;
}): AppState {
  const skipped = init.skippedImports;
  return {
    route: init.route ?? HOME_ROUTE,
    catalogs: init.catalogs,
    skippedImports: skipped,
    theme: init.theme,
    themeSource: init.themeSource ?? "saved",
    settings: init.settings,
    notice:
      skipped.length > 0
        ? `Could not load imported catalog(s): ${skipped.join(", ")}. The data is still stored. Import the file again or remove it.`
        : null,
    toast: null,
    announcement: "",
    round: null,
    view: "question",
    pendingSelection: [],
    isEditingFlag: false,
    isFresh: false,
    revision: 0,
    finished: null,
    exam: null,
    finishedExam: null,
    searchQuery: "",
  };
}

// Everything that belongs to the round on screen. Cleared when the learner leaves the round.
const NO_RUN = {
  round: null,
  exam: null,
  view: "question" as RoundView,
  pendingSelection: [] as number[],
  isEditingFlag: false,
  isFresh: false,
};

export function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "navigate": {
      const keepsRound = action.route.name === "run" || action.route.name === "end";
      return {
        ...state,
        ...(keepsRound ? {} : NO_RUN),
        finished: action.route.name === "end" ? state.finished : null,
        finishedExam: action.route.name === "end" ? state.finishedExam : null,
        route: action.route,
        notice: action.notice ?? null,
      };
    }
    case "startRound":
      return {
        ...state,
        ...NO_RUN,
        round: action.round,
        finished: null,
        finishedExam: null,
        route: { name: "run" },
        notice: null,
      };
    case "roundChanged":
      return { ...state, isFresh: action.isFresh === true, revision: state.revision + 1 };
    case "goToQuestion":
      return {
        ...state,
        view: "question",
        pendingSelection: [],
        isEditingFlag: false,
        isFresh: false,
        revision: state.revision + 1,
      };
    case "setPending":
      return { ...state, pendingSelection: action.selection, isFresh: false };
    case "setView":
      return { ...state, view: action.view };
    case "setEditingFlag":
      return { ...state, isEditingFlag: action.isEditing };
    case "finishRound":
      return {
        ...state,
        ...NO_RUN,
        finished: action.finished,
        round: action.finished.round,
        route: { name: "end" },
      };
    case "startExam":
      return {
        ...state,
        ...NO_RUN,
        exam: action.exam,
        finished: null,
        finishedExam: null,
        route: { name: "run" },
        notice: null,
      };
    case "finishExam":
      return {
        ...state,
        ...NO_RUN,
        finishedExam: action.finished,
        route: { name: "end" },
      };
    case "setSettings":
      return { ...state, settings: action.settings };
    case "setTheme":
      return { ...state, theme: action.theme, themeSource: action.source };
    case "setCatalogs":
      return { ...state, catalogs: action.catalogs };
    case "toast":
      return { ...state, toast: action.message };
    case "announce":
      return { ...state, announcement: action.text };
    case "setSearchQuery":
      return { ...state, searchQuery: action.query };
  }
}
