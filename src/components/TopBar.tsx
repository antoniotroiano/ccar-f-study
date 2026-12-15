/* Bar at the top of every screen: the title (leads home) and, from 640 px up, the places and the theme switch.
   Practice is a menu (PracticeMenu) with the ways to practise; the other places are plain links.
   On a phone the places live in the tab bar and behind its "More" tab.
   On Home and Stats the bar has the dark ground of the header (class site-bar-home) and takes its light colours.
   On Home the title is the header's own, so the bar hides it from 640 px up (class site-bar-home-title).
   During a round or exam (class site-bar-run) the links are muted, so they do not compete with the question.
   Safe areas: the CSS pads .site-bar with env(safe-area-inset-top) and the sides. */
import { useApp } from "../context";
import { mainItems, MORE_ITEMS } from "../nav";
import { HOME_ROUTE, isRunRoute, navOfRoute } from "../router";
import { Icon } from "./Icon";
import { NavLink } from "./NavLink";
import { PracticeMenu } from "./PracticeMenu";

export function TopBar() {
  const { state, toggleTheme } = useApp();
  const isDark = state.theme === "dark";
  const nextThemeLabel = isDark ? "light mode" : "dark mode";
  const currentNav = navOfRoute(state.route);
  // Home and Stats open with the dark deck, so the bar takes its light colours there
  const onDeck = currentNav === "home" || currentNav === "stats";
  // Home is the title, so the links start with the study places; Practice is a menu of its own
  const [, ...afterPractice] = mainItems().filter((item) => item.name !== "home");
  const links = [...afterPractice, ...MORE_ITEMS];

  return (
    <header
      className={`site-bar${onDeck ? " site-bar-home" : ""}${currentNav === "home" ? " site-bar-home-title" : ""}${isRunRoute(state.route) ? " site-bar-run" : ""}`}
    >
      <div className="site-bar-inner">
        <NavLink className="site-brand" route={HOME_ROUTE} isCurrent={currentNav === "home"}>
          <span>
            CCAR-F <strong>Study</strong>
          </span>
        </NavLink>
        <span className="site-actions">
          <nav className="site-nav" aria-label="Sections">
            <PracticeMenu isCurrent={currentNav === "practice"} />
            {links.map((item) => (
              <NavLink
                key={item.name}
                className="site-link"
                route={item.route}
                isCurrent={item.name === currentNav}
                keyShortcut={item.name === "search" && state.settings.shortcuts ? "/" : undefined}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <button
            className="theme-toggle"
            type="button"
            aria-label={`Switch to ${nextThemeLabel}`}
            onClick={toggleTheme}
          >
            <span className="theme-icon-moon">
              <Icon name="moon" />
            </span>
            <span className="theme-icon-sun">
              <Icon name="sun" />
            </span>
          </button>
        </span>
      </div>
    </header>
  );
}
