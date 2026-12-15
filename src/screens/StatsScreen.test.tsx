import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveExamResults, saveFlag, saveHistory, saveProgress, saveRounds } from "../storage";
import { act } from "react";
import type { Domain } from "../config";
import type { HistoryEntry } from "../types";
import { makeCatalog, makeQuestion } from "../test-helpers";
import {
  EXAM_CATALOG,
  TEST_CATALOG,
  answerQuestion,
  clickButton,
  clickSectionLink,
  renderApp,
} from "../test-render";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
});

function openStats() {
  renderApp();
  clickSectionLink("Stats");
}

const NOW = Date.UTC(2026, 11, 13, 12);

// answers to the questions of the test catalog (four per domain, ids like d1-0)
function historyOf(domain: Domain, flags: boolean[], startAt = 1): HistoryEntry[] {
  return flags.map((correct, index) => ({
    t: startAt + index,
    catalogId: "test",
    questionId: `${domain.toLowerCase()}-${index % 4}`,
    domain,
    correct,
    mode: "learn",
  }));
}

function domainRow(domain: Domain): HTMLElement {
  const row = screen
    .getAllByRole("listitem")
    .find((item) => item.querySelector(".stats-domain-code")?.textContent === domain);
  if (!row) throw new Error(`no row for ${domain}`);
  return row;
}

