/* Keyboard shortcuts. "/" opens Search on every screen but a running round. On question screens: A-F choose, 1-3 rate, Enter checks or continues
   (on the last exam question it opens the overview; never rates: a rating changes the boxes), arrows navigate. */
import { useEffect } from "react";
import { useApp } from "../context";
import { isRunRoute } from "../router";

const RATING_KEYS = ["guessed", "unsure", "sure"] as const;
const INPUT_TAGS = ["INPUT", "TEXTAREA", "SELECT"];
const ENTER_SKIPS_TAGS = ["BUTTON", "SUMMARY", "A"];

const bySelector = (action: string, extra = "") => `[data-action="${action}"]${extra}`;
const inBar = (action: string) => `.action-bar ${bySelector(action)}`;

/* The buttons a key would press, in order of preference. Empty when the key does nothing.
   The single-key shortcuts (letters, digits) can be switched off (WCAG 2.1.4); Enter and the arrows stay. */
export function shortcutSelectors(
  rawKey: string,
  tagName: string,
  isSingleKeyOn: boolean,
): string[] {
  if (INPUT_TAGS.includes(tagName)) return [];
  const key = rawKey.toLowerCase();
  const isSingleKey = /^[a-f1-4]$/.test(key);
  if (isSingleKey && !isSingleKeyOn) return [];

  if (/^[a-f]$/.test(key)) {
    return [bySelector("answer", `[data-option-index="${key.charCodeAt(0) - 97}"]`)];
  }
  const rating = RATING_KEYS[Number(key) - 1];
  if (rating && /^[1-3]$/.test(key)) return [bySelector("rate", `[data-rating="${rating}"]`)];
  if (key === "arrowleft") return [bySelector("prev")];
  if (key === "arrowright") return [bySelector("next")];
  if (key === "enter" && !ENTER_SKIPS_TAGS.includes(tagName)) {
    return [inBar("check-answer"), inBar("next"), inBar("overview")];
  }
  return [];
}

// Keys typed in a dialog of the app (a question) belong to the dialog
const isInDialog = (target: EventTarget | null) =>
  target instanceof Element && target.closest("[aria-modal='true']") !== null;

function clickEnabled(selector: string): boolean {
  const button = document.querySelector<HTMLButtonElement>(selector);
  if (!button || button.disabled || button.getAttribute("aria-disabled") === "true") return false;
  button.click();
  return true;
}

export function useQuestionShortcuts(isActive: boolean): void {
  const { state } = useApp();
  const isSingleKeyOn = state.settings.shortcuts;

  useEffect(() => {
    if (!isActive) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (!document.querySelector(".action-bar") || isInDialog(event.target)) return;
      const tag = event.target instanceof Element ? event.target.tagName : "";
      const selectors = shortcutSelectors(event.key, tag, isSingleKeyOn);
      if (selectors.some(clickEnabled)) event.preventDefault();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isActive, isSingleKeyOn]);
}

/* "/" opens Search. A single-key shortcut, so it follows the same setting as the letters (WCAG 2.1.4). */
export function isSearchShortcut(
  key: string,
  tagName: string,
  isSingleKeyOn: boolean,
  isRunning: boolean,
): boolean {
  return key === "/" && isSingleKeyOn && !isRunning && !INPUT_TAGS.includes(tagName);
}

export function useSearchShortcut(): void {
  const { state, navigate } = useApp();
  const isSingleKeyOn = state.settings.shortcuts;
  const isRunning = isRunRoute(state.route);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isInDialog(event.target)) return;
      const tag = event.target instanceof Element ? event.target.tagName : "";
      if (!isSearchShortcut(event.key, tag, isSingleKeyOn, isRunning)) return;
      event.preventDefault();
      navigate({ name: "search" });
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isSingleKeyOn, isRunning, navigate]);
}
