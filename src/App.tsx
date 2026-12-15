/* App shell: top bar, the screen of the current route, tab bar (phones), live region and toast */
import { useEffect, useRef } from "react";
import { TabBar } from "./components/TabBar";
import { TopBar } from "./components/TopBar";
import { UpdateBar } from "./components/UpdateBar";
import { AppProvider, useApp } from "./context";
import { BUILT_IN_CATALOGS } from "./data/catalogs";
import { TASK_STATEMENTS } from "./data/task-statements";
import { useHashRouter } from "./hooks/use-hash-router";
import { useSearchShortcut } from "./hooks/shortcuts";
import { useUpdateBar } from "./hooks/use-update-bar";
import { showsTabBar } from "./router";
import { CatalogScreen } from "./screens/CatalogScreen";
import { BadgesScreen } from "./screens/BadgesScreen";
import { BrowseScreen } from "./screens/BrowseScreen";
import { DiagnosticScreen } from "./screens/DiagnosticScreen";
import { FlashcardsScreen } from "./screens/FlashcardsScreen";
import { PracticeScreen } from "./screens/PracticeScreen";
import { GlossaryScreen } from "./screens/GlossaryScreen";
import { ExamResultScreen } from "./screens/ExamResultScreen";
import { ExamScreen } from "./screens/ExamScreen";
import { HelpScreen } from "./screens/HelpScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { LearnScreen } from "./screens/LearnScreen";
import { OverviewScreen } from "./screens/OverviewScreen";
import { QuestionScreen } from "./screens/QuestionScreen";
import { ResultScreen } from "./screens/ResultScreen";
import { SearchScreen } from "./screens/SearchScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { StatsScreen } from "./screens/StatsScreen";
import type { Catalog } from "./types";
import type { TaskStatements } from "./focus";

const BASE_TITLE = "CCAR-F Study App";

function Screen() {
  const { state } = useApp();
  const { route } = state;
  switch (route.name) {
    case "home":
      return <HomeScreen />;
    case "catalog":
      return (
        <CatalogScreen
          catalogId={route.catalogId}
          view={route.view}
          key={`${route.catalogId}|${route.view ?? ""}`}
        />
      );
    case "practice":
      return <PracticeScreen />;
    case "run":
      if (state.exam) return <ExamScreen />;
      return state.view === "overview" ? <OverviewScreen /> : <QuestionScreen />;
    case "end":
      return state.finishedExam ? <ExamResultScreen /> : <ResultScreen />;
    case "search":
      return <SearchScreen />;
    case "help":
      return <HelpScreen />;
    case "settings":
      return <SettingsScreen />;
    case "learn":
      return <LearnScreen taskId={route.taskId} key={route.taskId ?? ""} />;
    case "stats":
      return <StatsScreen />;
    case "diagnostic":
      return <DiagnosticScreen />;
    case "cards":
      return <FlashcardsScreen />;
    case "browse":
      return <BrowseScreen />;
    case "glossary":
      return <GlossaryScreen />;
    case "badges":
      return <BadgesScreen />;
  }
}

/* A new screen starts at the top, its heading becomes the window title and gets the focus,
   so keyboard and screen reader users start at the beginning of the new screen. */
function useScreenChange(mainRef: React.RefObject<HTMLElement | null>): void {
  const { state } = useApp();
  // A note opened from a link scrolls to its topic instead of to the top
  const taskId = state.route.name === "learn" ? state.route.taskId : null;
  const screenKey = [
    state.route.name,
    state.route.name === "catalog" ? `${state.route.catalogId}${state.route.view ?? ""}` : "",
    state.route.name === "learn" ? (state.route.taskId ?? "") : "",
    state.view,
    state.round?.currentIndex ?? state.exam?.currentIndex ?? "",
  ].join("|");

  useEffect(() => {
    const main = mainRef.current;
    const topic = taskId ? document.getElementById(`topic-${taskId}`) : null;
    if (topic) topic.scrollIntoView?.({ block: "start" });
    else window.scrollTo(0, 0);
    const heading = main?.querySelector<HTMLElement>("h1, h2");
    document.title = heading?.textContent ? `${heading.textContent} · ${BASE_TITLE}` : BASE_TITLE;
    // A field that took the focus itself (the search box) keeps it
    const isTyping =
      main?.contains(document.activeElement) && document.activeElement?.tagName === "INPUT";
    if (heading && !isTyping && !topic) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }, [screenKey, mainRef, taskId]);
}

function Shell() {
  const { state } = useApp();
  const mainRef = useRef<HTMLElement>(null);
  const updateBar = useUpdateBar();
  useHashRouter();
  useScreenChange(mainRef);
  useSearchShortcut();
  const hasTabBar = showsTabBar(state.route);

  return (
    <>
      {/* The link's own jump to #app would change the route, so the click moves the focus itself */}
      <a
        className="skip-link"
        href="#app"
        onClick={(event) => {
          event.preventDefault();
          mainRef.current?.focus();
        }}
      >
        Skip to content
      </a>
      <TopBar />
      <UpdateBar isVisible={updateBar.isVisible} onReload={updateBar.reload} />
      <main id="app" ref={mainRef} tabIndex={-1} className={hasTabBar ? "has-tab-bar" : undefined}>
        <Screen />
      </main>
      {hasTabBar ? <TabBar /> : null}
      <div className="sr-only" aria-live="polite">
        {state.announcement}
      </div>
      <div className="toast" hidden={state.toast === null}>
        {state.toast}
      </div>
    </>
  );
}

interface AppProps {
  catalogs?: Catalog[];
  taskStatements?: TaskStatements;
}

export function App({ catalogs = BUILT_IN_CATALOGS, taskStatements = TASK_STATEMENTS }: AppProps) {
  return (
    <AppProvider builtInCatalogs={catalogs} taskStatements={taskStatements}>
      <Shell />
    </AppProvider>
  );
}
