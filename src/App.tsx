/* App shell: top bar, the screen of the current route, live region and toast */
import { useEffect, useRef } from "react";
import { TopBar } from "./components/TopBar";
import { AppProvider, useApp } from "./context";
import { BUILT_IN_CATALOGS } from "./data/catalogs";
import { TASK_STATEMENTS } from "./data/task-statements";
import { useHashRouter } from "./hooks/use-hash-router";
import { CatalogScreen } from "./screens/CatalogScreen";
import { DiagnosticScreen } from "./screens/DiagnosticScreen";
import { ExamResultScreen } from "./screens/ExamResultScreen";
import { ExamScreen } from "./screens/ExamScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { OverviewScreen } from "./screens/OverviewScreen";
import { PlaceholderScreen } from "./screens/PlaceholderScreen";
import { QuestionScreen } from "./screens/QuestionScreen";
import { ResultScreen } from "./screens/ResultScreen";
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
      return <CatalogScreen catalogId={route.catalogId} />;
    case "run":
      if (state.exam) return <ExamScreen />;
      return state.view === "overview" ? <OverviewScreen /> : <QuestionScreen />;
    case "end":
      return state.finishedExam ? <ExamResultScreen /> : <ResultScreen />;
    case "search":
      return <PlaceholderScreen title="Search" />;
    case "help":
      return <PlaceholderScreen title="Help" />;
    case "learn":
      return <PlaceholderScreen title="Study notes" />;
    case "stats":
      return <StatsScreen />;
    case "diagnostic":
      return <DiagnosticScreen />;
  }
}

/* A new screen starts at the top, its heading becomes the window title and gets the focus,
   so keyboard and screen reader users start at the beginning of the new screen. */
function useScreenChange(mainRef: React.RefObject<HTMLElement | null>): void {
  const { state } = useApp();
  const screenKey = [
    state.route.name,
    state.route.name === "catalog" ? state.route.catalogId : "",
    state.view,
    state.round?.currentIndex ?? state.exam?.currentIndex ?? "",
  ].join("|");

  useEffect(() => {
    window.scrollTo(0, 0);
    const heading = mainRef.current?.querySelector<HTMLElement>("h1, h2");
    document.title = heading?.textContent ? `${heading.textContent} · ${BASE_TITLE}` : BASE_TITLE;
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }, [screenKey, mainRef]);
}

function Shell() {
  const { state } = useApp();
  const mainRef = useRef<HTMLElement>(null);
  useHashRouter();
  useScreenChange(mainRef);

  return (
    <>
      <TopBar />
      <main id="app" ref={mainRef}>
        <Screen />
      </main>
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
