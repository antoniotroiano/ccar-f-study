import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeCatalog, makeFullCatalog, makeQuestion } from "../test-helpers";
import { saveDiagnostics, saveProgress } from "../storage";
import {
  TEST_CATALOG,
  clickBackLink,
  clickButton,
  clickSectionLink,
  correctOption,
  renderApp,
} from "../test-render";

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
    clickSectionLink("Practice");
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
    clickButton("See your diagnostic");
    expect(screen.getByText(/^Taken /)).toBeInTheDocument();
    expect(screen.getByText("Start here")).toBeInTheDocument();
    expect(screen.getByText("1/4 right · 25 %")).toBeInTheDocument();
    expect(screen.getByText("Only 1 answer: a domain is rated from 2.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Take the diagnostic again" })).toBeInTheDocument();
  });

  it("says how long ago the result was taken, with the date beside it", () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 16, 12) });
    saveDiagnostics({ test: { t: SAVED_AT, perDomain: { D1: { correct: 1, wrong: 3 } } } });
    renderApp();
    clickButton("See your diagnostic");
    expect(screen.getByText("Taken 3 days ago")).toBeInTheDocument();
    expect(screen.getByText("13 Dec 2026")).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("calls a result older than 30 days out of date and leads with taking it again", () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2027, 0, 20, 12) });
    saveDiagnostics({ test: { t: SAVED_AT, perDomain: { D1: { correct: 1, wrong: 3 } } } });
    renderApp();
    clickButton("See your diagnostic");
    expect(screen.getByText("See where you stand now.")).toBeInTheDocument();
    const retake = screen.getAllByRole("button", { name: "Take the diagnostic again" });
    expect(retake).toHaveLength(1);
    expect(retake[0]).not.toHaveClass("secondary");
    expect(screen.getByRole("button", { name: "Practice D1 first" })).toHaveClass("secondary");
    vi.useRealTimers();
  });

  it("keeps a recent result as it is, with the lead button filled", () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 16, 12) });
    saveDiagnostics({ test: { t: SAVED_AT, perDomain: { D1: { correct: 1, wrong: 3 } } } });
    renderApp();
    clickButton("See your diagnostic");
    expect(screen.queryByText("See where you stand now.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Practice D1 first" })).not.toHaveClass("secondary");
    expect(screen.getByRole("button", { name: "Take the diagnostic again" })).toHaveClass(
      "secondary",
    );
    vi.useRealTimers();
  });

  it("offers to resume a paused diagnostic as the main action", () => {
    renderApp();
    clickButton("Start with a Diagnostic");
    clickButton(/Start diagnostic/);
    clickButton(/Pause/);
    clickSectionLink("Practice");
    clickButton("Diagnostic");
    expect(screen.getByText("Paused diagnostic")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start diagnostic (20 questions)" })).toHaveClass(
      "secondary",
    );
    clickButton("Resume diagnostic");
    expect(screen.getByRole("heading", { name: /Question 1 of \d+/ })).toBeInTheDocument();
  });

  it("shows no paused block when a paused round is not a diagnostic", () => {
    renderApp();
    clickButton("Practice");
    clickButton("5");
    clickButton("Start round");
    clickButton(/Pause/);
    clickSectionLink("Practice");
    clickButton("Diagnostic");
    expect(screen.queryByText("Paused diagnostic")).not.toBeInTheDocument();
  });

  it("leaves the Start with sentence to the lead button", () => {
    saveDiagnostics({
      test: {
        t: SAVED_AT,
        perDomain: { D1: { correct: 1, wrong: 3 }, D2: { correct: 2, wrong: 2 } },
      },
    });
    renderApp();
    clickButton("See your diagnostic");
    expect(screen.queryByText(/^Start with/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Practice D1 first" })).toBeInTheDocument();
  });

  it("puts the rows under a Where to start heading", () => {
    saveDiagnostics({ test: { t: SAVED_AT, perDomain: { D1: { correct: 1, wrong: 3 } } } });
    renderApp();
    clickButton("See your diagnostic");
    expect(screen.getByRole("heading", { name: "Where to start" })).toBeInTheDocument();
  });

  it("lists the weakest domain first and leads with one button for it", () => {
    saveDiagnostics({
      test: {
        t: SAVED_AT,
        perDomain: { D1: { correct: 3, wrong: 1 }, D2: { correct: 1, wrong: 3 } },
      },
    });
    renderApp();
    clickButton("See your diagnostic");
    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("D2");
    expect(rows[1]).toHaveTextContent("D1");
    expect(screen.getByRole("button", { name: "Practice D2 first" })).toBeInTheDocument();
  });

  it("offers no Practice link for a domain answered right throughout", () => {
    saveDiagnostics({
      test: {
        t: SAVED_AT,
        perDomain: { D1: { correct: 4, wrong: 0 }, D2: { correct: 1, wrong: 3 } },
      },
    });
    renderApp();
    clickButton("See your diagnostic");
    expect(screen.getByRole("button", { name: "Practice D2" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Practice D1" })).not.toBeInTheDocument();
  });

  it("has no lead button when everything was right", () => {
    saveDiagnostics({ test: { t: SAVED_AT, perDomain: { D1: { correct: 4, wrong: 0 } } } });
    renderApp();
    clickButton("See your diagnostic");
    expect(screen.queryByRole("button", { name: /first$/ })).not.toBeInTheDocument();
  });

  it("offers the saved result instead of a new diagnostic to a learner who has not started", () => {
    saveDiagnostics({ test: { t: SAVED_AT, perDomain: { D1: { correct: 1, wrong: 3 } } } });
    renderApp();
    expect(
      screen.queryByRole("button", { name: "Start with a Diagnostic" }),
    ).not.toBeInTheDocument();
    clickButton("See your diagnostic");
    expect(window.location.hash).toBe("#diagnostic");
  });

  it("says how few answers a domain has when it is not rated", () => {
    saveDiagnostics({
      test: {
        t: SAVED_AT,
        perDomain: { D1: { correct: 1, wrong: 3 }, D2: { correct: 0, wrong: 1 } },
      },
    });
    renderApp();
    clickButton("See your diagnostic");
    expect(screen.getByText("Only 1 answer: a domain is rated from 2.")).toBeInTheDocument();
  });

  it("does not warn about replacing a result before one exists", () => {
    renderApp();
    clickButton("Start with a Diagnostic");
    expect(screen.queryByText(/Finishing replaces the saved result/)).not.toBeInTheDocument();
  });

  it("tells that finishing replaces the saved result", () => {
    saveDiagnostics({ test: { t: SAVED_AT, perDomain: { D1: { correct: 1, wrong: 3 } } } });
    renderApp();
    clickButton("See your diagnostic");
    expect(screen.getByText(/Finishing replaces the saved result/)).toBeInTheDocument();
  });

  it("links to Practice when everything was right", () => {
    saveDiagnostics({ test: { t: SAVED_AT, perDomain: { D1: { correct: 4, wrong: 0 } } } });
    renderApp();
    clickButton("See your diagnostic");
    clickButton("Open Practice");
    expect(window.location.hash).toBe("#catalog/test");
  });

  it("practises a domain from its card", () => {
    saveDiagnostics({ test: { t: SAVED_AT, perDomain: { D1: { correct: 1, wrong: 3 } } } });
    renderApp([TEST_CATALOG]);
    clickButton("See your diagnostic");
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
