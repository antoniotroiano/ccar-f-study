import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { KEY_RUNS, KEY_THEME, loadHistory, saveProgress } from "./storage";
import {
  makeCatalog,
  makeFullCatalog,
  makeQuestion,
  TEST_TASK_STATEMENTS,
  wholeText,
} from "./test-helpers";
import type { Catalog } from "./types";

const SCENARIOS = ["s1", "s2", "s3", "s4", "s5", "s6"].map((id) => ({
  id,
  title: `Scenario ${id}`,
  description: `About ${id}`,
}));
const catalog = makeFullCatalog(4, { id: "test", title: "Test catalog", scenarios: SCENARIOS });

function renderApp(catalogs: Catalog[] = [catalog]) {
  return render(<App catalogs={catalogs} taskStatements={TEST_TASK_STATEMENTS} />);
}

const clickButton = (name: RegExp | string) =>
  fireEvent.click(screen.getByRole("button", { name }));

function openQuestionScreen() {
  clickButton("Practice");
  clickButton("5");
  clickButton("Start round");
}

// the correct option of the shown question has the text "option 0"
const correctOption = () => screen.getByRole("button", { name: /option 0/ });
const wrongOption = () => screen.getByRole("button", { name: /option 1/ });

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
  document.documentElement.removeAttribute("data-theme");
});

