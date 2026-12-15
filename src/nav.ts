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

export const PRACTICE_ROUTE: Route = { name: "practice" };

// The Questions page of the main catalog, where the rounds start. Catalogs made from another one share its progress,
// so only the source catalogs count (as on the start page).
export function practiceRoute(catalogs: Catalog[]): Route {
  const main = catalogs.find((catalog) => !catalog.progressId);
  return main ? { name: "catalog", catalogId: main.id } : HOME_ROUTE;
}

// Tabs of the phone bar, links of the top bar from 640 px up
export function mainItems(): NavItem[] {
  return [
    { name: "home", label: "Home", icon: "home", route: HOME_ROUTE },
    { name: "practice", label: "Practice", icon: "play", route: PRACTICE_ROUTE },
    { name: "learn", label: "Notes", icon: "book", route: { name: "learn", taskId: null } },
    { name: "stats", label: "Stats", icon: "chart", route: { name: "stats" } },
  ];
}

// Behind the "More" tab on a phone, in the top bar from 640 px up
export const MORE_ITEMS: NavItem[] = [
  { name: "search", label: "Search", icon: "search", route: { name: "search" } },
  { name: "help", label: "Help", icon: "help", route: { name: "help" } },
  { name: "settings", label: "Settings", icon: "gear", route: { name: "settings" } },
];

/* The ways to practise: the menu of Practice in the top bar and the tiles of its overview page */
export type PracticeEntryName =
  "diagnostic" | "questions" | "exam" | "browse" | "cards" | "glossary";
export type PracticeGroup = "Test yourself" | "Learn";

export interface PracticeEntry {
  name: PracticeEntryName;
  label: string;
  icon: IconName;
  group: PracticeGroup;
  hint: string; // one line for the tile
  inMenu: boolean; // whether the menu repeats the hint (only where the name does not say enough)
  route: Route;
}

export const PRACTICE_GROUPS: PracticeGroup[] = ["Test yourself", "Learn"];

export function practiceEntries(catalogs: Catalog[]): PracticeEntry[] {
  const questions = practiceRoute(catalogs);
  const main = questions.name === "catalog" ? questions.catalogId : null;
  const exam: Route = main ? { name: "catalog", catalogId: main, view: "exam" } : HOME_ROUTE;
  return [
    {
      name: "diagnostic",
      label: "Diagnostic",
      icon: "target",
      group: "Test yourself",
      hint: "Where do you stand? About 20 questions across all domains.",
      inMenu: true,
      route: { name: "diagnostic" },
    },
    {
      name: "questions",
      label: "Questions",
      icon: "play",
      group: "Test yourself",
      hint: "Rounds of mixed, weak or starred questions.",
      inMenu: true,
      route: questions,
    },
    {
      name: "exam",
      label: "Mock exam",
      icon: "timer",
      group: "Test yourself",
      hint: "60 questions, 120 minutes, like the real one.",
      inMenu: false,
      route: exam,
    },
    {
      name: "browse",
      label: "Browse",
      icon: "list",
      group: "Learn",
      hint: "Read all questions with their answers.",
      inMenu: false,
      route: { name: "browse" },
    },
    {
      name: "cards",
      label: "Cards",
      icon: "cards",
      group: "Learn",
      hint: "Fact cards. Nothing is saved.",
      inMenu: false,
      route: { name: "cards" },
    },
    {
      name: "glossary",
      label: "Glossary",
      icon: "glossary",
      group: "Learn",
      hint: "Key terms to look up and practise.",
      inMenu: false,
      route: { name: "glossary" },
    },
  ];
}

// The entry a route stands for, so the menu and the overview can mark where the learner is
export function practiceEntryOfRoute(route: Route): PracticeEntryName | null {
  switch (route.name) {
    case "diagnostic":
    case "browse":
    case "cards":
    case "glossary":
      return route.name;
    case "catalog":
      return route.view === "exam" ? "exam" : "questions";
    default:
      return null;
  }
}

export interface PracticeTagContext {
  hasDiagnostic: boolean; // a diagnostic result is stored
  glossarySeen: number;
  glossaryTotal: number;
}

// The small mark next to an entry, or null: "Start here" until the diagnostic was done, and how far the glossary is
export function practiceEntryTag(
  name: PracticeEntryName,
  context: PracticeTagContext,
): string | null {
  if (name === "diagnostic") return context.hasDiagnostic ? null : "Start here";
  if (name === "glossary" && context.glossarySeen > 0) {
    return `${context.glossarySeen} of ${context.glossaryTotal}`;
  }
  return null;
}
