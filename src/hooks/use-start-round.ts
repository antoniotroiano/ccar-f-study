/* Starts a learning round from any screen. A paused round of the catalog is replaced only after a question. */
import { useCallback } from "react";
import { useApp } from "../context";
import { pausedRoundOf, startNewRound } from "../round-flow";
import type { Catalog, RoundMode } from "../types";

const REPLACE_PAUSED_QUESTION = "Starting a new round replaces your paused round. Continue?";

const REPLACE_OPTIONS = { confirmLabel: "Replace" };

export function useStartRound() {
  const { dispatch, navigate, flowContext, confirm } = useApp();
  return useCallback(
    async (catalog: Catalog, domainFilter: string, length: number, mode: RoundMode) => {
      if (pausedRoundOf(catalog) && !(await confirm(REPLACE_PAUSED_QUESTION, REPLACE_OPTIONS)))
        return;
      const result = startNewRound(catalog, domainFilter, length, mode, flowContext);
      if ("message" in result) navigate({ name: "home" }, result.message);
      else dispatch({ type: "startRound", round: result.round });
    },
    [dispatch, navigate, flowContext, confirm],
  );
}
