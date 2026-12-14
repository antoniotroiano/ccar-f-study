/* Navigation at the bottom of a phone (CSS hides it from 640 px up). Not shown while a round or exam runs.
   Safe areas: the CSS pads .tab-bar with env(safe-area-inset-bottom) and the sides. */
import { useApp } from "../context";
import { tabOfRoute, type Route, type TabName } from "../router";
import { Icon, type IconName } from "./Icon";

interface Tab {
  name: TabName;
  label: string;
  icon: IconName;
  route: Route;
}

const TABS: Tab[] = [
  { name: "home", label: "Home", icon: "home", route: { name: "home" } },
  { name: "learn", label: "Notes", icon: "book", route: { name: "learn", taskId: null } },
  { name: "cards", label: "Cards", icon: "cards", route: { name: "cards" } },
  { name: "stats", label: "Stats", icon: "chart", route: { name: "stats" } },
  { name: "search", label: "Search", icon: "search", route: { name: "search" } },
];

export function TabBar() {
  const { state, navigate } = useApp();
  const activeTab = tabOfRoute(state.route);

  return (
    <nav className="tab-bar" aria-label="Main">
      {TABS.map((tab) => (
        <button
          key={tab.name}
          className="tab"
          type="button"
          aria-current={tab.name === activeTab ? "page" : undefined}
          onClick={() => navigate(tab.route)}
        >
          <Icon name={tab.icon} />
          <span>{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}
