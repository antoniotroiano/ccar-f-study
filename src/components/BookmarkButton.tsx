/* The star of a question. The state is read from the stored progress, so it is the same in a round, a review and the
   list of all questions. Give the component a key of the question, so that it reads again for the next one. */
import { useState } from "react";
import { useApp } from "../context";
import { SAVE_ERROR_MESSAGE, toggleBookmark } from "../round-flow";
import { dataId, isBookmarked, loadProgress } from "../storage";
import type { Catalog } from "../types";
import { Icon } from "./Icon";

interface BookmarkButtonProps {
  catalog: Catalog;
  questionId: string;
  onChange?: () => void; // the list around a star may need to draw again
}

export function BookmarkButton({ catalog, questionId, onChange }: BookmarkButtonProps) {
  const { showToast, announce } = useApp();
  const [isOn, setIsOn] = useState(() => isBookmarked(loadProgress(), dataId(catalog), questionId));

  function toggle() {
    const next = !isOn;
    if (!toggleBookmark(catalog, questionId, next)) {
      showToast(SAVE_ERROR_MESSAGE);
      return;
    }
    setIsOn(next);
    onChange?.();
    announce(next ? "Question starred" : "Star removed");
  }

  return (
    <button
      className="bookmark-button"
      type="button"
      aria-pressed={isOn}
      aria-label="Star this question"
      onClick={toggle}
    >
      <Icon name="star" />
      <span className="bookmark-label">{isOn ? "Starred" : "Star"}</span>
    </button>
  );
}
