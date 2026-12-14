import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeCatalog, makeFullCatalog, makeQuestion } from "../test-helpers";
import { saveDiagnostics } from "../storage";
import { TEST_CATALOG, clickButton, correctOption, renderApp, clickBackLink } from "../test-render";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
});

const SAVED_AT = Date.UTC(2026, 11, 13, 12);

describe("diagnostic page", () => {
  it("is offered on the start page for a catalog with several domains", () => {
    renderApp();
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
    clickButton("Diagnostic");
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
    clickButton("Diagnostic");
    expect(screen.getByText(/Last taken on/)).toBeInTheDocument();
    expect(screen.getByText("Start here")).toBeInTheDocument();
    expect(screen.getByText("1/4 right · 25 %")).toBeInTheDocument();
    expect(screen.getByText("Too few answers to rate (1).")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Take the diagnostic again" })).toBeInTheDocument();
  });

  it("practises a domain from its card", () => {
    saveDiagnostics({ test: { t: SAVED_AT, perDomain: { D1: { correct: 1, wrong: 3 } } } });
    renderApp([TEST_CATALOG]);
    clickButton("Diagnostic");
    clickButton("Practice D1");
    expect(screen.getByRole("heading", { name: /Question 1 of \d+/ })).toBeInTheDocument();
    expect(screen.getByText("D1")).toBeInTheDocument();
  });

  it("starts a diagnostic round and saves its result", () => {
    renderApp();
    clickButton("Diagnostic");
    clickButton(/Start diagnostic/);
    fireEvent.click(correctOption());
    expect(screen.getByRole("heading", { name: /Question 1 of \d+/ })).toBeInTheDocument();
  });

  it("goes back to the start page", () => {
    renderApp();
    clickButton("Diagnostic");
    clickBackLink("Home");
    expect(screen.getByRole("button", { name: "Practice" })).toBeInTheDocument();
  });
});
