import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { KEY_RUNS, saveHistory, saveProgress } from "../storage";
import { makeCatalog, makeFullCatalog, makeQuestion } from "../test-helpers";
import type { HistoryEntry, ProgressEntry } from "../types";
import {
  EXAM_CATALOG,
  TEST_CATALOG,
  clickButton,
  openQuestionsPage,
  openFocus,
  openMockExam,
  answerQuestion,
  openRoundOptions,
  renderApp,
} from "../test-render";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
});

function seenEntry(): ProgressEntry {
  return { box: 2, right: 1, wrong: 0, last: 1, byDevice: { legacy: { right: 1, wrong: 0 } } };
}

function seeDomain(domain: string) {
  const progress: Record<string, ProgressEntry> = {};
  for (const question of TEST_CATALOG.questions) {
    if (question.domain === domain) progress[`${TEST_CATALOG.id}::${question.id}`] = seenEntry();
  }
  saveProgress(progress);
}

function answersWrongIn(domain: string) {
  const catalog = TEST_CATALOG;
  const question = catalog.questions.find((item) => item.domain === domain);
  const history: HistoryEntry[] = Array.from({ length: 10 }, (_, index) => ({
    t: index + 1,
    catalogId: catalog.id,
    questionId: question?.id ?? "",
    domain: domain as HistoryEntry["domain"],
    correct: false,
    mode: "learn",
  }));
  saveHistory(history);
}

function wrongInBox1(domain: string) {
  const question = TEST_CATALOG.questions.find((item) => item.domain === domain);
  saveProgress({
    [`${TEST_CATALOG.id}::${question?.id}`]: {
      box: 1,
      right: 0,
      wrong: 1,
      last: 1,
      byDevice: { legacy: { right: 0, wrong: 1 } },
    },
  });
}

const main = () => within(screen.getByRole("main"));

function pauseARound() {
  renderApp();
  clickButton("Practice");
  clickButton("5");
  clickButton("Start round");
  clickButton(/Pause/);
  clickButton("New round");
}