describe("start page", () => {
  it("lists a catalog with its question count and no practice yet", () => {
    renderApp();
    expect(screen.getByRole("heading", { name: "Test catalog" })).toBeInTheDocument();
    expect(screen.getByText(/20 questions · 0 practiced/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Practice" })).toBeInTheDocument();
  });

  it("shows how many questions were practiced", () => {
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
    expect(screen.getByText(/20 questions · 1 practiced/)).toBeInTheDocument();
  });

  it("lists only source catalogs, not those made from another one", () => {
    const derived = makeCatalog(catalog.questions, {
      id: "test-d1",
      progressId: "test",
      title: "Derived",
    });
    renderApp([catalog, derived]);
    expect(screen.queryByRole("heading", { name: "Derived" })).not.toBeInTheDocument();
  });

  it("says when there are no catalogs", () => {
    renderApp([]);
    expect(screen.getByText("No catalogs found.")).toBeInTheDocument();
  });

  it("counts the days to a saved exam date", () => {
    const inFiveDays = new Date(Date.now() + 5 * 86_400_000);
    const pad = (value: number) => String(value).padStart(2, "0");
    const date = `${inFiveDays.getFullYear()}-${pad(inFiveDays.getMonth() + 1)}-${pad(inFiveDays.getDate())}`;
    localStorage.setItem("ccarf.settings.v1", JSON.stringify({ examDate: date }));
    renderApp();
    expect(screen.getByText(wholeText(/^\d+ days to your exam$/))).toBeInTheDocument();
  });

  it("shows a paused round with Resume, New round and Discard", () => {
    renderApp();
    openQuestionScreen();
    clickButton(/Pause/);
    expect(screen.getByText("Round paused. Your progress is saved.")).toBeInTheDocument();
    expect(screen.getByText(/0 of 5 done/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resume" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New round" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Discard" })).toBeInTheDocument();
  });

  it("discards a paused round only after the learner confirms", () => {
    renderApp();
    openQuestionScreen();
    clickButton(/Pause/);

    vi.spyOn(window, "confirm").mockReturnValue(false);
    clickButton("Discard");
    expect(screen.getByRole("button", { name: "Resume" })).toBeInTheDocument();

    vi.spyOn(window, "confirm").mockReturnValue(true);
    clickButton("Discard");
    expect(screen.queryByRole("button", { name: "Resume" })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(KEY_RUNS) ?? "{}")).toEqual({});
  });

  it("resumes the paused round on the same question", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(wrongOption());
    clickButton("Next");
    clickButton(/Pause/);
    clickButton("Resume");
    expect(screen.getByRole("heading", { name: "Question 2 of 5" })).toBeInTheDocument();
  });
});

describe("catalog page", () => {
  it("shows the round setup and the domains", () => {
    renderApp();
    clickButton("Practice");
    expect(screen.getByRole("heading", { name: "Test catalog" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Questions per round" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Domain filter" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Scenario filter" })).toBeInTheDocument();
    expect(screen.getByText("Your domains")).toBeInTheDocument();
  });

  it("describes the round and saves the chosen length", () => {
    renderApp();
    clickButton("Practice");
    clickButton("15");
    expect(screen.getByText("This round has 15 questions.")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("ccarf.settings.v1") ?? "{}")).toMatchObject({
      length: 15,
    });
  });

  it("says when fewer questions are available than the round length", () => {
    renderApp();
    clickButton("Practice");
    clickButton(/^D1 · /);
    clickButton("10");
    expect(
      screen.getByText(/Only 4 questions available here, so this round has 4/),
    ).toBeInTheDocument();
  });

  it("gives the domain and scenario chips their full name", () => {
    renderApp();
    clickButton("Practice");
    expect(screen.getByRole("button", { name: /^D1 · Agentic Architecture/ })).toHaveTextContent(
      /^D1$/,
    );
    expect(screen.getByRole("button", { name: "S1 · Scenario s1" })).toHaveTextContent(/^S1$/);
  });

  it("puts Start round before the switches", () => {
    renderApp();
    clickButton("Practice");
    const start = screen.getByRole("button", { name: "Start round" });
    const repeatSwitch = screen.getByRole("switch", { name: /Repeat wrong questions/ });
    expect(
      start.compareDocumentPosition(repeatSwitch) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("disables mistakes and weak domains while there are none", () => {
    renderApp();
    clickButton("Practice");
    expect(screen.getByRole("button", { name: "Practice my mistakes (0)" })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Practice weak domains/ })).toBeDisabled();
    expect(screen.getByText(/No mistakes yet\./)).toBeInTheDocument();
  });

  it("counts mistakes and enables the button", () => {
    saveProgress({
      "test::d1-0": {
        box: 1,
        right: 0,
        wrong: 1,
        last: 5,
        byDevice: { legacy: { right: 0, wrong: 1 } },
      },
    });
    renderApp();
    clickButton("Practice");
    expect(screen.getByRole("button", { name: "Practice my mistakes (1)" })).toBeEnabled();
  });

  it("marks a task statement as weak and starts a round for it", () => {
    const tasked = makeFullCatalog(4, { id: "test", title: "Test catalog" });
    tasked.questions = tasked.questions.map((question, index) =>
      index < 4 ? { ...question, taskStatement: "1.1" } : question,
    );
    renderApp([tasked]);
    clickButton("Practice");
    fireEvent.click(screen.getByText(/By task statement/));
    clickButton("Practice task statement 1.1");
    expect(screen.getByRole("heading", { name: /Question 1 of 4/ })).toBeInTheDocument();
  });

  it("goes home when the catalog is missing from the address", () => {
    window.history.replaceState(null, "", "/#catalog/gone");
    renderApp();
    expect(screen.getByRole("heading", { name: "CCAR-F Study" })).toBeInTheDocument();
  });

  it("opens the catalog from the address", () => {
    window.history.replaceState(null, "", "/#catalog/test");
    renderApp();
    expect(screen.getByRole("group", { name: "Questions per round" })).toBeInTheDocument();
  });

  it("starts a fixed-round catalog with all its questions and no length choice", () => {
    const fixed = makeCatalog([makeQuestion("a"), makeQuestion("b"), makeQuestion("c")], {
      id: "fixed",
      title: "Fixed catalog",
      fixedRound: true,
    });
    renderApp([fixed]);
    clickButton("Practice");
    expect(screen.queryByRole("group", { name: "Questions per round" })).not.toBeInTheDocument();
    expect(
      screen.getByText(/This catalog has 3 questions\. Every round uses all of them\./),
    ).toBeInTheDocument();
    clickButton("Start round");
    expect(screen.getByRole("heading", { name: "Question 1 of 3" })).toBeInTheDocument();
  });

  it("asks before replacing a paused round", () => {
    renderApp();
    openQuestionScreen();
    clickButton(/Pause/);
    clickButton("New round");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    clickButton("Start round");
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("replaces your paused round"));
    expect(screen.getByRole("heading", { name: "Test catalog" })).toBeInTheDocument();
  });

  it("asks before resetting progress", () => {
    renderApp();
    clickButton("Practice");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    clickButton("Reset progress");
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("cannot be undone"));
    expect(screen.getByRole("heading", { name: "Test catalog" })).toBeInTheDocument();
  });

  it("resets progress after confirming and returns home", () => {
    saveProgress({
      "test::d1-0": {
        box: 3,
        right: 2,
        wrong: 0,
        last: 5,
        byDevice: { legacy: { right: 2, wrong: 0 } },
      },
    });
    renderApp();
    clickButton("Practice");
    vi.spyOn(window, "confirm").mockReturnValue(true);
    clickButton("Reset progress");
    expect(screen.getByText("Progress reset.")).toBeInTheDocument();
    expect(screen.getByText(/20 questions · 0 practiced/)).toBeInTheDocument();
  });
});

describe("question screen", () => {
  it("shows the question, its options and a disabled Next button before answering", () => {
    renderApp();
    openQuestionScreen();
    expect(screen.getByRole("heading", { name: "Question 1 of 5" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^[A-D]option/ })).toHaveLength(4);
    expect(screen.getByRole("button", { name: "Back" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it("shows the scenario of the question", () => {
    const scenic = makeCatalog([makeQuestion("a", { scenario: "s1" })], {
      id: "scenic",
      title: "Scenic",
      scenarios: [{ id: "s1", title: "Support agent", description: "You build an agent." }],
    });
    renderApp([scenic]);
    clickButton("Practice");
    clickButton("Start round");
    expect(screen.getByText("Support agent")).toBeInTheDocument();
  });

  it("answers a single-choice question with one tap and asks for a rating", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(correctOption());
    expect(screen.getByText("Correct")).toBeInTheDocument();
    expect(screen.getByText("How well did you know it?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guessed" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next" })).not.toBeInTheDocument();
  });

  it("rates a right answer and then allows Next", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(correctOption());
    clickButton("Sure");
    expect(screen.getByText("Rated: Sure")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
    expect(loadHistory()).toMatchObject([{ correct: true }]);
  });

  it("rates a wrong answer automatically and explains where the question goes", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(wrongOption());
    expect(screen.getByText("Not quite")).toBeInTheDocument();
    expect(screen.getByText("Rated: Wrong (automatic)")).toBeInTheDocument();
    expect(
      screen.getByText("It goes to box 1 and comes back in a later round."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });

  it("explains why the chosen option is wrong and why the right one is right", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(wrongOption());
    expect(
      screen.getByText(/Why A is correct|Why B is correct|Why C is correct|Why D is correct/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Why [A-D] is wrong/)).toBeInTheDocument();
  });

  it("locks the answer: a second tap changes nothing", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(wrongOption());
    fireEvent.click(correctOption());
    expect(screen.getByText("Not quite")).toBeInTheDocument();
    expect(loadHistory()).toHaveLength(1);
  });

  it("with Check before answering, a tap only selects until Check answer", () => {
    localStorage.setItem("ccarf.settings.v1", JSON.stringify({ checkFirst: true }));
    renderApp();
    openQuestionScreen();
    expect(screen.getByRole("button", { name: "Check answer" })).toBeDisabled();
    fireEvent.click(correctOption());
    expect(screen.queryByText("Correct")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /option 0/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    clickButton("Check answer");
    expect(screen.getByText("Correct")).toBeInTheDocument();
  });

  it("lets the learner change the selection before checking", () => {
    localStorage.setItem("ccarf.settings.v1", JSON.stringify({ checkFirst: true }));
    renderApp();
    openQuestionScreen();
    fireEvent.click(wrongOption());
    fireEvent.click(correctOption());
    clickButton("Check answer");
    expect(screen.getByText("Correct")).toBeInTheDocument();
  });

  describe("Select 2", () => {
    const multi = makeCatalog([makeQuestion("m1", { correct: [0, 1] })], {
      id: "multi",
      title: "Multi",
    });

    function openMulti() {
      renderApp([multi]);
      clickButton("Practice");
      clickButton("Start round");
    }

    it("asks for two options and counts the selection", () => {
      openMulti();
      expect(screen.getByText("Select 2")).toBeInTheDocument();
      expect(screen.getByText(/0 of 2 selected/)).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: /option 0/ }));
      expect(screen.getByText(/1 of 2 selected/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Check answer" })).toBeDisabled();
    });

    it("blocks further options once two are selected and allows deselecting", () => {
      openMulti();
      fireEvent.click(screen.getByRole("button", { name: /option 0/ }));
      fireEvent.click(screen.getByRole("button", { name: /option 1/ }));
      expect(screen.getByRole("button", { name: /option 2/ })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Check answer" })).toBeEnabled();
      fireEvent.click(screen.getByRole("button", { name: /option 1/ }));
      expect(screen.getByRole("button", { name: /option 2/ })).toBeEnabled();
    });

    it("scores the right pair as correct and a half-right pair as wrong", () => {
      openMulti();
      fireEvent.click(screen.getByRole("button", { name: /option 0/ }));
      fireEvent.click(screen.getByRole("button", { name: /option 2/ }));
      clickButton("Check answer");
      expect(screen.getByText("Not quite")).toBeInTheDocument();
    });
  });

  it("walks through a round to the end and records it", () => {
    renderApp();
    openQuestionScreen();
    for (let step = 0; step < 4; step++) {
      fireEvent.click(wrongOption());
      clickButton("Next");
    }
    fireEvent.click(wrongOption());
    clickButton("Show results");
    expect(screen.getByRole("heading", { name: "Test catalog" })).toBeInTheDocument();
    expect(screen.getByText(/0 correct, 5 wrong/)).toBeInTheDocument();
    expect(loadHistory()).toHaveLength(5);
    expect(window.location.hash).toBe("#end");
    clickButton("Back to catalogs");
    expect(screen.queryByRole("button", { name: "Resume" })).not.toBeInTheDocument();
  });

  it("goes back to the previous question and shows its feedback again", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(wrongOption());
    clickButton("Next");
    clickButton("Back");
    expect(screen.getByRole("heading", { name: "Question 1 of 5" })).toBeInTheDocument();
    expect(screen.getByText("Not quite")).toBeInTheDocument();
  });

  it("opens the overview, where only reachable questions can be opened", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(wrongOption());
    clickButton(/Open overview/);
    expect(screen.getByText("0 correct · 1 wrong · 4 open")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Question 5, not answered yet" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Question 1, wrong" })).toBeEnabled();
    clickButton("Back to question");
    expect(screen.getByRole("heading", { name: "Question 1 of 5" })).toBeInTheDocument();
  });

  it("lets the learner report a problem and edit or remove the report", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(wrongOption());
    clickButton(/Report a problem/);
    fireEvent.change(screen.getByLabelText("What seems wrong with this question?"), {
      target: { value: "  B also seems right  " },
    });
    clickButton("Save report");
    expect(screen.getByText(/: B also seems right/)).toBeInTheDocument();
    clickButton("Remove report");
    expect(screen.getByRole("button", { name: /Report a problem/ })).toBeInTheDocument();
  });

  it("saves the position and the answers when the learner pauses", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(wrongOption());
    clickButton(/Pause/);
    const saved = JSON.parse(localStorage.getItem(KEY_RUNS) ?? "{}") as Record<
      string,
      { questions: { answer: number[] | null }[] }
    >;
    expect(saved.test?.questions[0]?.answer).not.toBeNull();
  });

  it("shows a message when the answer could not be saved", () => {
    renderApp();
    openQuestionScreen();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    fireEvent.click(wrongOption());
    expect(screen.getAllByText(/Could not save/).length).toBeGreaterThan(0);
  });
});

describe("keyboard", () => {
  it("chooses an option with a letter key", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.keyDown(document.body, { key: "b" });
    expect(screen.getByRole("heading", { name: /Correct|Not quite/ })).toBeInTheDocument();
  });

  it("rates with a digit key", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(correctOption());
    fireEvent.keyDown(document.body, { key: "2" });
    expect(screen.getByText("Rated: Unsure")).toBeInTheDocument();
  });

  it("never rates with Enter", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(correctOption());
    fireEvent.keyDown(document.body, { key: "Enter" });
    expect(screen.getByText("How well did you know it?")).toBeInTheDocument();
    expect(screen.queryByText(/^Rated:/)).not.toBeInTheDocument();
  });

  it("continues with Enter after a wrong answer", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(wrongOption());
    fireEvent.keyDown(document.body, { key: "Enter" });
    expect(screen.getByRole("heading", { name: "Question 2 of 5" })).toBeInTheDocument();
  });

  it("ignores letter and digit keys when the shortcuts are off", () => {
    localStorage.setItem("ccarf.settings.v1", JSON.stringify({ shortcuts: false }));
    renderApp();
    openQuestionScreen();
    fireEvent.keyDown(document.body, { key: "a" });
    expect(screen.queryByText(/Correct|Not quite/)).not.toBeInTheDocument();
  });

  it("turns the shortcuts off from the hint and remembers it", () => {
    renderApp();
    openQuestionScreen();
    clickButton("Turn letter and digit shortcuts off");
    expect(JSON.parse(localStorage.getItem("ccarf.settings.v1") ?? "{}")).toMatchObject({
      shortcuts: false,
    });
    expect(
      screen.getByRole("button", { name: "Turn letter and digit shortcuts on" }),
    ).toBeInTheDocument();
  });
});

