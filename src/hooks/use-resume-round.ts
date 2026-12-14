/* Resumes the paused round of a catalog. A round that no longer fits the catalog is discarded with a notice. */
import { useCallback } from "react";
import { useApp } from "../context";
import { pausedRoundOf } from "../round-flow";
import { clearRun } from "../storage";
import type { Catalog } from "../types";

export function useResumeRound() {
  const { dispatch, navigate } = useApp();
  return useCallback(
    (catalog: Catalog) => {
      const round = pausedRoundOf(catalog);
      if (!round) {
        clearRun(catalog.id);
        navigate(
          { name: "home" },
          "The paused round no longer matches the catalog and was discarded.",
        );
        return;
      }
      dispatch({ type: "startRound", round });
    },
    [dispatch, navigate],
  );
}
