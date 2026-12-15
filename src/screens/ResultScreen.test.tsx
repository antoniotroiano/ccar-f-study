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
    expect(document.querySelector(".result-figure")).toHaveTextContent("5 / 5 correct");
    expect(document.querySelector(".result-facts")).toHaveTextContent("0 wrong");
    expect(screen.getByText("After this round: 5 in progress.")).toBeInTheDocument();
    expect(screen.getByText("How sure you were: 5 sure.")).toBeInTheDocument();
    expect(screen.getByText("No wrong answers. Well done!")).toBeInTheDocument();
  });

  it("does not claim 'no weak areas' after a first round with few answers", () => {
    renderApp();
    startRound();
    finishRound(true);
    expect(screen.queryByText("No domain is below target right now.")).not.toBeInTheDocument();
    expect(screen.getByText(/Too few answers to rate a domain yet/)).toBeInTheDocument();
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
    expect(document.querySelector(".result-figure")).toHaveTextContent("0 / 5 correct");
    expect(document.querySelector(".result-facts")).toHaveTextContent("4 wrong");
    expect(document.querySelector(".result-facts")).toHaveTextContent("1 guessed");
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

  it("offers to practise the mistakes of a round with wrong answers", () => {
    renderApp();
    startRound();
    finishRound(false);
    clickButton("Practice my mistakes (5)");
    expect(screen.getByRole("heading", { name: "Question 1 of 5" })).toBeInTheDocument();
  });

  it("makes the domain its sentence names the one filled button", () => {
    renderApp();
    startRound();
    finishRound(false);
    const sentence = screen.getByText(/^Start with (D\d):/).textContent ?? "";
    const domain = sentence.match(/^Start with (D\d)/)?.[1];
    const head = document.querySelector(".result-head") as HTMLElement;
    const filled = [...head.querySelectorAll(".button")].filter(
      (button) => !button.classList.contains("link"),
    );
    expect(filled.map((button) => button.textContent)).toEqual([`Practice ${domain}`]);
    expect(screen.getByRole("button", { name: "Practice my mistakes (5)" })).toHaveClass("link");
  });

  it("offers no mistakes button after a round without wrong answers", () => {
    renderApp();
    startRound();
    finishRound(true);
    expect(screen.queryByRole("button", { name: /Practice my mistakes/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next round" })).toBeInTheDocument();
  });

  it("starts a round for a domain with a missed question", () => {
    renderApp();
    startRound();
    finishRound(false);
    // the five questions are drawn at random, so any domain with a missed question may be shown
    const [domainButton] = screen.getAllByRole("button", { name: /^Practice D\d/ });
    fireEvent.click(domainButton as HTMLElement);
    expect(screen.getByRole("heading", { name: /Question 1 of/ })).toBeInTheDocument();
  });

  it("has no domain button when every question of the domain was right", () => {
    renderApp();
    startRound();
    finishRound(true);
    expect(screen.queryByRole("button", { name: /^Practice D\d/ })).not.toBeInTheDocument();
  });

  it("leads back to the Practice page of the round's catalog", () => {
    renderApp();
    startRound();
    finishRound(true);
    clickButton("Back to Practice");
    expect(window.location.hash).toMatch(/^#catalog\//);
    expect(screen.getByRole("heading", { level: 1, name: "Questions" })).toBeInTheDocument();
  });

  it("leads on to Stats, where the round now counts", () => {
    renderApp();
    startRound();
    finishRound(true);
    clickButton("See stats");
    expect(window.location.hash).toBe("#stats");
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

  it("links to the Diagnostic page where the result is saved", () => {
    renderApp();
    clickButton("Start with a Diagnostic");
    clickButton(/Start diagnostic/);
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
    clickButton("Diagnostic page");
    expect(window.location.hash).toBe("#diagnostic");
    expect(screen.getByText(/^Taken /)).toBeInTheDocument();
  });
});
