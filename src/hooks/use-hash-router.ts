/* Keeps the browser history and the route in the app state in step.
   Back out of a round asks first and pauses the round. There is no way forward into a round. */
import { useEffect, useRef } from "react";
import { useApp } from "../context";
import {
  historyMethod,
  isRunRoute,
  leaveRunQuestion,
  routeFromHash,
  routeToHash,
  type Route,
} from "../router";

export function useHashRouter(): void {
  const { state, navigate, pauseRunAndLeave } = useApp();
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });
  // the route the history already shows: set by this hook or by a popstate
  const shownRoute = useRef<Route | null>(null);
  const isHistoryOn = useRef(true);

  useEffect(() => {
    if (!isHistoryOn.current) return;
    const route = state.route;
    const previous = shownRoute.current;
    if (previous !== null && routeToHash(previous) === routeToHash(route)) return;
    try {
      const method = historyMethod(previous, route);
      window.history[method === "push" ? "pushState" : "replaceState"](
        { route },
        "",
        routeToHash(route),
      );
    } catch {
      isHistoryOn.current = false; // the browser refuses pushState: the app still works without history
    }
    shownRoute.current = route;
  }, [state.route]);

  useEffect(() => {
    function onPopState() {
      const current = stateRef.current;
      const target = routeFromHash(
        window.location.hash,
        current.catalogs.map((catalog) => catalog.id),
      );
      if (isRunRoute(current.route)) {
        if (!window.confirm(leaveRunQuestion(current.exam !== null))) {
          // stay: put the run entry back on top
          try {
            window.history.pushState({ route: current.route }, "", routeToHash(current.route));
          } catch {
            isHistoryOn.current = false;
          }
          return;
        }
        shownRoute.current = target;
        pauseRunAndLeave(true);
        if (target.name !== "home") navigate(target);
      } else {
        shownRoute.current = target;
        navigate(target);
      }
      // an entry that could not be rebuilt now shows the start page: make the address say so
      if (target.name === "home" && window.location.hash !== routeToHash(target)) {
        try {
          window.history.replaceState({ route: target }, "", routeToHash(target));
        } catch {
          isHistoryOn.current = false;
        }
      }
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [navigate, pauseRunAndLeave]);
}
