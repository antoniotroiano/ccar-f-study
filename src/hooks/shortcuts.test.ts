import { describe, expect, it } from "vitest";
import { isSearchShortcut, shortcutSelectors } from "./shortcuts";

describe("shortcutSelectors", () => {
  it("lets a letter choose the option at that position", () => {
    expect(shortcutSelectors("a", "BODY", true)).toEqual([
      '[data-action="answer"][data-option-index="0"]',
    ]);
    expect(shortcutSelectors("D", "BODY", true)).toEqual([
      '[data-action="answer"][data-option-index="3"]',
    ]);
  });

  it("lets 1, 2 and 3 rate with Guessed, Unsure and Sure", () => {
    expect(shortcutSelectors("1", "BODY", true)).toEqual([
      '[data-action="rate"][data-rating="guessed"]',
    ]);
    expect(shortcutSelectors("2", "BODY", true)).toEqual([
      '[data-action="rate"][data-rating="unsure"]',
    ]);
    expect(shortcutSelectors("3", "BODY", true)).toEqual([
      '[data-action="rate"][data-rating="sure"]',
    ]);
  });

  it("does nothing for 4, which only the exam screens use", () => {
    expect(shortcutSelectors("4", "BODY", true)).toEqual([]);
  });

  it("never lets Enter rate: it only checks, continues or opens the exam overview", () => {
    const selectors = shortcutSelectors("Enter", "BODY", true);
    expect(selectors).toEqual([
      '.action-bar [data-action="check-answer"]',
      '.action-bar [data-action="next"]',
      '.action-bar [data-action="overview"]',
    ]);
    expect(selectors.join(" ")).not.toContain("rate");
  });

  it("leaves Enter to a focused button, summary or link", () => {
    for (const tag of ["BUTTON", "SUMMARY", "A"]) {
      expect(shortcutSelectors("Enter", tag, true)).toEqual([]);
    }
  });

  it("navigates with the arrow keys", () => {
    expect(shortcutSelectors("ArrowLeft", "BODY", true)).toEqual(['[data-action="prev"]']);
    expect(shortcutSelectors("ArrowRight", "BODY", true)).toEqual(['[data-action="next"]']);
  });

  it("ignores everything while typing in a field", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(shortcutSelectors("a", tag, true)).toEqual([]);
      expect(shortcutSelectors("Enter", tag, true)).toEqual([]);
    }
  });

  it("switches letters and digits off but keeps Enter and the arrows", () => {
    expect(shortcutSelectors("a", "BODY", false)).toEqual([]);
    expect(shortcutSelectors("1", "BODY", false)).toEqual([]);
    expect(shortcutSelectors("Enter", "BODY", false)).not.toEqual([]);
    expect(shortcutSelectors("ArrowRight", "BODY", false)).not.toEqual([]);
  });

  it("ignores other keys", () => {
    expect(shortcutSelectors("g", "BODY", true)).toEqual([]);
    expect(shortcutSelectors("Escape", "BODY", true)).toEqual([]);
  });
});

describe("isSearchShortcut", () => {
  it("opens Search on the slash key", () => {
    expect(isSearchShortcut("/", "BODY", true, false)).toBe(true);
  });

  it("ignores other keys", () => {
    expect(isSearchShortcut("s", "BODY", true, false)).toBe(false);
  });

  it("stays quiet in a text field, so a slash can be typed", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(isSearchShortcut("/", tag, true, false)).toBe(false);
    }
  });

  it("follows the setting that switches single-key shortcuts off", () => {
    expect(isSearchShortcut("/", "BODY", false, false)).toBe(false);
  });

  it("does nothing while a round runs", () => {
    expect(isSearchShortcut("/", "BODY", true, true)).toBe(false);
  });
});
