import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { KEY_DIAGNOSTIC, loadDiagnostics } from "../storage";
import { clickButton, correctOption, renderApp, wrongOption } from "../test-render";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
});

function startRound() {
  clickButton("Practice");
  clickButton("5");
  clickButton("Start round");
}

// answers every question of the shown round; right ones are rated "Sure"
function finishRound(isCorrect: boolean) {
  for (let step = 0; step < 5; step++) {
    fireEvent.click(isCorrect ? correctOption() : wrongOption());
    if (isCorrect) clickButton("Sure");
    clickButton(step === 4 ? "Show results" : "Next");
  }
}

describe("round result", () => {
  it("shows the score, the domains, the boxes and the ratings", () => {
    renderApp();
    startRound();
    finishRound(true);
    expect(screen.getByRole("img", { name: "Score 100 percent" })).toBeInTheDocument();
    expect(screen.getByText(/5 correct, 0 wrong/)).toBeInTheDocument();
    expect(screen.getByText("Where your questions are now")).toBeInTheDocument();
    expect(
      screen.getByText(/Ratings this round: Wrong 0 · Guessed 0 · Unsure 0 · Sure 5/),
    ).toBeInTheDocument();
    expect(screen.getByText("No wrong answers. Well done!")).toBeInTheDocument();
  });

  it("counts a guessed answer separately", () => {
    renderApp();
    startRound();
    fireEvent.click(correctOption());
    clickButton("Guessed");
    clickButton("Next");
    for (let step = 0; step < 3; step++) {
      fireEvent.click(wrongOption());
      clickButton("Next");
    }
    fireEvent.click(wrongOption());
    clickButton("Show results");
    expect(screen.getByText(/0 correct, 4 wrong, 1 guessed/)).toBeInTheDocument();
  });

  it("lists wrong answers to review and opens the explanation", () => {
    renderApp();
    startRound();
    finishRound(false);
    const items = document.querySelectorAll("details.review-item");
    expect(items).toHaveLength(5);
    expect(items[0]?.textContent).toMatch(/Why [A-D] is correct/);
    expect(items[0]?.textContent).toMatch(/Why [A-D] is wrong/);
  });

  it("starts the next round with the same settings", () => {
    renderApp();
    startRound();
    finishRound(true);
    clickButton("Next round");
    expect(screen.getByRole("heading", { name: "Question 1 of 5" })).toBeInTheDocument();
  });

  it("leads back to the start page", () => {
    renderApp();
    startRound();
    finishRound(true);
    clickButton("Back to catalogs");
    expect(window.location.hash).toBe("#home");
    expect(screen.getByRole("button", { name: "Practice" })).toBeInTheDocument();
  });

  it("offers the study note only for a task statement that has one", () => {
    // test questions carry no task statement, so no note link is offered
    renderApp();
    startRound();
    finishRound(false);
    expect(screen.queryByRole("button", { name: /Read the note for/ })).not.toBeInTheDocument();
  });
});

describe("diagnostic result", () => {
  it("saves the result and shows where to start", () => {
    renderApp();
    clickButton("Start with a Diagnostic");
    clickButton(/Start diagnostic/);
    // the small test catalog has fewer questions than a full diagnostic
    for (;;) {
      fireEvent.click(correctOption());
      clickButton("Sure");
      const lastButton = screen.queryByRole("button", { name: "Show results" });
      if (lastButton) {
        fireEvent.click(lastButton);
        break;
      }
      clickButton("Next");
    }
    expect(screen.getByText("Where to start")).toBeInTheDocument();
    expect(screen.getByText(/Everything was right/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next round" })).not.toBeInTheDocument();
    expect(Object.keys(loadDiagnostics())).toEqual(["test"]);
    expect(localStorage.getItem(KEY_DIAGNOSTIC)).not.toBeNull();
  });
});
