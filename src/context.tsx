/* App state and the actions that save to localStorage. Screens read the state with useApp(). */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from "react";
import {
  ConfirmDialog,
  type ConfirmOptions,
  type ConfirmRequest,
} from "./components/ConfirmDialog";
import { appReducer, createInitialState, type Action, type AppState } from "./app-state";
import { loadImportedCatalogs } from "./catalog-import";
import type { TaskStatements } from "./focus";
import { pauseAndSave } from "./exam-flow";
import { saveRound, type FlowContext } from "./round-flow";
import { routeFromHash, routeToHash, type Route } from "./router";
import {
  clearTheme,
  loadSavedTheme,
  loadSettings,
  resolveTheme,
  saveSettings,
  saveTheme,
  systemPrefersDark,
} from "./storage";
import type { Catalog, Settings, Theme } from "./types";

const TOAST_MILLISECONDS = 3500;
const DARK_THEME_COLOR = "#1b2126";
const LIGHT_THEME_COLOR = "#ffffff";

interface AppContextValue {
  state: AppState;
  dispatch: Dispatch<Action>;
  taskStatements: TaskStatements;
  flowContext: FlowContext;
  navigate: (route: Route, notice?: string | null) => void;
  updateSettings: (change: Partial<Settings>) => void;
  toggleTheme: () => void;
  chooseTheme: (choice: Theme | "device") => void;
  showToast: (message: string) => void;
  announce: (text: string) => void;
  // Asks in a dialog of the app. Resolves true only when the learner confirms; a new question, a new screen
  // or Escape answer a question that is still open with false.
  confirm: (question: string, options?: ConfirmOptions) => Promise<boolean>;
  // Saves and closes the round or exam on screen, then shows the start page. The message goes into the page
  // (or into a toast when asToast is set).
  pauseRunAndLeave: (asToast?: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp must be used inside AppProvider");
  return value;
}

const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

// Text size and motion are read by the stylesheet from attributes of <html>
export function applyAppearance(settings: Pick<Settings, "fontSize" | "reduceMotion">): void {
  const { dataset } = document.documentElement;
  dataset.fontSize = settings.fontSize;
  dataset.motion = settings.reduceMotion === "on" ? "reduce" : "device";
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "dark" ? DARK_THEME_COLOR : LIGHT_THEME_COLOR);
}

interface AppProviderProps {
  builtInCatalogs: Catalog[];
  taskStatements: TaskStatements;
  children: ReactNode;
}

