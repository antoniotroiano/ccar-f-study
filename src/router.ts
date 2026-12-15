/* Hash routing. Addresses look like #home or #catalog/core-ccar-f.
   A round in progress ("run") and the result page cannot be rebuilt from an address, so they lead home. */

export type Route =
  | { name: "home" }
  | { name: "practice" } // overview of the ways to practise
  | { name: "catalog"; catalogId: string; view?: "exam" } // the Questions page, or its mock exam view
  | { name: "run" }
  | { name: "end" }
  | { name: "search" }
  | { name: "help" }
  | { name: "settings" }
  | { name: "stats" }
  | { name: "diagnostic" }
  | { name: "cards" }
  | { name: "browse" }
  | { name: "glossary" }
  | { name: "badges" } // milestones, worked out from the stored data
  | { name: "learn"; taskId: string | null }; // the study notes, opened at one task statement when set

export const HOME_ROUTE: Route = { name: "home" };

export function routeToHash(route: Route): string {
  if (route.name === "catalog") {
    const id = encodeURIComponent(route.catalogId);
    return route.view === "exam" ? `#catalog/${id}/exam` : `#catalog/${id}`;
  }
  if (route.name === "learn" && route.taskId !== null) {
    return `#learn/${encodeURIComponent(route.taskId)}`;
  }
  return `#${route.name}`;
}

// A hand-typed address can hold a broken escape such as %E0%A4%A
function safeDecode(text: string): string | null {
  try {
    return decodeURIComponent(text);
  } catch {
    return null;
  }
}

// Unknown addresses, a catalog that does not exist, and routes that cannot be rebuilt all give home.
export function routeFromHash(hash: string, catalogIds: string[]): Route {
  const [name = "", ...rest] = hash.replace(/^#/, "").split("/");
  if (
    name === "search" ||
    name === "help" ||
    name === "settings" ||
    name === "stats" ||
    name === "practice" ||
    name === "diagnostic" ||
    name === "cards" ||
    name === "browse" ||
    name === "glossary" ||
    name === "badges"
  ) {
    return { name };
  }
  if (name === "learn") {
    const taskId = rest.length > 0 ? safeDecode(rest.join("/")) : null;
    return { name: "learn", taskId: taskId || null };
  }
  if (name === "catalog") {
    // The id is written with its slashes escaped, so a last segment "exam" is the view and never a part of the id
    const hasExamView = rest.length > 1 && rest[rest.length - 1] === "exam";
    const catalogId = safeDecode((hasExamView ? rest.slice(0, -1) : rest).join("/"));
    if (catalogId !== null && catalogIds.includes(catalogId)) {
      return hasExamView
        ? { name: "catalog", catalogId, view: "exam" }
        : { name: "catalog", catalogId };
    }
  }
  return HOME_ROUTE;
}

export function isSameRoute(a: Route, b: Route): boolean {
  return routeToHash(a) === routeToHash(b);
}

/* One history entry per screen, so Back and Forward step through the app. A run keeps one entry for all its
   questions, and a finished or left run replaces its own entry instead of piling up. */
export function historyMethod(previous: Route | null, next: Route): "push" | "replace" {
  if (previous === null) return "replace";
  if (isSameRoute(previous, next) || previous.name === "run") return "replace";
  return "push";
}

export function isRunRoute(route: Route): boolean {
  return route.name === "run";
}

/* The places the navigation links to. Phones show four of them as tabs and the rest behind "More". */
export type NavName = "home" | "practice" | "learn" | "stats" | "search" | "help" | "settings";

// Everything that is a way to practise belongs to Practice: its overview, the Questions page with the mock exam and the
// diagnostic, Browse, Cards and Glossary. Badges belong to Stats. A run and the result belong to no place.
export function navOfRoute(route: Route): NavName | null {
  switch (route.name) {
    case "home":
      return "home";
    case "practice":
    case "catalog":
    case "diagnostic":
    case "browse":
    case "cards":
    case "glossary":
      return "practice";
    case "stats":
    case "badges":
      return "stats";
    case "learn":
    case "search":
    case "help":
    case "settings":
      return route.name;
    default:
      return null;
  }
}

/* The five tabs of the bar at the bottom of a phone */
export type TabName = "home" | "practice" | "learn" | "stats" | "more";

// Search, Help and Settings are behind the "More" tab
export function tabOfRoute(route: Route): TabName | null {
  const nav = navOfRoute(route);
  if (nav === null) return null;
  return nav === "search" || nav === "help" || nav === "settings" ? "more" : nav;
}

// A running round, an exam and the result have their own bars, and a tab change would leave the run
export function showsTabBar(route: Route): boolean {
  return route.name !== "run" && route.name !== "end";
}

// The question before a running round or exam is left. It is saved and paused.
export function leaveRunQuestion(isExam: boolean): string {
  return `Leave the ${isExam ? "exam" : "round"}? It is saved and paused. Resume it from Home.`;
}