describe("Practice page head", () => {
  it("shows the round setup on Questions and the exam setup on Mock exam, with no switch between them", () => {
    renderApp([EXAM_CATALOG]);
    clickButton("Practice");
    expect(screen.getByRole("heading", { level: 1, name: "Questions" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Questions per round" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Practice type" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mock exam" })).not.toBeInTheDocument();

    openMockExam();
    expect(screen.getByRole("heading", { level: 1, name: "Mock exam" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Questions per round" })).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Practice type" })).not.toBeInTheDocument();
  });

  it("opens the round view again from the Questions entry of the menu", () => {
    renderApp([EXAM_CATALOG]);
    clickButton("Practice");
    openMockExam();
    fireEvent.click(screen.getByRole("button", { name: "Practice menu" }));
    fireEvent.click(
      within(screen.getByRole("navigation", { name: "Practice" })).getByRole("link", {
        name: /^Questions/,
      }),
    );
    expect(screen.getByRole("group", { name: "Questions per round" })).toBeInTheDocument();
  });

  it("opens the exam view from its address", () => {
    window.location.hash = "#catalog/exam/exam";
    renderApp([EXAM_CATALOG]);
    expect(screen.getByRole("heading", { level: 1, name: "Mock exam" })).toBeInTheDocument();
  });

  it("shows the round setup for a catalog without an exam even at the exam address", () => {
    window.location.hash = "#catalog/no-exam/exam";
    renderApp([makeFullCatalog(4, { id: "no-exam", noExam: true })]);
    expect(screen.getByRole("heading", { level: 1, name: "Questions" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Questions per round" })).toBeInTheDocument();
  });

  it("is titled Questions, names the catalog under it and has no back link to Home", () => {
    renderApp();
    clickButton("Practice");
    const title = screen.getByRole("heading", { level: 1, name: "Questions" });
    expect(within(title).getByText("Questions").tagName).toBe("STRONG");
    expect(screen.getByText("Test catalog")).toHaveClass("practice-catalog");
    expect(main().queryByRole("button", { name: "Home" })).not.toBeInTheDocument();
  });

  it("puts the headings inside the round panel one level below Round", () => {
    renderApp();
    clickButton("Practice");
    expect(screen.getByRole("heading", { level: 2, name: "Round" })).toBeInTheDocument();
    for (const name of ["Questions per round", "Focus"]) {
      expect(screen.getByRole("heading", { level: 3, name })).toBeInTheDocument();
    }
  });

  it("keeps the two switches behind Options until they are asked for", () => {
    renderApp();
    clickButton("Practice");
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    openRoundOptions();
    expect(screen.getAllByRole("switch")).toHaveLength(2);
  });
});

describe("focus of a round", () => {
  function openCatalog() {
    renderApp();
    clickButton("Practice");
  }

  it("sits closed on all domains and lists the choices after Change", () => {
    openCatalog();
    expect(screen.getByRole("button", { name: /^All All domains Change$/ })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.queryByRole("group", { name: "Domain filter" })).not.toBeInTheDocument();
    openFocus();
    const list = within(screen.getByRole("group", { name: "Domain filter" }));
    expect(list.getAllByRole("button")).toHaveLength(6);
    expect(list.getByRole("button", { name: /^All All domains/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("closes after a choice, shows it and saves it", () => {
    openCatalog();
    openFocus();
    clickButton(/^D2 Tool Design/);
    expect(screen.queryByRole("group", { name: "Domain filter" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^D2 Tool Design.* Change$/ })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("ccarf.settings.v1") ?? "{}").domain).toBe("D2");
    expect(screen.getByText(/Only 4 questions available here/)).toBeInTheDocument();
  });

  it("keeps the scenarios behind By scenario and opens them for a scenario focus", () => {
    openCatalog();
    openFocus();
    expect(screen.queryByRole("group", { name: "Scenario filter" })).not.toBeInTheDocument();
    clickButton("By scenario");
    clickButton("S2 Scenario s2");
    expect(screen.getByRole("button", { name: /^S2 Scenario s2 Change$/ })).toBeInTheDocument();
    openFocus();
    expect(screen.getByRole("group", { name: "Scenario filter" })).toBeInTheDocument();
  });

  it("clears the scenario with All and the domain with a scenario", () => {
    openCatalog();
    openFocus();
    clickButton(/^D1 Agentic/);
    openFocus();
    clickButton("By scenario");
    clickButton("S1 Scenario s1");
    expect(JSON.parse(localStorage.getItem("ccarf.settings.v1") ?? "{}").domain).toBe(
      "scenario:s1",
    );
    openFocus();
    clickButton(/^All All domains/);
    expect(JSON.parse(localStorage.getItem("ccarf.settings.v1") ?? "{}").domain).toBe("all");
  });

  it("names the focus in the mistakes button", () => {
    wrongInBox1("D3");
    openCatalog();
    expect(screen.getByRole("button", { name: "Practice my mistakes (1)" })).toBeInTheDocument();
    openFocus();
    clickButton(/^D3 Claude Code/);
    expect(
      screen.getByRole("button", { name: "Practice my mistakes in D3 (1)" }),
    ).toBeInTheDocument();
  });

  it("starts the round with the chosen focus", () => {
    openCatalog();
    openFocus();
    clickButton(/^D4 Prompt/);
    clickButton("Start round");
    expect(screen.getByRole("heading", { name: /Question 1 of 4/ })).toBeInTheDocument();
    expect(screen.getByText("D4")).toBeInTheDocument();
  });

  it("has no focus choice for a catalog with one domain and no scenarios", () => {
    renderApp([makeCatalog([makeQuestion("q1"), makeQuestion("q2")], { id: "single" })]);
    clickButton("Practice");
    expect(screen.queryByRole("heading", { name: "Focus" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Focused practice" })).not.toBeInTheDocument();
  });

  it("keeps the weak domains and the diagnostic out of the round panel", () => {
    answersWrongIn("D2");
    renderApp();
    clickButton("Practice");
    clickButton("5");
    clickButton("Start round");
    clickButton(/Pause/);
    clickButton("New round");
    const focused = screen.getByRole("heading", {
      level: 2,
      name: "Focused practice",
    }).parentElement;
    expect(focused).not.toBeNull();
    const panel = within(focused as HTMLElement);
    expect(panel.getByText("Ignores the focus above.")).toBeInTheDocument();
    expect(
      panel.getByRole("button", { name: "Practice domains below target (D2)" }),
    ).toBeInTheDocument();
    expect(panel.getByRole("button", { name: "Diagnostic" })).toBeInTheDocument();
    expect(panel.queryByRole("button", { name: /mistakes/ })).not.toBeInTheDocument();
  });
});

describe("suggested round", () => {
  it("suggests the diagnostic to a new learner and hides the duplicate button", () => {
    renderApp();
    clickButton("Practice");
    expect(screen.getByText(/Not sure where to begin\?/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start with a Diagnostic" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Diagnostic" })).not.toBeInTheDocument();
  });

  it("suggests the least seen domain once the learner has started and starts that round", () => {
    seeDomain("D1");
    renderApp();
    clickButton("Practice");
    expect(
      screen.queryByRole("button", { name: "Start with a Diagnostic" }),
    ).not.toBeInTheDocument();
    clickButton("Start a D2 round");
    expect(screen.getByRole("heading", { name: /Question 1 of \d+/ })).toBeInTheDocument();
    expect(screen.getByText("D2")).toBeInTheDocument();
  });

  it("is not shown while a round is paused", () => {
    seeDomain("D1");
    pauseARound();
    expect(screen.queryByRole("button", { name: /^Start a D\d round$/ })).not.toBeInTheDocument();
  });
});

describe("paused round", () => {
  it("shows the progress and resumes on the same question", () => {
    pauseARound();
    expect(screen.getByText("Paused round")).toBeInTheDocument();
    expect(screen.getByText("0 of 5 done")).toBeInTheDocument();
    clickButton("Resume round");
    expect(screen.getByRole("heading", { name: "Question 1 of 5" })).toBeInTheDocument();
  });

  it("makes Resume the main action and the new round a second one", () => {
    pauseARound();
    expect(screen.getByRole("button", { name: "Resume round" })).not.toHaveClass("secondary");
    expect(screen.getByRole("button", { name: "Start round" })).toHaveClass("secondary");
    expect(screen.queryByText(/replaces your paused round/)).not.toBeInTheDocument();
  });

  it("says what the paused round is about", () => {
    renderApp();
    clickButton("Practice");
    openFocus();
    clickButton(/^D2 /);
    clickButton("5");
    clickButton("Start round");
    clickButton(/Pause/);
    clickButton("New round");
    expect(screen.getByText("Paused round · D2")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "New round" })).toBeInTheDocument();
  });

  it("discards the paused round only after the learner confirms", async () => {
    pauseARound();
    clickButton("Discard round");
    await answerQuestion(false);
    expect(screen.getByRole("button", { name: "Resume round" })).toBeInTheDocument();
    clickButton("Discard round");
    await answerQuestion(true);
    expect(screen.queryByRole("button", { name: "Resume round" })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(KEY_RUNS) ?? "{}")).toEqual({});
  });

  it("shows no Resume button without a paused round", () => {
    renderApp();
    clickButton("Practice");
    expect(screen.queryByRole("button", { name: "Resume round" })).not.toBeInTheDocument();
  });

  it("makes the suggestion the main button and Start round the second one", () => {
    renderApp();
    clickButton("Practice");
    expect(screen.getByRole("button", { name: "Start with a Diagnostic" })).not.toHaveClass(
      "secondary",
    );
    expect(screen.getByRole("button", { name: "Start round" })).toHaveClass("secondary");
  });

  it("makes Start round the main button when there is no suggestion and nothing paused", () => {
    renderApp([makeFullCatalog(4, { id: "fixed", fixedRound: true })]);
    clickButton("Practice");
    expect(screen.getByRole("button", { name: "Start round" })).not.toHaveClass("secondary");
  });
});

describe("running exam on the round view", () => {
  it("offers Resume exam so the exam is not hidden behind the switch", () => {
    renderApp([EXAM_CATALOG]);
    clickButton("Practice");
    openMockExam();
    clickButton("Start exam");
    clickButton(/Pause the exam/);
    openQuestionsPage();
    expect(screen.getByText("Paused exam")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Resume exam" }));
    expect(screen.getByRole("heading", { name: "Question 1 of 60" })).toBeInTheDocument();
  });

  it("discards the running exam from the round view only after the learner confirms", async () => {
    renderApp([EXAM_CATALOG]);
    clickButton("Practice");
    openMockExam();
    clickButton("Start exam");
    clickButton(/Pause the exam/);
    openQuestionsPage();
    clickButton("Discard exam");
    await answerQuestion(false);
    expect(screen.getByText("Paused exam")).toBeInTheDocument();
    clickButton("Discard exam");
    await answerQuestion(true);
    expect(screen.queryByText("Exam paused")).not.toBeInTheDocument();
  });
});

describe("short hints and help link", () => {
  it("explains the mistakes and weak buttons in one line", () => {
    renderApp();
    clickButton("Practice");
    expect(screen.getAllByText("No mistakes yet.")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: /Practice my mistakes/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Focused practice" })).not.toBeInTheDocument();
    expect(screen.queryByText(/box 1/)).not.toBeInTheDocument();
  });

  it("leaves out the diagnostic hint's long explanation", () => {
    seeDomain("D1");
    renderApp();
    clickButton("Practice");
    expect(screen.getByText("20 questions across the domains.")).toBeInTheDocument();
  });

  it("opens the help from How rounds work", () => {
    renderApp();
    clickButton("Practice");
    clickButton("How rounds work");
    expect(screen.getByRole("heading", { name: "Help", level: 1 })).toBeInTheDocument();
  });

  it("has no button to reset the progress on the Practice page", () => {
    renderApp();
    clickButton("Practice");
    expect(screen.queryByRole("button", { name: /Reset progress/ })).not.toBeInTheDocument();
  });
});

function taskedCatalog() {
  const catalog = makeFullCatalog(4, { id: "test", title: "Test catalog" });
  catalog.questions = catalog.questions.map((question, index) => {
    if (index < 2) return { ...question, taskStatement: "1.1" };
    if (index < 4) return { ...question, taskStatement: "1.2" };
    return question;
  });
  return catalog;
}

describe("task statement list", () => {
  it("groups the statements by domain behind one fold-out", () => {
    renderApp([taskedCatalog()]);
    clickButton("Practice");
    expect(screen.getByText("By task statement (2)")).toBeInTheDocument();
    const group = screen.getByText("Agentic Architecture & Orchestration").closest("details");
    expect(group).not.toBeNull();
    expect(
      within(group as HTMLElement).getByRole("button", { name: /^Practice task statement 1\.1: / }),
    ).toBeInTheDocument();
    expect(group).not.toHaveAttribute("open");
  });

  it("opens a domain by itself when one of its statements is weak", () => {
    const catalog = taskedCatalog();
    const weakQuestion = catalog.questions[0];
    saveProgress({
      [`test::${weakQuestion?.id}`]: {
        box: 1,
        right: 0,
        wrong: 3,
        last: 1,
        byDevice: { legacy: { right: 0, wrong: 3 } },
      },
    });
    renderApp([catalog]);
    clickButton("Practice");
    const group = screen.getByText("Agentic Architecture & Orchestration").closest("details");
    expect(group).toHaveAttribute("open");
    expect(within(group as HTMLElement).getByText("1 below target · 2")).toBeInTheDocument();
  });

  it("calls only the weakest statement a weak area and the others below target", () => {
    const catalog = taskedCatalog();
    const entry = (right: number, wrong: number) => ({
      box: 1,
      right,
      wrong,
      last: 1,
      byDevice: { legacy: { right, wrong } },
    });
    // 1.1 at 25 %, 1.2 at 0 %: both under the threshold, 1.2 is the weakest
    saveProgress({
      [`test::${catalog.questions[0]?.id}`]: entry(1, 3),
      [`test::${catalog.questions[2]?.id}`]: entry(0, 4),
    });
    renderApp([catalog]);
    clickButton("Practice");
    const rowOf = (id: string) =>
      screen.getByRole("button", { name: new RegExp(`^Practice task statement ${id}:`) });
    expect(within(rowOf("1.2")).getByText("Weak area")).toBeInTheDocument();
    expect(within(rowOf("1.1")).getByText("Below target")).toBeInTheDocument();
    expect(within(rowOf("1.1")).queryByText("Weak area")).not.toBeInTheDocument();
  });

  it("offers the study note next to a statement that has one", () => {
    renderApp([taskedCatalog()]);
    clickButton("Practice");
    clickButton("Notes for task 1.1");
    expect(window.location.hash).toBe("#learn/1.1");
  });
});

describe("weak domain", () => {
  it("offers a round of the weak domains in Focused practice", () => {
    answersWrongIn("D2");
    renderApp();
    clickButton("Practice");
    clickButton("Practice domains below target (D2)");
    expect(screen.getByRole("heading", { name: /Question 1 of \d+/ })).toBeInTheDocument();
    expect(screen.getByText("D2")).toBeInTheDocument();
  });

  it("leaves out the weak domains button when the suggestion starts the one weak domain", () => {
    answersWrongIn("D2");
    seeDomain("D1");
    renderApp();
    clickButton("Practice");
    const suggested = screen.queryByRole("button", { name: /^Start a D2 round$/ });
    expect(suggested).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Practice domains below target/ }),
    ).not.toBeInTheDocument();
  });

  it("marks only the weakest domain as weak area and the others below target", () => {
    const answers = (domain: "D2" | "D3", correctCount: number): HistoryEntry[] => {
      const question = TEST_CATALOG.questions.find((item) => item.domain === domain);
      return Array.from({ length: 10 }, (_, index) => ({
        t: index + 1,
        catalogId: TEST_CATALOG.id,
        questionId: question?.id ?? "",
        domain,
        correct: index < correctCount,
        mode: "learn",
      }));
    };
    saveHistory([...answers("D2", 3), ...answers("D3", 0)]);
    renderApp();
    clickButton("Practice");
    expect(screen.getAllByText("Weak area")).toHaveLength(1);
    expect(screen.getByText("Below target")).toBeInTheDocument();
  });

  it("marks the weak domain without a second button to start it", () => {
    answersWrongIn("D2");
    renderApp();
    clickButton("Practice");
    expect(screen.getByText("Weak area")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Practice D\d$/ })).not.toBeInTheDocument();
  });
});

describe("domain rates", () => {
  it("say when they appear instead of listing a dash for every domain", () => {
    renderApp();
    clickButton("Practice");
    expect(
      screen.getByText("Your rate per domain appears after your first answers."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Rate of your last/)).not.toBeInTheDocument();
  });

  it("list the five domains once there is an answer", () => {
    answersWrongIn("D2");
    renderApp();
    clickButton("Practice");
    expect(screen.getByText(/Rate of your last/)).toBeInTheDocument();
  });
});

describe("task statement groups", () => {
  // Which statement is the weakest is decided by weakestStatement (stats.test.ts)
  it("stay closed while no statement is weak", () => {
    const catalog = makeFullCatalog(4, { id: "test", title: "Test catalog" });
    catalog.questions = catalog.questions.map((question, index) => {
      if (index < 2) return { ...question, taskStatement: "1.1" };
      if (index < 4) return { ...question, taskStatement: "1.2" };
      return question;
    });
    renderApp([catalog]);
    clickButton("Practice");
    const groups = document.querySelectorAll("details.task-group");
    expect(groups.length).toBeGreaterThan(0);
    expect(Array.from(groups).filter((group) => group.hasAttribute("open"))).toHaveLength(0);
  });
});
