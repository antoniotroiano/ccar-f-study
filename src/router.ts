/* Hash routing. Addresses look like #home or #catalog/core-ccar-f.
   A round in progress ("run") and the result page cannot be rebuilt from an address, so they lead home. */

export type Route =
  | { name: "home" }
  | { name: "catalog"; catalogId: string }
  | { name: "run" }
  | { name: "end" }
  | { name: "search" }
  | { name: "help" }
  | { name: "stats" }
  | { name: "diagnostic" }
  | { name: "cards" }
  | { name: "learn"; taskId: string | null }; // the study notes, opened at one task statement when set

export const HOME_ROUTE: Route = { name: "home" };

export function routeToHash(route: Route): string {
  if (route.name === "catalog") return `#catalog/${encodeURIComponent(route.catalogId)}`;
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
    name === "stats" ||
    name === "diagnostic" ||
    name === "cards"
  ) {
    return { name };
  }
  if (name === "learn") {
    const taskId = rest.length > 0 ? safeDecode(rest.join("/")) : null;
    return { name: "learn", taskId: taskId || null };
  }
  if (name === "catalog") {
    const catalogId = safeDecode(rest.join("/"));
    if (catalogId !== null && catalogIds.includes(catalogId)) {
      return { name: "catalog", catalogId };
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

// The question before a running round or exam is left. It is saved and paused.
export function leaveRunQuestion(isExam: boolean): string {
  return `Leave the ${isExam ? "exam" : "round"}? It is saved and paused. Resume it from the start page.`;
}