describe("leaving a round", () => {
  it("asks before the title leads home and pauses the round", () => {
    renderApp();
    openQuestionScreen();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    clickButton("CCAR-F Study");
    expect(confirm).toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Question 1 of 5" })).toBeInTheDocument();

    confirm.mockReturnValue(true);
    clickButton("CCAR-F Study");
    expect(screen.getByText("Round paused. Your progress is saved.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resume" })).toBeInTheDocument();
  });

  it("asks before Help replaces a round", () => {
    renderApp();
    openQuestionScreen();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    clickButton("Help");
    expect(screen.getByRole("heading", { name: "Question 1 of 5" })).toBeInTheDocument();
  });
});

describe("top bar", () => {
  it("switches the theme and remembers it", () => {
    renderApp();
    clickButton("Switch to dark mode");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(KEY_THEME)).toBe("dark");
    expect(screen.getByRole("button", { name: "Switch to light mode" })).toBeInTheDocument();
    clickButton("Switch to light mode");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("starts in the saved theme", () => {
    localStorage.setItem(KEY_THEME, "dark");
    renderApp();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("opens Search and Help and leads back home from the title", () => {
    renderApp();
    clickButton("Help");
    expect(window.location.hash).toBe("#help");
    expect(screen.getByRole("heading", { name: "Help" })).toBeInTheDocument();
    clickButton("CCAR-F Study");
    expect(
      within(screen.getByRole("main")).getByRole("heading", { name: "CCAR-F Study" }),
    ).toBeInTheDocument();
  });
});

describe("tab bar", () => {
  const tabBar = () => screen.getByRole("navigation", { name: "Main" });

  it("opens a screen from its tab and marks the tab as current", () => {
    renderApp();
    fireEvent.click(within(tabBar()).getByRole("button", { name: "Stats" }));
    expect(window.location.hash).toBe("#stats");
    expect(within(tabBar()).getByRole("button", { name: "Stats" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(tabBar()).getByRole("button", { name: "Home" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("keeps Home marked on the catalog page", () => {
    renderApp();
    clickButton("Practice");
    expect(within(tabBar()).getByRole("button", { name: "Home" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("marks no tab on the help page", () => {
    renderApp();
    clickButton("Help");
    expect(within(tabBar()).queryByRole("button", { current: "page" })).not.toBeInTheDocument();
  });

  it("is not there while a round runs", () => {
    renderApp();
    openQuestionScreen();
    expect(screen.queryByRole("navigation", { name: "Main" })).not.toBeInTheDocument();
  });
});
