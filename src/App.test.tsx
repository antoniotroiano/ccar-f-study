import { act, fireEvent, render, screen, within } from "@testing-library/react";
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
import {
  answerQuestion,
  noQuestionDialog,
  openFocus,
  openRoundOptions,
  questionDialog,
} from "./test-render";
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
const clickLink = (name: RegExp | string) => fireEvent.click(screen.getByRole("link", { name }));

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
    expect(screen.getByText(/20 questions · 0 seen/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Practice" })).toBeInTheDocument();
  });

  it("shows how many questions were seen", () => {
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
    expect(screen.getByText(/20 questions · 1 seen/)).toBeInTheDocument();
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

  it("shows a paused round with Resume, New round and Discard round", () => {
    renderApp();
    openQuestionScreen();
    clickButton(/Pause/);
    expect(document.querySelector(".toast")).toHaveTextContent(
      "Round paused. Your progress is saved.",
    );
    expect(screen.getByText(/0 of 5 done/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resume round" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New round" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Discard round" })).toBeInTheDocument();
  });

  it("makes the paused round the only action of the catalog, with one filled button", () => {
    renderApp();
    openQuestionScreen();
    clickButton(/Pause/);
    const main = screen.getByRole("main");
    expect(within(main).queryByRole("button", { name: "Practice" })).not.toBeInTheDocument();
    expect(within(main).queryByRole("button", { name: "Diagnostic" })).not.toBeInTheDocument();
    const filled = [...main.querySelectorAll(".paused-work .button")].filter(
      (button) => !button.classList.contains("link"),
    );
    expect(filled.map((button) => button.textContent)).toEqual(["Resume round"]);
  });

  it("discards a paused round only after the learner confirms", async () => {
    renderApp();
    openQuestionScreen();
    clickButton(/Pause/);

    clickButton("Discard round");
    await answerQuestion(false);
    expect(screen.getByRole("button", { name: "Resume round" })).toBeInTheDocument();

    clickButton("Discard round");
    await answerQuestion(true);
    expect(screen.queryByRole("button", { name: "Resume round" })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(KEY_RUNS) ?? "{}")).toEqual({});
  });

  it("resumes the paused round on the same question", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(wrongOption());
    clickButton("Next");
    clickButton(/Pause/);
    clickButton("Resume round");
    expect(screen.getByRole("heading", { name: "Question 2 of 5" })).toBeInTheDocument();
  });
});

