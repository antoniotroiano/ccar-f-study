/* One run screen for every kind of round. These tests start a round of each mode through the app and compare what the
   run screen shows, so a design change made for one mode (or a branch on round.mode in the run screen) fails here. */
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { saveProgress } from "../storage";
import { TEST_CATALOG, clickButton, renderApp, wrongOption } from "../test-render";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

interface RunLayout {
  bars: string[];
  hasProgressMarks: boolean;
  hasPause: boolean;
  hasOverview: boolean;
  optionCount: number;
}

function classesOf(selector: string): string[] {
  const root = document.querySelector(selector);
  if (!root) return [];
  const classes = new Set<string>();
  root
    .querySelectorAll("*")
    .forEach((element) => element.classList.forEach((name) => classes.add(name)));
  return [...classes].sort();
}

// What the run screen is made of, without the words of the question
function runLayout(): RunLayout {
  return {
    bars: [...classesOf(".topbar"), ...classesOf(".action-bar")],
    hasProgressMarks: document.querySelector(".progress-marks") !== null,
    hasPause: screen.queryByRole("button", { name: /Pause/ }) !== null,
    hasOverview: screen.queryByRole("button", { name: /Overview|\d+\/\d+/ }) !== null,
    optionCount: document.querySelectorAll(".option").length,
  };
}

function startMixedRound(): RunLayout {
  renderApp();
  clickButton("Practice");
  clickButton("5");
  clickButton("Start round");
  return runLayout();
}

function startDiagnostic(): RunLayout {
  renderApp();
  clickButton("Start with a Diagnostic");
  clickButton(/Start diagnostic/);
  return runLayout();
}

function startMistakesRound(): RunLayout {
  const question = TEST_CATALOG.questions[0];
  saveProgress({
    [`${TEST_CATALOG.id}::${question?.id}`]: {
      box: 1,
      right: 0,
      wrong: 1,
      last: 1,
      byDevice: { legacy: { right: 0, wrong: 1 } },
    },
  });
  renderApp();
  clickButton("Practice");
  clickButton(/Practice my mistakes/);
  return runLayout();
}

describe("the run screen of every round mode", () => {
  it("is the same screen for a mixed round, a mistakes round and a diagnostic", () => {
    const mixed = startMixedRound();
    cleanup();
    localStorage.clear();
    const diagnostic = startDiagnostic();
    cleanup();
    localStorage.clear();
    const mistakes = startMistakesRound();

    expect(mixed.hasProgressMarks).toBe(true);
    expect(mixed.hasPause).toBe(true);
    expect(mixed.optionCount).toBeGreaterThan(0);
    expect(diagnostic).toEqual(mixed);
    expect(mistakes).toEqual(mixed);
  });
});

describe("the progress marks of a round", () => {
  const marks = () => ({
    segments: document.querySelectorAll(".progress-marks .segment").length,
    dots: document.querySelectorAll(".progress-marks .dot").length,
  });

  it("are one thin segment per question in a short round", () => {
    startMixedRound();
    expect(marks()).toEqual({ segments: 5, dots: 0 });
  });

  it("are thin segments too in a longer round such as the diagnostic", () => {
    startDiagnostic();
    const { segments, dots } = marks();
    expect(segments).toBeGreaterThan(12);
    expect(dots).toBe(0);
  });

  it("mark a wrong answer by a taller hatched segment, not by colour alone", () => {
    startMixedRound();
    fireEvent.click(wrongOption());
    expect(document.querySelectorAll(".progress-marks .segment.wrong")).toHaveLength(1);
  });
});
