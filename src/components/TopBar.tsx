/* Bar at the top of every screen: title (leads home), Search, Help, Settings, theme switch.
   Safe areas: the CSS pads .site-bar with env(safe-area-inset-top) and the sides. */
import { useApp } from "../context";
import { Icon } from "./Icon";
import { isRunRoute, leaveRunQuestion } from "../router";

export function TopBar() {
  const { state, navigate, toggleTheme, pauseRunAndLeave } = useApp();
  const isDark = state.theme === "dark";
  const nextThemeLabel = isDark ? "Light mode" : "Dark mode";

  // The title leads to the start page. A round in progress is paused first, after a question.
  function goHome() {
    if (isRunRoute(state.route)) {
      if (window.confirm(leaveRunQuestion(state.exam !== null))) pauseRunAndLeave();
      return;
    }
    navigate({ name: "home" });
  }

  // Search, Help and Settings are not offered while a round is running (Search and Help show answers)
  function open(name: "search" | "help" | "settings") {
    if (isRunRoute(state.route)) {
      if (window.confirm(leaveRunQuestion(state.exam !== null))) {
        pauseRunAndLeave();
        navigate({ name });
      }
      return;
    }
    navigate({ name });
  }

  return (
    <header className="site-bar">
      <div className="site-bar-inner">
        <button className="site-brand" type="button" onClick={goHome}>
          CCAR-F Study
        </button>
        <span className="site-actions">
          <button
            className="site-link site-link-search"
            type="button"
            onClick={() => open("search")}
          >
            Search
          </button>
          <button className="site-link" type="button" onClick={() => open("help")}>
            Help
          </button>
          <button
            className="site-icon-button"
            type="button"
            aria-label="Settings"
            onClick={() => open("settings")}
          >
            <Icon name="gear" />
          </button>
          <button
            className="theme-toggle"
            type="button"
            aria-label={`Switch to ${nextThemeLabel.toLowerCase()}`}
            onClick={toggleTheme}
          >
            <svg
              className="icon theme-icon-moon"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
            </svg>
            <svg
              className="icon theme-icon-sun"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="4" />
              <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />
            </svg>
            <span className="theme-label">{nextThemeLabel}</span>
          </button>
        </span>
      </div>
    </header>
  );
}