describe("catalog page", () => {
  it("shows the round setup and the domains", () => {
    renderApp();
    clickButton("Practice");
    expect(screen.getByRole("heading", { level: 1, name: "Questions" })).toBeInTheDocument();
    expect(screen.getByText("Test catalog")).toHaveClass("practice-catalog");
    expect(screen.getByRole("group", { name: "Questions per round" })).toBeInTheDocument();
    openFocus();
    expect(screen.getByRole("group", { name: "Domain filter" })).toBeInTheDocument();
    clickButton("By scenario");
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
    openFocus();
    clickButton(/^D1 Agentic/);
    clickButton("10");
    expect(
      screen.getByText(/Only 4 questions available here, so this round has 4/),
    ).toBeInTheDocument();
  });

  it("shows the code and the full name of every domain and scenario in the focus list", () => {
    renderApp();
    clickButton("Practice");
    openFocus();
    expect(screen.getByRole("button", { name: /^D1 Agentic Architecture/ })).toHaveTextContent(
      /^D1 Agentic Architecture/,
    );
    clickButton("By scenario");
    expect(screen.getByRole("button", { name: "S1 Scenario s1" })).toHaveTextContent(
      /^S1 Scenario s1$/,
    );
  });

  it("puts Start round before the switches", () => {
    renderApp();
    clickButton("Practice");
    openRoundOptions();
    const start = screen.getByRole("button", { name: "Start round" });
    const repeatSwitch = screen.getByRole("switch", { name: /Repeat wrong questions/ });
    expect(
      start.compareDocumentPosition(repeatSwitch) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("offers no mistakes or weak domains button while there are none", () => {
    renderApp();
    clickButton("Practice");
    expect(screen.queryByRole("button", { name: /Practice my mistakes/ })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Practice domains below target/ }),
    ).not.toBeInTheDocument();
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
    clickButton(/^Practice task statement 1\.1: /);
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

  it("asks before replacing a paused round", async () => {
    renderApp();
    openQuestionScreen();
    clickButton(/Pause/);
    clickButton("New round");
    clickButton("Start round");
    expect(questionDialog()).toHaveTextContent("replaces your paused round");
    await answerQuestion(false);
    expect(noQuestionDialog()).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Questions" })).toBeInTheDocument();
    expect(screen.getByText("Test catalog")).toHaveClass("practice-catalog");
  });

  it("leaves resetting the progress to Settings", () => {
    renderApp();
    clickButton("Practice");
    expect(screen.queryByRole("button", { name: /Reset progress/ })).not.toBeInTheDocument();
  });
});

describe("question screen", () => {
  it("shows the question, its options and a disabled Next button before answering", () => {
    renderApp();
    openQuestionScreen();
    expect(screen.getByRole("heading", { name: "Question 1 of 5" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^[A-D]option/ })).toHaveLength(4);
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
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
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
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

  it("counts a wrong answer at once and says that it comes back", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(wrongOption());
    expect(screen.getByText("Not quite")).toBeInTheDocument();
    expect(screen.getByText("Counted as wrong.")).toBeInTheDocument();
    expect(screen.getByText("It comes back in a later round.")).toBeInTheDocument();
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
    expect(screen.getByRole("heading", { name: "Round complete" })).toBeInTheDocument();
    expect(document.querySelector(".result-figure")).toHaveTextContent("0 / 5 correct");
    expect(document.querySelector(".result-facts")).toHaveTextContent("5 wrong");
    expect(loadHistory()).toHaveLength(5);
    expect(window.location.hash).toBe("#end");
    clickButton("Back to Practice");
    expect(screen.queryByRole("button", { name: "Resume round" })).not.toBeInTheDocument();
  });

  it("goes back to the previous question and shows its feedback again", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(wrongOption());
    clickButton("Next");
    clickButton("Previous");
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
  it("asks before the title leads home and pauses the round", async () => {
    renderApp();
    openQuestionScreen();
    clickLink("CCAR-F Study");
    expect(questionDialog()).toHaveTextContent("Leave the round?");
    await answerQuestion(false);
    expect(screen.getByRole("heading", { name: "Question 1 of 5" })).toBeInTheDocument();

    clickLink("CCAR-F Study");
    await answerQuestion(true);
    expect(screen.getByText("Round paused. Your progress is saved.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resume round" })).toBeInTheDocument();
  });

  it("asks before Help replaces a round", async () => {
    renderApp();
    openQuestionScreen();
    clickLink("Help");
    await answerQuestion(false);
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
    clickLink("Help");
    expect(window.location.hash).toBe("#help");
    expect(screen.getByRole("heading", { name: "Help" })).toBeInTheDocument();
    clickLink("CCAR-F Study");
    expect(
      within(screen.getByRole("main")).getByRole("heading", { name: "CCAR-F Study" }),
    ).toBeInTheDocument();
  });
});

describe("page head", () => {
  const backLink = () => within(screen.getByRole("main")).queryByRole("button", { name: "Home" });

  it.each(["#stats", "#learn"])("has no back link on the tab page %s", (hash) => {
    window.location.hash = hash;
    renderApp();
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(backLink()).toBeNull();
  });

  it.each(["#search", "#help", "#settings", "#diagnostic"])(
    "leads back to Home from %s, which is no tab",
    (hash) => {
      window.location.hash = hash;
      renderApp();
      expect(backLink()).toBeInTheDocument();
    },
  );
});

describe("page head of the ways to practise", () => {
  it.each(["#cards", "#browse", "#glossary"])(
    "leads back to the Practice overview from %s",
    (hash) => {
      window.location.hash = hash;
      renderApp();
      fireEvent.click(within(screen.getByRole("main")).getByRole("button", { name: "Practice" }));
      expect(window.location.hash).toBe("#practice");
      expect(screen.getByRole("heading", { level: 1, name: "Practice" })).toBeInTheDocument();
    },
  );
});

describe("tab bar", () => {
  const tabBar = () => screen.getByRole("navigation", { name: "Main" });

  it("opens a screen from its tab and marks the tab as current", () => {
    renderApp();
    fireEvent.click(within(tabBar()).getByRole("link", { name: "Stats" }));
    expect(window.location.hash).toBe("#stats");
    expect(within(tabBar()).getByRole("link", { name: "Stats" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(tabBar()).getByRole("link", { name: "Home" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("marks Practice, not Home, on the catalog page", () => {
    renderApp();
    clickButton("Practice");
    expect(within(tabBar()).getByRole("link", { name: "Practice" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(tabBar()).getByRole("link", { name: "Home" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("opens the Practice overview from the Practice tab and the main catalog from its Questions tile", () => {
    renderApp();
    fireEvent.click(within(tabBar()).getByRole("link", { name: "Practice" }));
    expect(window.location.hash).toBe("#practice");
    expect(screen.getByRole("heading", { level: 1, name: "Practice" })).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("main")).getByRole("link", { name: /^Questions/ }));
    expect(window.location.hash).toBe("#catalog/test");
    expect(screen.getByRole("heading", { level: 1, name: "Questions" })).toBeInTheDocument();
    expect(screen.getByText("Test catalog")).toHaveClass("practice-catalog");
  });

  it("is not there while a round runs", () => {
    renderApp();
    openQuestionScreen();
    expect(screen.queryByRole("navigation", { name: "Main" })).not.toBeInTheDocument();
  });

  it("leaves a modified click to the browser", () => {
    renderApp();
    fireEvent.click(within(tabBar()).getByRole("link", { name: "Stats" }), { ctrlKey: true });
    expect(window.location.hash).not.toBe("#stats");
  });
});

describe("More sheet", () => {
  const openMore = () => fireEvent.click(within(tabBar()).getByRole("button", { name: "More" }));
  const tabBar = () => screen.getByRole("navigation", { name: "Main" });
  const sheet = () => screen.getByRole("dialog", { name: "More" });

  it("is closed until the More tab is pressed", () => {
    renderApp();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    openMore();
    expect(
      within(sheet())
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Search", "Help", "Settings"]);
  });

  it("moves the focus into the sheet and back to the tab on Escape", () => {
    renderApp();
    openMore();
    expect(within(sheet()).getByRole("link", { name: "Search" })).toHaveFocus();
    fireEvent.keyDown(sheet(), { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(tabBar()).getByRole("button", { name: "More" })).toHaveFocus();
  });

  it("closes on a tap on the backdrop", () => {
    const { container } = renderApp();
    openMore();
    fireEvent.click(container.ownerDocument.querySelector(".sheet-backdrop") as Element);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens a place, closes itself and marks More as current", () => {
    renderApp();
    openMore();
    fireEvent.click(within(sheet()).getByRole("link", { name: "Help" }));
    expect(window.location.hash).toBe("#help");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(tabBar()).getByRole("button", { name: "More" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("marks the current place inside the sheet", () => {
    renderApp();
    clickLink("Settings");
    openMore();
    expect(within(sheet()).getByRole("link", { name: "Settings" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(sheet()).getByRole("link", { name: "Help" })).not.toHaveAttribute("aria-current");
  });

  it("keeps the Tab key inside the sheet", () => {
    renderApp();
    openMore();
    const theme = within(sheet()).getByRole("switch", { name: "Dark mode" });
    theme.focus();
    fireEvent.keyDown(theme, { key: "Tab" });
    const close = within(sheet()).getByRole("button", { name: "Close" });
    expect(close).toHaveFocus();
    fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
    expect(theme).toHaveFocus();
  });

  it("closes with its Close button and gives the focus back to the tab", () => {
    renderApp();
    openMore();
    fireEvent.click(within(sheet()).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(tabBar()).getByRole("button", { name: "More" })).toHaveFocus();
  });

  it("closes when the address changes under it, for example on Back", () => {
    renderApp();
    openMore();
    act(() => {
      window.location.hash = "#stats";
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("puts the focus on the new screen after a place is chosen", () => {
    renderApp();
    openMore();
    fireEvent.click(within(sheet()).getByRole("link", { name: "Help" }));
    expect(screen.getByRole("heading", { name: "Help" })).toHaveFocus();
  });

  it("returns the focus to the tab when the chosen place is already open", () => {
    renderApp();
    clickLink("Settings");
    openMore();
    fireEvent.click(within(sheet()).getByRole("link", { name: "Settings" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(tabBar()).getByRole("button", { name: "More" })).toHaveFocus();
  });

  it("switches the theme from the sheet", () => {
    renderApp();
    openMore();
    fireEvent.click(within(sheet()).getByRole("switch", { name: "Dark mode" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(within(sheet()).getByRole("switch", { name: "Dark mode" })).toBeChecked();
    expect(within(sheet()).getByText("On")).toBeInTheDocument();
  });
});

describe("top bar places", () => {
  const sections = () => screen.getByRole("navigation", { name: "Sections" });

  it("marks the current place with aria-current", () => {
    renderApp();
    clickLink("Settings");
    expect(within(sections()).getByRole("link", { name: "Settings" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(sections()).getByRole("link", { name: "Help" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("marks the title as the current place on Home and leads home from elsewhere", () => {
    renderApp();
    const title = () =>
      within(screen.getByRole("banner")).getByRole("link", { name: "CCAR-F Study" });
    expect(title()).toHaveAttribute("aria-current", "page");
    clickLink("Settings");
    expect(title()).not.toHaveAttribute("aria-current");
    fireEvent.click(title());
    expect(window.location.hash).toBe("#home");
  });

  it("names the slash key on the Search link while the shortcuts are on", () => {
    renderApp();
    expect(within(sections()).getByRole("link", { name: "Search" })).toHaveAttribute(
      "aria-keyshortcuts",
      "/",
    );
  });

  it("does not name the slash key when the shortcuts are off", () => {
    localStorage.setItem("ccarf.settings.v1", JSON.stringify({ shortcuts: false }));
    renderApp();
    expect(within(sections()).getByRole("link", { name: "Search" })).not.toHaveAttribute(
      "aria-keyshortcuts",
    );
  });

  it("opens the study notes from the top bar", () => {
    renderApp();
    fireEvent.click(within(sections()).getByRole("link", { name: "Notes" }));
    expect(window.location.hash).toBe("#learn");
  });

  it("stays on the question when the learner declines to leave", async () => {
    renderApp();
    openQuestionScreen();
    fireEvent.click(within(sections()).getByRole("link", { name: "Stats" }));
    await answerQuestion(false);
    expect(screen.getByRole("heading", { name: "Question 1 of 5" })).toBeInTheDocument();
  });
});

describe("keyboard access to the navigation", () => {
  it("opens Search with the slash key", () => {
    renderApp();
    fireEvent.keyDown(document, { key: "/" });
    expect(window.location.hash).toBe("#search");
  });

  it("does not open Search with the slash key while a round runs", () => {
    renderApp();
    openQuestionScreen();
    fireEvent.keyDown(document, { key: "/" });
    expect(screen.getByRole("heading", { name: "Question 1 of 5" })).toBeInTheDocument();
  });

  it("moves the focus to the content from the skip link", () => {
    renderApp();
    fireEvent.click(screen.getByRole("link", { name: "Skip to content" }));
    expect(screen.getByRole("main")).toHaveFocus();
    expect(window.location.hash).not.toBe("#app");
  });
});

describe("question dialog", () => {
  const askToLeave = () => {
    openQuestionScreen();
    // a real click focuses the link, fireEvent does not
    screen.getByRole("link", { name: "CCAR-F Study" }).focus();
    clickLink("CCAR-F Study");
  };

  it("gives the focus to the safe answer and names the choices", () => {
    renderApp();
    askToLeave();
    const buttons = within(questionDialog()).getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual(["Keep going", "Pause and leave"]);
    expect(buttons[0]).toHaveFocus();
  });

  it("cancels with Escape and gives the focus back to the link that asked", async () => {
    renderApp();
    askToLeave();
    fireEvent.keyDown(questionDialog(), { key: "Escape" });
    expect(noQuestionDialog()).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Question 1 of 5" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "CCAR-F Study" })).toHaveFocus();
  });

  it("cancels with a tap beside the dialog but not inside it", async () => {
    renderApp();
    askToLeave();
    fireEvent.click(questionDialog());
    expect(questionDialog()).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(questionDialog().parentElement!);
    });
    expect(noQuestionDialog()).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Question 1 of 5" })).toBeInTheDocument();
  });

  it("keeps Tab inside the dialog", () => {
    renderApp();
    askToLeave();
    const [keep, leave] = within(questionDialog()).getAllByRole("button");
    leave!.focus();
    fireEvent.keyDown(leave!, { key: "Tab" });
    expect(keep).toHaveFocus();
    fireEvent.keyDown(keep!, { key: "Tab", shiftKey: true });
    expect(leave).toHaveFocus();
  });

  it("does not answer the question behind it when a letter is typed", () => {
    renderApp();
    askToLeave();
    fireEvent.keyDown(within(questionDialog()).getAllByRole("button")[0]!, { key: "a" });
    expect(screen.getByRole("button", { name: /option 0/ })).not.toHaveClass("selected");
    expect(questionDialog()).toBeInTheDocument();
  });

  it("asks when the browser goes back out of a round, and keeps the round when declined", async () => {
    renderApp();
    openQuestionScreen();
    window.history.replaceState(null, "", "#home");
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(questionDialog()).toHaveTextContent("Leave the round?");
    await answerQuestion(false);
    expect(screen.getByRole("heading", { name: "Question 1 of 5" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#run");
  });

  it("pauses the round when the browser goes back and the learner agrees", async () => {
    renderApp();
    openQuestionScreen();
    window.history.replaceState(null, "", "#home");
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    await answerQuestion(true);
    expect(screen.getByRole("button", { name: "Resume round" })).toBeInTheDocument();
  });

  it("closes an open question when the screen changes", async () => {
    renderApp();
    askToLeave();
    window.history.replaceState(null, "", "#help");
    await act(async () => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    // the popstate asked its own question: the first one is gone, only one dialog is open
    expect(screen.getAllByRole("alertdialog")).toHaveLength(1);
  });
});
