import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { pauseAndSave, saveExamState, startNewExam } from "../exam-flow";
import { loadExamResults, loadHistory } from "../storage";
import {
  EXAM_CATALOG,
  clickButton,
  clickLink,
  clickSectionLink,
  correctOption,
  openExamOptions,
  openMockExam,
  renderApp,
  wrongOption,
  answerQuestion,
  questionDialog,
} from "../test-render";

const MINUTE = 60_000;

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
});

function openCatalogPage() {
  renderApp([EXAM_CATALOG]);
  clickButton("Practice");
  openMockExam();
}

function startExam(modeLabel?: string) {
  openCatalogPage();
  if (modeLabel) {
    openExamOptions();
    clickButton(modeLabel);
  }
  clickButton("Start exam");
}

const timer = () => document.querySelector(".timer")?.textContent;

describe("exam setup", () => {
  it("offers the three modes and the start", () => {
    openCatalogPage();
    expect(screen.getByRole("heading", { name: "Mock exam" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Exam mode" })).not.toBeInTheDocument();
    openExamOptions();
    for (const label of ["Timed · 120 min", "No time limit", "Review each answer"]) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: "Start exam" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Start scenario exam" })).toBeInTheDocument();
  });

  it("remembers the chosen mode", () => {
    openCatalogPage();
    openExamOptions();
    clickButton("No time limit");
    expect(screen.getByRole("button", { name: "No time limit" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(JSON.parse(localStorage.getItem("ccarf.settings.v1") ?? "{}").examMode).toBe("untimed");
  });

  it("is not available for a catalog with too few questions", () => {
    renderApp();
    clickButton("Practice");
    openMockExam();
    expect(screen.getByText(/Not available yet/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start exam" })).toBeDisabled();
  });
});

describe("exam setup, short form", () => {
  it("shows the length and the mode above one Start button", () => {
    openCatalogPage();
    expect(screen.getByText("60 questions · 120 minutes")).toBeInTheDocument();
    const filled = screen
      .getAllByRole("button")
      .filter(
        (button) =>
          button.classList.contains("button") &&
          !button.classList.contains("secondary") &&
          !button.classList.contains("ghost"),
      )
      .map((button) => button.textContent);
    expect(filled).toEqual(["Start exam"]);
  });

  it("names the chosen mode in the summary and explains only that mode", () => {
    openCatalogPage();
    openExamOptions();
    clickButton("Review each answer");
    expect(screen.getByText("60 questions · review each answer")).toBeInTheDocument();
    expect(screen.getByText(/You check each answer and see the explanation/)).toBeInTheDocument();
    expect(screen.queryByText(/No clock and no feedback until you submit/)).not.toBeInTheDocument();
  });

  it("folds the options away again", () => {
    openCatalogPage();
    openExamOptions();
    expect(screen.getByRole("button", { name: "Options" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    openExamOptions();
    expect(screen.queryByRole("group", { name: "Exam mode" })).not.toBeInTheDocument();
  });

  it("has no options while the exam is not available", () => {
    renderApp();
    clickButton("Practice");
    openMockExam();
    expect(screen.queryByRole("button", { name: "Options" })).not.toBeInTheDocument();
  });

  it("makes Resume exam the only main button of a running exam and hides the rest in the options", () => {
    startExam();
    clickButton(/Pause the exam/);
    clickSectionLink("Practice");
    openMockExam();
    expect(screen.getByRole("button", { name: "Resume exam" })).not.toHaveClass("secondary");
    expect(screen.queryByRole("button", { name: "Start a new exam" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Discard exam" })).not.toBeInTheDocument();
    openExamOptions();
    expect(screen.getByRole("button", { name: "Start a new exam" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start a new scenario exam" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Discard exam" })).toBeInTheDocument();
  });
});

describe("taking an exam", () => {
  it("starts a timed exam of 60 questions with the clock running", () => {
    startExam();
    expect(screen.getByRole("heading", { name: "Question 1 of 60" })).toBeInTheDocument();
    expect(timer()).toMatch(/^(2:00:00|1:59:59)$/);
    expect(window.location.hash).toBe("#run");
  });

  it("starts an exam without a clock in the untimed mode", () => {
    startExam("No time limit");
    expect(timer()).toBe("No time limit");
  });

  it("gives no feedback after an answer", () => {
    startExam();
    fireEvent.click(correctOption());
    expect(screen.queryByText("Correct")).not.toBeInTheDocument();
    expect(screen.queryByText("Not quite")).not.toBeInTheDocument();
  });

  it("lets the learner move on without an answer", () => {
    startExam();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
    clickButton("Next");
    expect(screen.getByRole("heading", { name: "Question 2 of 60" })).toBeInTheDocument();
    expect(screen.getByText("0 answered")).toBeInTheDocument();
  });

  it("lets the learner change the answer before moving on", () => {
    startExam();
    fireEvent.click(correctOption());
    fireEvent.click(wrongOption());
    expect(wrongOption()).toHaveAttribute("aria-pressed", "true");
    expect(correctOption()).toHaveAttribute("aria-pressed", "false");
  });

  it("goes back and shows the chosen answer again", () => {
    startExam();
    fireEvent.click(correctOption());
    clickButton("Next");
    expect(screen.getByRole("heading", { name: "Question 2 of 60" })).toBeInTheDocument();
    clickButton("Previous");
    expect(correctOption()).toHaveAttribute("aria-pressed", "true");
  });

  it("marks and unmarks a question", () => {
    startExam();
    clickButton("Mark for review");
    expect(screen.getByRole("button", { name: "Marked for review" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    clickButton("Marked for review");
    expect(screen.getByRole("button", { name: "Mark for review" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("shows no pace before the first answers", () => {
    startExam();
    expect(screen.queryByText(/Pace:/)).not.toBeInTheDocument();
  });

  it("shows how far ahead of or behind the plan the learner is after five answers", () => {
    startExam();
    for (let answered = 0; answered < 5; answered++) {
      fireEvent.click(correctOption());
      clickButton("Next");
    }
    expect(screen.getByText(/^Pace: /)).toBeInTheDocument();
  });

  it("chooses an option with a letter key", () => {
    startExam();
    fireEvent.keyDown(document, { key: "a" });
    expect(document.querySelectorAll(".option.selected")).toHaveLength(1);
  });

  it("opens the overview, where every question can be opened", () => {
    startExam();
    fireEvent.click(correctOption());
    clickButton(/^Open overview/);
    expect(screen.getByRole("heading", { name: "Overview" })).toBeInTheDocument();
    expect(screen.getByText("1 answered · 59 not answered · 0 marked")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Question 2, not answered" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Question 40, not answered" })).toBeEnabled();
    clickButton("Question 40, not answered");
    expect(screen.getByRole("heading", { name: "Question 40 of 60" })).toBeInTheDocument();
  });

  it("lists marked questions in the overview", () => {
    startExam();
    clickButton("Mark for review");
    fireEvent.click(correctOption());
    clickButton(/^Open overview/);
    expect(screen.getByRole("heading", { name: "Marked for review" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Question 1, answered, marked" }),
    ).toBeInTheDocument();
  });
});

describe("submitting", () => {
  function askToSubmitAfterOneAnswer(isCorrect: boolean) {
    startExam();
    fireEvent.click(isCorrect ? correctOption() : wrongOption());
    clickButton(/^Open overview/);
    clickButton("Submit exam");
  }

  async function submitAfterOneAnswer(isCorrect: boolean) {
    askToSubmitAfterOneAnswer(isCorrect);
    await answerQuestion(true);
  }

  it("asks before submitting and names the unanswered questions", async () => {
    askToSubmitAfterOneAnswer(true);
    expect(questionDialog()).toHaveTextContent(
      "59 question(s) are not answered and will count as wrong. Submit the exam now?",
    );
    await answerQuestion(false);
    expect(screen.getByRole("heading", { name: "Overview" })).toBeInTheDocument();
    expect(loadExamResults()).toEqual([]);
  });

  it("shows the result and records answers and result after confirming", async () => {
    await submitAfterOneAnswer(true);
    expect(screen.getByRole("heading", { name: "Below the pass line" })).toBeInTheDocument();
    expect(document.querySelector(".result-figure")).toHaveTextContent("1 / 60 correct");
    expect(document.querySelector(".result-facts")).toHaveTextContent("59 not answered");
    expect(screen.getByText(/points below the approximate pass line/)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /pass line 72 percent/ })).toBeInTheDocument();
    expect(loadHistory()).toHaveLength(1);
    expect(loadExamResults()).toHaveLength(1);
    expect(window.location.hash).toBe("#end");
  });

  it("offers to practise the mistakes of the exam", async () => {
    await submitAfterOneAnswer(false);
    clickButton("Practice my mistakes (1)");
    expect(screen.getByRole("heading", { name: /Question 1 of 1/ })).toBeInTheDocument();
  });

  it("offers no mistakes button when nothing is in box 1", async () => {
    await submitAfterOneAnswer(true);
    expect(screen.queryByRole("button", { name: /Practice my mistakes/ })).not.toBeInTheDocument();
  });

  it("lists the wrong and unanswered questions to review", async () => {
    await submitAfterOneAnswer(false);
    expect(document.querySelectorAll("details.review-item")).toHaveLength(60);
    // the 59 unanswered questions say so (closed items stay in the DOM)
    expect(screen.getAllByText("You did not answer this question.")).toHaveLength(59);
  });

  it("counts the review in its heading and shows the status in each row", async () => {
    await submitAfterOneAnswer(false);
    expect(screen.getByRole("heading", { name: "Review 60 questions" })).toBeInTheDocument();
    expect(document.querySelectorAll(".review-status")).toHaveLength(60);
    expect(screen.getAllByText("Not answered", { selector: ".review-status" })).toHaveLength(59);
  });

  it("filters the review to the questions that were not answered", async () => {
    await submitAfterOneAnswer(false);
    fireEvent.click(screen.getByRole("button", { name: "Not answered 59" }));
    expect(document.querySelectorAll("details.review-item")).toHaveLength(59);
    expect(screen.getByRole("status")).toHaveTextContent("Showing 59 of 60");
    fireEvent.click(screen.getByRole("button", { name: "Wrong 1" }));
    expect(document.querySelectorAll("details.review-item")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "All 60" }));
    expect(document.querySelectorAll("details.review-item")).toHaveLength(60);
  });

  it("notes that an untimed exam is not comparable", async () => {
    startExam("No time limit");
    clickButton(/^Open overview/);
    clickButton("Submit exam");
    await answerQuestion(true);
    expect(screen.getByText(/No time limit: this result is not comparable/)).toBeInTheDocument();
  });

  it("goes back to Practice and forgets the exam", async () => {
    await submitAfterOneAnswer(true);
    clickButton("Back to Practice");
    expect(window.location.hash).toMatch(/^#catalog\//);
    expect(screen.queryByRole("button", { name: "Resume exam" })).not.toBeInTheDocument();
  });
});

describe("review mode", () => {
  it("checks each answer and shows the explanation", () => {
    startExam("Review each answer");
    fireEvent.click(wrongOption());
    expect(screen.queryByText("Not quite")).not.toBeInTheDocument();
    clickButton("Check answer");
    expect(screen.getByText("Not quite")).toBeInTheDocument();
    expect(screen.getByText(/Why [A-D] is correct/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });

  it("locks a checked answer", () => {
    startExam("Review each answer");
    fireEvent.click(wrongOption());
    clickButton("Check answer");
    fireEvent.click(correctOption());
    expect(document.querySelector(".option.wrong")).not.toBeNull();
    expect(screen.getByText("Not quite")).toBeInTheDocument();
  });
});

describe("pausing and resuming", () => {
  it("pauses, shows the exam on the start page and resumes on the same question", () => {
    startExam();
    fireEvent.click(correctOption());
    clickButton("Next");
    clickButton(/Pause the exam/);
    expect(document.querySelector(".toast")).toHaveTextContent(
      "Exam paused. The timer is stopped until you resume.",
    );
    expect(screen.getByText("Paused exam")).toBeInTheDocument();
    clickButton("Resume exam");
    expect(screen.getByRole("heading", { name: "Question 2 of 60" })).toBeInTheDocument();
  });

  it("makes Resume exam the only primary button when a round is paused as well", async () => {
    startExam();
    clickButton(/Pause the exam/);
    // a paused round next to the exam: start one on the catalog page and leave it
    clickSectionLink("Practice");
    clickButton("5");
    clickButton("Start round");
    clickLink("CCAR-F Study");
    await answerQuestion(true);
    const isPrimary = (name: string) =>
      !["secondary", "ghost", "link"].some((variant) =>
        screen.getByRole("button", { name }).classList.contains(variant),
      );
    expect(isPrimary("Resume exam")).toBe(true);
    expect(isPrimary("Resume round")).toBe(false);
  });

  it("keeps the time that was left while paused", () => {
    const now = Date.now(); // read once: two reads can differ by a millisecond and show 1:39:59
    const exam = startNewExam(EXAM_CATALOG, false, "timed", now - 30 * MINUTE);
    pauseAndSave(exam, now - 10 * MINUTE);
    renderApp([EXAM_CATALOG]);
    expect(screen.getByText(/1:40:00 left/)).toBeInTheDocument();
  });

  it("says the exam is saved when there is no clock", () => {
    startExam("No time limit");
    clickButton(/Pause the exam/);
    expect(document.querySelector(".toast")).toHaveTextContent("Exam saved. Resume it from Home.");
  });

  it("asks before the title leads home and says it is an exam", async () => {
    startExam();
    clickLink("CCAR-F Study");
    expect(questionDialog()).toHaveTextContent("Leave the exam?");
    await answerQuestion(false);
    expect(screen.getByRole("heading", { name: "Question 1 of 60" })).toBeInTheDocument();
  });

  it("submits at once when the time ran out while the exam was closed", () => {
    const exam = startNewExam(EXAM_CATALOG, false, "timed", Date.now() - 130 * MINUTE);
    saveExamState(exam);
    renderApp([EXAM_CATALOG]);
    clickButton("Resume exam");
    expect(
      screen.getByText(/Time ran out, so the exam was submitted automatically/),
    ).toBeInTheDocument();
    expect(loadExamResults()[0]?.timedOut).toBe(true);
  });

  it("discards the exam only after the learner confirms", async () => {
    startExam();
    clickButton(/Pause the exam/);
    clickButton("Discard exam");
    await answerQuestion(false);
    expect(screen.getByRole("button", { name: "Resume exam" })).toBeInTheDocument();
    clickButton("Discard exam");
    await answerQuestion(true);
    expect(screen.queryByRole("button", { name: "Resume exam" })).not.toBeInTheDocument();
    expect(screen.getByText("Exam discarded.")).toBeInTheDocument();
  });

  it("asks before a new exam replaces the running one", async () => {
    startExam();
    clickButton(/Pause the exam/);
    clickSectionLink("Practice");
    openMockExam();
    openExamOptions();
    clickButton("Start a new exam");
    expect(questionDialog()).toHaveTextContent(
      "Starting a new exam discards the exam in progress. Continue?",
    );
    await answerQuestion(false);
    expect(screen.queryByRole("heading", { name: "Question 1 of 60" })).not.toBeInTheDocument();
  });
});

describe("scenario exam", () => {
  it("draws the questions from four scenarios", () => {
    openCatalogPage();
    openExamOptions();
    clickButton("Start scenario exam");
    expect(screen.getByRole("heading", { name: "Question 1 of 60" })).toBeInTheDocument();
    expect(within(screen.getByRole("main")).getByText(/Scenario s\d/)).toBeInTheDocument();
  });
});
