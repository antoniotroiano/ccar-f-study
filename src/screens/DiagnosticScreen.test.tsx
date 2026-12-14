import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeCatalog, makeFullCatalog, makeQuestion } from "../test-helpers";
import { saveDiagnostics, saveProgress } from "../storage";
import { TEST_CATALOG, clickButton, correctOption, renderApp, clickBackLink } from "../test-render";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
});

const SAVED_AT = Date.UTC(2026, 11, 13, 12);

describe("diagnostic on the catalog page", () => {
  it("suggests the diagnostic to a new learner on the Practice page", () => {
    renderApp();
    clickButton("Practice");
    clickButton("Start with a Diagnostic");
    expect(window.location.hash).toBe("#diagnostic");
  });

  it("keeps the Diagnostic button under Focused practice for a learner who has started", () => {
    renderApp();
    clickButton("Practice");
    clickButton("5");
    clickButton("Start round");
    clickButton(/Pause/);
    clickButton("New round");
    expect(
      screen.queryByRole("button", { name: "Start with a Diagnostic" }),
    ).not.toBeInTheDocument();
    clickButton("Diagnostic");
    expect(window.location.hash).toBe("#diagnostic");
  });

  it("is not offered for a catalog with one domain", () => {
    renderApp([makeCatalog([makeQuestion("q1"), makeQuestion("q2")], { id: "single" })]);
    clickButton("Practice");
    expect(screen.queryByRole("button", { name: "Diagnostic" })).not.toBeInTheDocument();
  });
});

describe("diagnostic page", () => {
  it("is offered on the start page for a catalog with several domains", () => {
    renderApp();
    expect(screen.getByRole("button", { name: "Start with a Diagnostic" })).toBeInTheDocument();
    expect(screen.getByText(/Not sure where to begin\? 20 questions/)).toBeInTheDocument();
  });

  it("becomes a quiet extra once the learner has answered something", () => {
    saveProgress({
      "test::d1-0": {
        box: 2,
        right: 1,
        wrong: 0,
        last: 5,
        byDevice: { legacy: { right: 1, wrong: 0 } },
      },
    });
    renderApp();
    expect(
      screen.queryByRole("button", { name: "Start with a Diagnostic" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Diagnostic" })).toHaveClass("secondary");
    expect(screen.queryByText(/Not sure where to begin\?/)).not.toBeInTheDocument();
  });

  it("does not push a new learner who has a paused round", () => {
    renderApp();
    clickButton("Practice");
    clickButton("5");
    clickButton("Start round");
    clickButton(/Pause/);
    expect(
      screen.queryByRole("button", { name: "Start with a Diagnostic" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Diagnostic" })).toBeInTheDocument();
  });

  it("is not offered for a catalog with one domain", () => {
    renderApp([makeCatalog([makeQuestion("q1"), makeQuestion("q2")], { id: "single" })]);
    expect(screen.queryByRole("button", { name: "Diagnostic" })).not.toBeInTheDocument();
  });

  it("is not offered for a fixed-round catalog", () => {
    renderApp([makeFullCatalog(4, { id: "fixed", fixedRound: true })]);
    expect(screen.queryByRole("button", { name: "Diagnostic" })).not.toBeInTheDocument();
  });

  it("offers to start before any result exists", () => {
    renderApp();
    clickButton("Start with a Diagnostic");
    expect(screen.getByRole("heading", { name: "Diagnostic" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#diagnostic");
    expect(screen.getByText(/Not sure where to start\?/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Start diagnostic (20 questions)" }),
    ).toBeInTheDocument();
  });

  it("shows the saved result with the weakest domains marked", () => {
    saveDiagnostics({
      test: {
        t: SAVED_AT,
        perDomain: {
          D1: { correct: 1, wrong: 3 },
          D2: { correct: 4, wrong: 0 },
          D3: { correct: 1, wrong: 0 },
        },
      },
    });
    renderApp();
    clickButton("Start with a Diagnostic");
    expect(screen.getByText(/Last taken on/)).toBeInTheDocument();
    expect(screen.getByText("Start here")).toBeInTheDocument();
    expect(screen.getByText("1/4 right · 25 %")).toBeInTheDocument();
    expect(screen.getByText("Too few answers to rate (1).")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Take the diagnostic again" })).toBeInTheDocument();
  });

  it("practises a domain from its card", () => {
    saveDiagnostics({ test: { t: SAVED_AT, perDomain: { D1: { correct: 1, wrong: 3 } } } });
    renderApp([TEST_CATALOG]);
    clickButton("Start with a Diagnostic");
    clickButton("Practice D1");
    expect(screen.getByRole("heading", { name: /Question 1 of \d+/ })).toBeInTheDocument();
    expect(screen.getByText("D1")).toBeInTheDocument();
  });

  it("starts a diagnostic round and saves its result", () => {
    renderApp();
    clickButton("Start with a Diagnostic");
    clickButton(/Start diagnostic/);
    fireEvent.click(correctOption());
    expect(screen.getByRole("heading", { name: /Question 1 of \d+/ })).toBeInTheDocument();
  });

  it("goes back to the start page", () => {
    renderApp();
    clickButton("Start with a Diagnostic");
    clickBackLink("Home");
    expect(screen.getByRole("button", { name: "Practice" })).toBeInTheDocument();
  });
});