describe("statistics page", () => {
  it("opens from the navigation and shows the title", () => {
    openStats();
    expect(screen.getByRole("heading", { name: "Your stats" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#stats");
  });

  it("says so when nothing was practised yet", () => {
    openStats();
    expect(screen.getByRole("heading", { name: "Test catalog" })).toBeInTheDocument();
    expect(screen.getByText("No finished rounds yet.")).toBeInTheDocument();
    expect(screen.getByText("No mock exams yet.")).toBeInTheDocument();
    expect(screen.getByText(/Nothing to measure yet/)).toBeInTheDocument();
    // no dashes for rates that do not exist yet
    expect(screen.queryByText("All time")).not.toBeInTheDocument();
    expect(
      screen.getByText("Your rate per domain appears after your first answers."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start a round" })).toBeInTheDocument();
  });

  it("names the three readiness criteria with their own numbers", () => {
    openStats();
    expect(screen.getByText(/readiness criteria met/).parentElement).toHaveTextContent(
      "0 / 3 readiness criteria met",
    );
    expect(screen.getByText(/domains at 70 % over the last 100 answers/)).toBeInTheDocument();
    expect(screen.getByText(/of the questions seen \(goal 80 %\)/)).toBeInTheDocument();
    expect(screen.getByText(/timed mock exams at 72 % or more/)).toBeInTheDocument();
  });

  it("shows the rate per domain and marks a weak area once", () => {
    saveHistory([
      ...historyOf(
        "D1",
        Array.from({ length: 10 }, () => false),
      ),
      ...historyOf(
        "D2",
        Array.from({ length: 10 }, () => true),
        100,
      ),
    ]);
    openStats();
    expect(domainRow("D1")).toHaveTextContent("0 %");
    expect(domainRow("D1")).toHaveTextContent("Weak area · 70 points under target");
    expect(domainRow("D2")).toHaveTextContent("100 %");
    expect(domainRow("D2")).toHaveTextContent("On target");
    expect(domainRow("D2")).not.toHaveTextContent("Weak area");
  });

  it("gives every domain bar a name for screen readers", () => {
    saveHistory(
      historyOf(
        "D2",
        Array.from({ length: 10 }, () => true),
      ),
    );
    openStats();
    expect(
      within(domainRow("D2")).getByRole("img", { name: "100 percent, target 70" }),
    ).toBeInTheDocument();
  });

  it("calls a domain with few answers not enough data", () => {
    saveHistory(historyOf("D3", [true, true]));
    openStats();
    expect(domainRow("D3")).toHaveTextContent("Not enough data yet · 2 of 10 answers");
    expect(domainRow("D3")).not.toHaveTextContent("Weak area");
  });

  it("names the weakest domain and starts a round in it", () => {
    saveHistory(
      historyOf(
        "D1",
        Array.from({ length: 10 }, () => false),
      ),
    );
    openStats();
    expect(screen.getByText("D1 is your weakest domain")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Practice D1" })[0]!);
    expect(window.location.hash).toBe("#run");
  });

  it("leads from the weakest domain to its study notes", () => {
    saveHistory(
      historyOf(
        "D1",
        Array.from({ length: 10 }, () => false),
      ),
    );
    openStats();
    clickButton("Notes D1");
    expect(window.location.hash).toBe("#learn/1.1");
  });

  it("says there is no weak area when every rated domain is on target", () => {
    saveHistory(
      historyOf(
        "D2",
        Array.from({ length: 10 }, () => true),
      ),
    );
    openStats();
    expect(screen.getByText("No weak area right now.")).toBeInTheDocument();
    expect(screen.queryByText(/is your weakest domain/)).not.toBeInTheDocument();
  });

  it("draws the trend once enough answers exist", () => {
    saveHistory(
      historyOf(
        "D1",
        Array.from({ length: 80 }, (_, index) => index >= 20),
      ),
    );
    openStats();
    expect(
      screen.getByRole("img", { name: /Rate over the last 100 answers: \d+ % on .*, \d+ % now/ }),
    ).toBeInTheDocument();
  });

  it("draws no trend with few answers", () => {
    saveHistory(
      historyOf(
        "D1",
        Array.from({ length: 12 }, () => true),
      ),
    );
    openStats();
    expect(screen.queryByRole("img", { name: /Rate over the last/ })).not.toBeInTheDocument();
  });

  it("lists finished rounds and mock exams", () => {
    saveRounds([{ t: NOW, catalogId: "test", length: 10, correct: 7, percent: 70 }]);
    saveExamResults([
      {
        t: NOW,
        catalogId: "test",
        total: 60,
        correct: 50,
        percent: 83,
        perDomain: { D1: { correct: 12, total: 16 } },
        timedOut: true,
        mode: "untimed",
        durationSeconds: 100,
      },
    ]);
    openStats();
    expect(screen.getByText("7/10 · 70 %")).toBeInTheDocument();
    expect(screen.getByText("50/60 · 83 %")).toBeInTheDocument();
    expect(screen.getByText("Above ≈72 %")).toBeInTheDocument();
    expect(screen.getByText(/time ran out · no time limit/)).toBeInTheDocument();
    expect(screen.getByText("75 %", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getAllByText("13 Dec")).toHaveLength(2);
  });

  it("marks an exam below the threshold", () => {
    saveExamResults([
      {
        t: NOW,
        catalogId: "test",
        total: 60,
        correct: 43,
        percent: 72,
        perDomain: {},
        timedOut: false,
        mode: "timed",
        durationSeconds: 100,
      },
    ]);
    openStats();
    expect(screen.getByText("Below ≈72 %")).toBeInTheDocument();
  });

  it("keeps the statistics of another catalog folded until asked", () => {
    renderApp([TEST_CATALOG, EXAM_CATALOG]);
    clickSectionLink("Stats");
    expect(screen.getByRole("heading", { name: "More catalogs" })).toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: "Show statistics" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getAllByText("No finished rounds yet.")).toHaveLength(1);
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Hide statistics" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    // a catalog nobody has answered in shows one line instead of three empty sections
    expect(screen.getByText("Nothing answered yet.")).toBeInTheDocument();
    expect(screen.getAllByText("No finished rounds yet.")).toHaveLength(1);
  });

  it("lists the sections of a folded catalog once it has answers", () => {
    saveRounds([{ t: NOW, catalogId: "exam", length: 10, correct: 7, percent: 70 }]);
    renderApp([TEST_CATALOG, EXAM_CATALOG]);
    clickSectionLink("Stats");
    fireEvent.click(screen.getByRole("button", { name: "Show statistics" }));
    expect(screen.getByText("7/10 · 70 %")).toBeInTheDocument();
    expect(screen.queryByText("Nothing answered yet.")).not.toBeInTheDocument();
  });

  it("hides the readiness criteria of a catalog that has one fixed round", () => {
    const small = { ...EXAM_CATALOG, fixedRound: true };
    renderApp([TEST_CATALOG, small]);
    clickSectionLink("Stats");
    expect(screen.getByText("Questions seen")).toBeInTheDocument();
    expect(screen.queryByText("Criteria met")).not.toBeInTheDocument();
  });

  it("names the readiness criteria of a catalog with exams", () => {
    renderApp([TEST_CATALOG, EXAM_CATALOG]);
    clickSectionLink("Stats");
    expect(screen.getByText("Criteria met")).toBeInTheDocument();
  });
});

describe("leading on from the domains", () => {
  const falseAnswers = (count: number) => Array.from({ length: count }, () => false);

  it("names the domains that are not on target in the deck", () => {
    saveHistory([
      ...historyOf(
        "D1",
        Array.from({ length: 10 }, () => true),
      ),
      ...historyOf("D3", falseAnswers(10), 100),
    ]);
    openStats();
    expect(screen.getByText(/Missing D2, D3, D4, D5/)).toBeInTheDocument();
  });

  it("offers a round in every domain under the target, not only the weakest", () => {
    saveHistory([
      ...historyOf("D1", falseAnswers(10)),
      ...historyOf(
        "D2",
        Array.from({ length: 10 }, (_, index) => index < 6),
        100,
      ),
    ]);
    openStats();
    expect(
      within(domainRow("D1")).getByRole("button", { name: "Practice D1" }),
    ).toBeInTheDocument();
    expect(
      within(domainRow("D2")).getByRole("button", { name: "Practice D2" }),
    ).toBeInTheDocument();
    expect(domainRow("D2")).toHaveTextContent("Below target · 10 points under target");
    expect(domainRow("D2")).not.toHaveTextContent("Weak area");
  });

  it("offers no round in a domain on target or without data", () => {
    saveHistory(
      historyOf(
        "D2",
        Array.from({ length: 10 }, () => true),
      ),
    );
    openStats();
    expect(within(domainRow("D2")).queryByRole("button")).not.toBeInTheDocument();
    expect(within(domainRow("D4")).queryByRole("button")).not.toBeInTheDocument();
  });

  it("starts a round in the chosen domain", () => {
    saveHistory([...historyOf("D1", falseAnswers(10)), ...historyOf("D2", falseAnswers(10), 100)]);
    openStats();
    fireEvent.click(within(domainRow("D2")).getByRole("button", { name: "Practice D2" }));
    expect(window.location.hash).toBe("#run");
  });

  it("puts the weakest domain first on request", () => {
    saveHistory([
      ...historyOf(
        "D1",
        Array.from({ length: 10 }, () => true),
      ),
      ...historyOf("D4", falseAnswers(10), 100),
    ]);
    openStats();
    const codes = () =>
      Array.from(document.querySelectorAll(".stats-domain-code")).map((item) => item.textContent);
    expect(codes()[0]).toBe("D1");
    const button = screen.getByRole("button", { name: "Weakest first" });
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(codes()[0]).toBe("D4");
    expect(codes().at(-1)).not.toBe("D4");
  });

  it("names the all-time rate of a domain only when it differs from the recent one", () => {
    // the last answers are all right, but over the years D1 was right 40 % of the time
    saveHistory(
      historyOf(
        "D1",
        Array.from({ length: 20 }, () => true),
      ),
    );
    saveProgress({
      "test::d1-0": {
        box: 1,
        right: 8,
        wrong: 12,
        last: 1,
        byDevice: { legacy: { right: 8, wrong: 12 } },
      },
    });
    openStats();
    expect(domainRow("D1")).toHaveTextContent("100 %");
    expect(domainRow("D1")).toHaveTextContent("40 % all time");
    expect(domainRow("D2")).not.toHaveTextContent("all time");
  });

  it("explains what a weak area is", () => {
    saveHistory(historyOf("D1", falseAnswers(10)));
    openStats();
    expect(
      screen.getByText(/Weak area: the lowest rate among the domains under the target/),
    ).toBeInTheDocument();
  });

  it("leads from the weakest domain of an exam to a round in it", () => {
    saveExamResults([
      {
        t: NOW,
        catalogId: "test",
        total: 60,
        correct: 43,
        percent: 72,
        perDomain: { D1: { correct: 14, total: 16 }, D4: { correct: 8, total: 16 } },
        timedOut: false,
        mode: "timed",
        durationSeconds: 100,
      },
    ]);
    openStats();
    expect(screen.getByText(/lowest/)).toBeInTheDocument();
    clickButton("Practice D4");
    expect(window.location.hash).toBe("#run");
  });

  it("offers no round for an exam without a domain under the pass line", () => {
    saveExamResults([
      {
        t: NOW,
        catalogId: "test",
        total: 60,
        correct: 50,
        percent: 83,
        perDomain: { D1: { correct: 14, total: 16 } },
        timedOut: false,
        mode: "timed",
        durationSeconds: 100,
      },
    ]);
    openStats();
    expect(screen.queryByText(/lowest/)).not.toBeInTheDocument();
  });
});

describe("recent rounds", () => {
  function rounds(count: number) {
    return Array.from({ length: count }, (_, index) => ({
      t: NOW + index * 1000,
      catalogId: "test",
      length: 10,
      correct: index < count - 5 ? 5 : 8,
      percent: index < count - 5 ? 50 : 80,
    }));
  }

  it("summarises the rounds and says how far they moved", () => {
    saveRounds(rounds(8));
    openStats();
    expect(screen.getByText(/over the last 5 rounds/).parentElement).toHaveTextContent(
      "Average 80 % over the last 5 rounds, up 30 points on the rounds before",
    );
  });

  it("shows the newest five rounds and the rest on request", () => {
    saveRounds(rounds(8));
    openStats();
    const list = () => document.querySelectorAll("#stats-rounds li").length;
    expect(list()).toBe(5);
    const toggle = screen.getByRole("button", { name: "Show all 8 rounds" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(list()).toBe(8);
    clickButton("Show fewer rounds");
    expect(list()).toBe(5);
  });

  it("needs no toggle and no summary for a single round", () => {
    saveRounds(rounds(1));
    openStats();
    expect(screen.queryByText(/Average/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Show all/ })).not.toBeInTheDocument();
  });
});

describe("reported questions", () => {
  it("is folded and counts the reports", () => {
    saveFlag("test", "d1-0", "");
    openStats();
    expect(screen.getByRole("heading", { name: "Reported questions · 1" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Download list" })).not.toBeInTheDocument();
  });

  it("does not take room on the page while there is no report", () => {
    openStats();
    expect(screen.queryByText(/Reported questions/)).not.toBeInTheDocument();
  });

  it("opens with a name that says what it opens", () => {
    saveFlag("test", "d1-0", "");
    openStats();
    const toggle = screen.getByRole("button", { name: "Show reported questions" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Hide reported questions" })).toBeInTheDocument();
  });

  it("names the domain instead of the id of a reported question", () => {
    saveFlag("test", "d1-0", "answer B also fits");
    openStats();
    clickButton("Show reported questions");
    expect(screen.getByText("Question d1-0?")).toBeInTheDocument();
    expect(screen.getByText("answer B also fits")).toBeInTheDocument();
    expect(screen.getByText(/^D1 · /)).toBeInTheDocument();
    expect(screen.queryByText(/d1-0 ·/)).not.toBeInTheDocument();
  });

  it("leads to the study notes of the task statement of a reported question", () => {
    saveFlag("test", "d1-0", "");
    const catalog = {
      ...TEST_CATALOG,
      questions: TEST_CATALOG.questions.map((item) =>
        item.id === "d1-0" ? { ...item, taskStatement: "1.2" } : item,
      ),
    };
    renderApp([catalog]);
    clickSectionLink("Stats");
    clickButton("Show reported questions");
    expect(screen.getByText(/^D1 · Task 1\.2 · /)).toBeInTheDocument();
    clickButton("Notes for task 1.2");
    expect(window.location.hash).toBe("#learn/1.2");
  });

  it("asks before it removes a report", async () => {
    saveFlag("test", "d1-0", "answer B also fits");
    openStats();
    clickButton("Show reported questions");
    clickButton("Remove report");
    await act(async () => {});
    await answerQuestion(false);
    expect(screen.getByText("answer B also fits")).toBeInTheDocument();
  });

  it("removes the report after the learner agrees, and the section goes with the last one", async () => {
    saveFlag("test", "d1-0", "answer B also fits");
    openStats();
    clickButton("Show reported questions");
    clickButton("Remove report");
    await answerQuestion(true);
    expect(screen.queryByText("answer B also fits")).not.toBeInTheDocument();
    expect(screen.queryByText(/Reported questions/)).not.toBeInTheDocument();
  });

  it("says when the reported question left the catalog", () => {
    saveFlag("test", "gone", "");
    openStats();
    clickButton("Show reported questions");
    expect(screen.getByText("This question is no longer in the catalog.")).toBeInTheDocument();
    expect(screen.getByText(/^gone · /)).toBeInTheDocument();
  });

  it("downloads the list as a file", async () => {
    saveFlag("test", "d1-0", "check this");
    let blob: Blob | null = null;
    URL.createObjectURL = vi.fn((value: Blob) => {
      blob = value;
      return "blob:test";
    });
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    openStats();
    clickButton("Show reported questions");
    fireEvent.click(screen.getByRole("button", { name: "Download list" }));
    expect(click).toHaveBeenCalledTimes(1);
    const text = await (blob as Blob | null)?.text();
    expect(JSON.parse(text ?? "[]")[0]).toMatchObject({
      catalogId: "test",
      questionId: "d1-0",
      note: "check this",
    });
  });
});

describe("weakest task statements", () => {
  // two task statements of D1 with three questions each; "1.1" is answered wrong, "1.2" right
  const catalog = makeCatalog(
    [
      ...["a", "b", "c"].map((id) => makeQuestion(`s1-${id}`, { taskStatement: "1.1" })),
      ...["a", "b", "c"].map((id) => makeQuestion(`s2-${id}`, { taskStatement: "1.2" })),
    ],
    { id: "tasks", title: "Tasks catalog" },
  );
  const entry = (box: number, right: number, wrong: number) => ({
    box,
    right,
    wrong,
    last: 1,
    byDevice: { legacy: { right, wrong } },
  });

  function seed(first: [number, number, number], second: [number, number, number]) {
    const progress: Record<string, ReturnType<typeof entry>> = {};
    for (const id of ["a", "b", "c"]) {
      progress[`tasks::s1-${id}`] = entry(...first);
      progress[`tasks::s2-${id}`] = entry(...second);
    }
    saveProgress(progress);
  }

  function open() {
    renderApp([catalog]);
    clickSectionLink("Stats");
  }

  it("says there are too few answers before any task statement has three", () => {
    open();
    expect(screen.getByText(/Too few answers to rank task statements/)).toBeInTheDocument();
  });

  it("lists the weak task statement with its rate and starts a round of it", () => {
    seed([1, 0, 2], [3, 2, 0]);
    open();
    const items = screen
      .getAllByRole("listitem")
      .filter((item) => item.matches(".stats-weakest-item"));
    expect(items).toHaveLength(1);
    expect(within(items[0]!).getByText(/Task 1.1/)).toBeInTheDocument();
    expect(within(items[0]!).getByText("0 %")).toBeInTheDocument();
    fireEvent.click(within(items[0]!).getByRole("button", { name: "Practise" }));
    expect(document.querySelectorAll(".option").length).toBeGreaterThan(0);
  });

  it("says no task statement is weak when every rated one is above the threshold", () => {
    seed([3, 2, 0], [3, 2, 0]);
    open();
    expect(screen.getByText(/No task statement is under 70 % right now/)).toBeInTheDocument();
  });
});

describe("glossary progress on the Stats page", () => {
  const termEntry = (box: number) => ({
    box,
    right: box,
    wrong: 0,
    last: 1,
    byDevice: { legacy: { right: box, wrong: 0 } },
  });

  it("says that no term was practised yet and offers the glossary", () => {
    openStats();
    expect(screen.getByText(/No term practised yet/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Practise terms" }));
    expect(window.location.hash).toBe("#glossary");
  });

  it("counts seen and safe terms in total and per domain", () => {
    saveProgress({
      "glossary::gl-d1-001": termEntry(2),
      "glossary::gl-d1-002": termEntry(4),
      "glossary::gl-d2-001": termEntry(5),
    });
    openStats();
    const total = document.querySelector(".stats-glossary-total");
    expect(total?.textContent).toMatch(/3 of \d+ terms seen · 2 safe/);
    const rows = document.querySelectorAll(".stats-glossary-rows li");
    expect(rows).toHaveLength(5);
    expect(rows[0]?.textContent).toMatch(/2 \/ \d+ seen · 1 safe/);
  });
});
