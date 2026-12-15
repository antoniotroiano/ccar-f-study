/* The places of the navigation, shared by the tab bar, the "More" sheet and the top bar */
import type { IconName } from "./components/Icon";
import { HOME_ROUTE, type NavName, type Route } from "./router";
import type { Catalog } from "./types";

export interface NavItem {
  name: NavName;
  label: string;
  icon: IconName;
  route: Route;
}

// Practice leads to the page of the main catalog, where the round, the exam and the diagnostic start.
// Catalogs made from another one share its progress, so only the source catalogs count (as on the start page).
export function practiceRoute(catalogs: Catalog[]): Route {
  const main = catalogs.find((catalog) => !catalog.progressId);
  return main ? { name: "catalog", catalogId: main.id } : HOME_ROUTE;
}

// Tabs of the phone bar, links of the top bar from 640 px up
export function mainItems(catalogs: Catalog[]): NavItem[] {
  return [
    { name: "home", label: "Home", icon: "home", route: HOME_ROUTE },
    { name: "practice", label: "Practice", icon: "play", route: practiceRoute(catalogs) },
    { name: "learn", label: "Notes", icon: "book", route: { name: "learn", taskId: null } },
    { name: "stats", label: "Stats", icon: "chart", route: { name: "stats" } },
  ];
}

// Behind the "More" tab on a phone, in the top bar from 640 px up
export const MORE_ITEMS: NavItem[] = [
  { name: "browse", label: "Browse", icon: "list", route: { name: "browse" } },
  { name: "cards", label: "Cards", icon: "cards", route: { name: "cards" } },
  { name: "search", label: "Search", icon: "search", route: { name: "search" } },
  { name: "help", label: "Help", icon: "help", route: { name: "help" } },
  { name: "settings", label: "Settings", icon: "gear", route: { name: "settings" } },
];