export function AppProvider({ builtInCatalogs, taskStatements, children }: AppProviderProps) {
  const [state, dispatch] = useReducer(appReducer, undefined, () => {
    const savedTheme = loadSavedTheme();
    const imported = loadImportedCatalogs(builtInCatalogs.map((catalog) => catalog.id));
    const catalogs = [...builtInCatalogs, ...imported.catalogs];
    return createInitialState({
      catalogs,
      skippedImports: imported.skipped,
      theme: resolveTheme(savedTheme, systemPrefersDark()),
      themeSource: savedTheme ? "saved" : "device",
      settings: loadSettings(),
      route: routeFromHash(
        window.location.hash,
        catalogs.map((catalog) => catalog.id),
      ),
    });
  });

  // Event handlers read the newest state through this ref, so they never act on an old one
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });
  const toastTimer = useRef<number | undefined>(undefined);
  // the open question, if any
  const [asked, setAsked] = useState<ConfirmRequest | null>(null);

  useEffect(() => {
    applyTheme(state.theme);
  }, [state.theme]);

  // Without a saved choice the theme follows the device, also while the app is open
  const { themeSource } = state;
  useEffect(() => {
    if (themeSource !== "device" || typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(DARK_SCHEME_QUERY);
    const follow = () =>
      dispatch({ type: "setTheme", theme: resolveTheme(null, query.matches), source: "device" });
    query.addEventListener("change", follow);
    return () => query.removeEventListener("change", follow);
  }, [themeSource]);

  const { fontSize, reduceMotion } = state.settings;
  useEffect(() => {
    applyAppearance({ fontSize, reduceMotion });
  }, [fontSize, reduceMotion]);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const navigate = useCallback((route: Route, notice?: string | null) => {
    dispatch({ type: "navigate", route, notice });
  }, []);

  // The promise of the open question; settling it also closes the dialog
  const pendingAnswer = useRef<((answer: boolean) => void) | null>(null);
  const settleConfirm = useCallback((answer: boolean) => {
    const answerPromise = pendingAnswer.current;
    pendingAnswer.current = null;
    setAsked(null);
    answerPromise?.(answer);
  }, []);

  const confirm = useCallback(
    (question: string, options: ConfirmOptions = {}) => {
      settleConfirm(false);
      return new Promise<boolean>((resolve) => {
        pendingAnswer.current = resolve;
        setAsked({ ...options, question, resolve: settleConfirm });
      });
    },
    [settleConfirm],
  );

  // A question about the screen that was just left no longer makes sense: close it and answer it with false
  const routeHash = routeToHash(state.route);
  const [shownRouteHash, setShownRouteHash] = useState(routeHash);
  if (shownRouteHash !== routeHash) {
    setShownRouteHash(routeHash);
    setAsked(null);
  }
  useEffect(() => {
    pendingAnswer.current?.(false);
    pendingAnswer.current = null;
  }, [routeHash]);

  const announce = useCallback((text: string) => dispatch({ type: "announce", text }), []);

  const showToast = useCallback((message: string) => {
    dispatch({ type: "toast", message });
    dispatch({ type: "announce", text: message });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(
      () => dispatch({ type: "toast", message: null }),
      TOAST_MILLISECONDS,
    );
  }, []);

  const updateSettings = useCallback((change: Partial<Settings>) => {
    const next = { ...stateRef.current.settings, ...change };
    saveSettings(next);
    dispatch({ type: "setSettings", settings: next });
  }, []);

  const chooseTheme = useCallback((choice: Theme | "device") => {
    if (choice === "device") {
      clearTheme();
      dispatch({
        type: "setTheme",
        theme: resolveTheme(null, systemPrefersDark()),
        source: "device",
      });
      return;
    }
    saveTheme(choice);
    dispatch({ type: "setTheme", theme: choice, source: "saved" });
  }, []);

  // The button in the top bar always saves a choice
  const toggleTheme = useCallback(() => {
    chooseTheme(stateRef.current.theme === "dark" ? "light" : "dark");
  }, [chooseTheme]);

  const pauseRunAndLeave = useCallback(
    (asToast = false) => {
      const { round, exam } = stateRef.current;
      let message: string;
      if (exam) {
        message = pauseAndSave(exam, Date.now()).message;
      } else {
        const isSaved = round ? saveRound(round) : true;
        message = isSaved
          ? "Round paused. Your progress is saved."
          : "Could not save: this browser blocks local storage.";
      }
      dispatch({ type: "navigate", route: { name: "home" }, notice: asToast ? null : message });
      if (asToast) showToast(message);
    },
    [showToast],
  );

  const flowContext = useMemo<FlowContext>(
    () => ({ catalogs: state.catalogs, taskStatements, settings: state.settings }),
    [state.catalogs, taskStatements, state.settings],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      dispatch,
      taskStatements,
      flowContext,
      navigate,
      updateSettings,
      toggleTheme,
      chooseTheme,
      showToast,
      announce,
      confirm,
      pauseRunAndLeave,
    }),
    [
      state,
      taskStatements,
      flowContext,
      navigate,
      updateSettings,
      toggleTheme,
      chooseTheme,
      showToast,
      announce,
      confirm,
      pauseRunAndLeave,
    ],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      {asked ? <ConfirmDialog request={asked} /> : null}
    </AppContext.Provider>
  );
}
