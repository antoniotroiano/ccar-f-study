import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LEARN } from "../data/learn";
import { KEY_PRACTICE, saveProgress } from "../storage";
import { makeCatalog, makeQuestion } from "../test-helpers";
import { renderApp, clickBackLink, clickSectionLink } from "../test-render";

// Topic 1.2 stands for "a topic without extras". The real data fills every topic over time,
// so the lookup is narrowed here to keep this test independent of the content.
const TOPIC_WITHOUT_EXTRAS = "1.2";
vi.mock("../data/learn-extra", async (importOriginal) => {
  const original = await importOriginal<typeof import("../data/learn-extra")>();
  return {
    ...original,
    extrasOf: (taskId: string) =>
      taskId === TOPIC_WITHOUT_EXTRAS ? undefined : original.extrasOf(taskId),
  };
});

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
});

// two questions of task statement 1.1, so its Practice button is available
const NOTE_CATALOG = makeCatalog(
  [
    makeQuestion("n-1", { taskStatement: "1.1" }),
    makeQuestion("n-2", { taskStatement: "1.1" }),
    makeQuestion("n-3", { taskStatement: "1.2" }),
  ],
  { id: "notes", title: "Note catalog" },
);

function openNotes(path = "/") {
  window.history.replaceState(null, "", path);
  renderApp([NOTE_CATALOG]);
  if (path === "/") clickSectionLink("Notes");
}

describe("study notes", () => {
  it("opens from the start page at the first domain and leads back", () => {
    openNotes();
    expect(screen.getByRole("heading", { name: "Notes" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /^D1 · / })).toBeInTheDocument();
    expect(window.location.hash).toBe("#learn");
    clickBackLink("Home");
    expect(screen.getByRole("button", { name: "Practice" })).toBeInTheDocument();
  });

  it("lists the topics of the chosen domain", () => {
    openNotes();
    expect(screen.getByText(LEARN.D1.topics[0]!.title)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "D2" }));
    expect(screen.getByRole("heading", { name: /^D2 · / })).toBeInTheDocument();
    expect(screen.getByText(LEARN.D2.topics[0]!.title)).toBeInTheDocument();
    expect(screen.queryByText(LEARN.D1.topics[0]!.title)).not.toBeInTheDocument();
  });

  it("opens the topic of the address and its domain", () => {
    const topic = LEARN.D3.topics[0]!;
    openNotes(`/#learn/${topic.id}`);
    expect(screen.getByRole("heading", { name: /^D3 · / })).toBeInTheDocument();
    expect(document.getElementById(`topic-${topic.id}`)).toHaveAttribute("open");
    const other = LEARN.D3.topics[1]!;
    expect(document.getElementById(`topic-${other.id}`)).not.toHaveAttribute("open");
  });

  it("marks the chosen domain tab and switches it", () => {
    openNotes();
    expect(screen.getByRole("button", { name: "D1" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "D4" }));
    expect(screen.getByRole("button", { name: "D4" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "D1" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("heading", { name: /^D4 · / })).toBeInTheDocument();
  });

  it("says that nothing is complete yet and how many questions wait", () => {
    openNotes();
    expect(screen.getByText(`/ ${LEARN.D1.topics.length} complete`)).toBeInTheDocument();
    expect(screen.getByText("3 questions to practise")).toBeInTheDocument();
  });

  it("counts a task statement as covered when all its questions were answered", () => {
    saveProgress({
      "notes::n-1": {
        box: 2,
        right: 1,
        wrong: 0,
        last: 1,
        byDevice: { legacy: { right: 1, wrong: 0 } },
      },
      "notes::n-2": {
        box: 1,
        right: 0,
        wrong: 1,
        last: 1,
        byDevice: { legacy: { right: 0, wrong: 1 } },
      },
      "notes::n-3": {
        box: 1,
        right: 0,
        wrong: 1,
        last: 1,
        byDevice: { legacy: { right: 0, wrong: 1 } },
      },
    });
    openNotes();
    expect(screen.getByText("3 of 3 questions seen")).toBeInTheDocument();
    expect(document.querySelector(".notes-count")).toHaveTextContent("2");
  });

  it("shows no question figure for a domain without questions", () => {
    openNotes();
    fireEvent.click(screen.getByRole("button", { name: "D2" }));
    expect(screen.getByText("No questions yet")).toBeInTheDocument();
    expect(document.querySelector(".notes-count")).toHaveTextContent("0");
  });

  it("shows the state of each task statement in its row", () => {
    saveProgress({
      "notes::n-1": {
        box: 1,
        right: 1,
        wrong: 0,
        last: 1,
        byDevice: { legacy: { right: 1, wrong: 0 } },
      },
      "notes::n-3": {
        box: 1,
        right: 0,
        wrong: 1,
        last: 1,
        byDevice: { legacy: { right: 0, wrong: 1 } },
      },
    });
    openNotes();
    const row = (id: string) => document.getElementById(`topic-${id}`)!.querySelector("summary")!;
    expect(row("1.1")).toHaveTextContent("1 of 2 seen");
    expect(row("1.1")).toHaveTextContent("· 2 questions");
    expect(row("1.2")).toHaveTextContent("All seen");
    expect(row("1.3")).toHaveTextContent("New");
    expect(row("1.3")).not.toHaveTextContent("questions");
  });

  it("opens at the domain chosen last time", () => {
    openNotes();
    fireEvent.click(screen.getByRole("button", { name: "D4" }));
    expect(JSON.parse(localStorage.getItem("ccarf.settings.v1")!).notesDomain).toBe("D4");
    clickBackLink("Home");
    clickSectionLink("Notes");
    expect(screen.getAllByRole("heading", { name: /^D4 · / }).length).toBeGreaterThan(0);
  });

  it("lets a topic link decide which domain opens before the remembered one", () => {
    localStorage.setItem("ccarf.settings.v1", JSON.stringify({ notesDomain: "D4" }));
    openNotes("/#learn/1.1");
    expect(screen.getByRole("heading", { name: /^D1 · / })).toBeInTheDocument();
  });

  it("shows the exam weight of the chosen domain as its share of the exam", () => {
    openNotes();
    expect(document.querySelector(".notes-meta")).toHaveTextContent("27 % of the exam");
    expect(screen.getByRole("button", { name: "D1" })).toBeInTheDocument();
  });

  it("keeps the footnote closed behind one line", () => {
    openNotes();
    const note = screen.getByText("About these notes").closest("details")!;
    expect(note).not.toHaveAttribute("open");
    expect(within(note).getByText(/written by AI/)).toBeInTheDocument();
  });

  it("has no jump link to the list that follows right below", () => {
    openNotes();
    const jump = screen.getByRole("navigation", { name: "On this page" });
    expect(within(jump).queryByRole("button", { name: "Task statements" })).not.toBeInTheDocument();
    expect(within(jump).getAllByRole("button")).toHaveLength(2);
  });

  it("jumps to a section of the page without leaving the notes", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    openNotes();
    fireEvent.click(screen.getByRole("button", { name: "Which one when?" }));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(window.location.hash).toBe("#learn");
  });

  it("enables Practice only for a task statement that has questions", () => {
    openNotes();
    const first = document.getElementById("topic-1.1")!;
    expect(
      within(first).getByRole("button", { name: /Practice task 1\.1 \(2 questions\)/ }),
    ).toBeEnabled();
    const third = document.getElementById("topic-1.3")!;
    expect(within(third).getByRole("button", { name: "Practice task 1.3" })).toBeDisabled();
  });

  it("starts a round for the task statement", () => {
    openNotes();
    const first = document.getElementById("topic-1.1")!;
    fireEvent.click(within(first).getByRole("button", { name: /Practice task 1\.1/ }));
    expect(window.location.hash).toBe("#run");
    expect(screen.getByText(/Question n-/)).toBeInTheDocument();
  });

  it("saves a ticked exercise and counts it", () => {
    openNotes();
    const first = LEARN.D1.practice[0]!;
    fireEvent.click(screen.getByLabelText(first.text));
    expect(screen.getByLabelText(first.text)).toBeChecked();
    expect(Object.keys(JSON.parse(localStorage.getItem(KEY_PRACTICE)!))).toEqual([first.id]);
    expect(screen.getByText(`1 / ${LEARN.D1.practice.length} done`)).toBeInTheDocument();
  });

  it("removes the tick again", () => {
    openNotes();
    const first = LEARN.D1.practice[0]!;
    fireEvent.click(screen.getByLabelText(first.text));
    fireEvent.click(screen.getByLabelText(first.text));
    expect(screen.getByLabelText(first.text)).not.toBeChecked();
    expect(JSON.parse(localStorage.getItem(KEY_PRACTICE)!)).toEqual({});
  });

  it("keeps the box unticked and says so when the browser cannot save", () => {
    openNotes();
    const alert = vi.spyOn(window, "alert");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const first = LEARN.D1.practice[0]!;
    fireEvent.click(screen.getByLabelText(first.text));
    expect(screen.getByRole("alert")).toHaveTextContent("Could not save");
    expect(alert).not.toHaveBeenCalled();
    expect(screen.getByLabelText(first.text)).not.toBeChecked();
  });

  it("removes the message again after a save works", () => {
    openNotes();
    const first = LEARN.D1.practice[0]!;
    const failing = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    fireEvent.click(screen.getByLabelText(first.text));
    expect(screen.getByRole("alert")).toBeInTheDocument();
    failing.mockRestore();
    fireEvent.click(screen.getByLabelText(first.text));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByLabelText(first.text)).toBeChecked();
  });

  it("names the checklist and counts the ticks", () => {
    openNotes();
    expect(screen.getByRole("heading", { name: "Hands-on checklist" })).toBeInTheDocument();
    expect(screen.getByText(`0 / ${LEARN.D1.practice.length} done`)).toBeInTheDocument();
  });

  it("shows the ticks that were saved before", () => {
    const first = LEARN.D1.practice[0]!;
    localStorage.setItem(KEY_PRACTICE, JSON.stringify({ [first.id]: 1 }));
    openNotes();
    expect(screen.getByLabelText(first.text)).toBeChecked();
  });

  it("links the docs of a topic to their web page, not the markdown file", () => {
    openNotes();
    const first = LEARN.D1.topics[0]!;
    const link = within(document.getElementById(`topic-${first.id}`)!).getByRole("link", {
      name: first.docs[0]!.label,
    });
    expect(link.getAttribute("href")).not.toMatch(/\.md$/);
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});

describe("study notes: extras and practice question", () => {
  const TOPIC_CATALOG = makeCatalog(
    [
      makeQuestion("t-1", { taskStatement: "1.1" }),
      makeQuestion("t-2", { taskStatement: "1.1", correct: [0, 1] }),
    ],
    { id: "topic", title: "Topic catalog" },
  );

  function openTopics() {
    window.history.replaceState(null, "", "/#learn/1.1");
    renderApp([TOPIC_CATALOG]);
  }

  it("shows deep dive and build exercise only for a topic that has them", () => {
    openTopics();
    const first = document.getElementById("topic-1.1")!;
    expect(within(first).getByText("Deep dive")).toBeInTheDocument();
    expect(within(first).getByText("Build it")).toBeInTheDocument();
    const second = document.getElementById("topic-1.2")!;
    expect(within(second).queryByText("Deep dive")).not.toBeInTheDocument();
    expect(within(second).queryByText("Build it")).not.toBeInTheDocument();
  });

  it("puts deep dive, build it and the question in three separate closed folds", () => {
    openTopics();
    const folds = document.getElementById("topic-1.1")!.querySelectorAll("details.fold");
    expect([...folds].map((fold) => fold.querySelector("summary > span")?.textContent)).toEqual([
      "Deep dive",
      "Build it",
      "Try a question",
    ]);
    for (const fold of folds) expect(fold).not.toHaveAttribute("open");
    expect(within(folds[2] as HTMLElement).getByText("2 available")).toBeInTheDocument();
  });

  it("marks every exam trap with a tag", () => {
    openTopics();
    const topic = document.getElementById("topic-1.1")!;
    expect(within(topic).getAllByText("Trap")).toHaveLength(LEARN.D1.topics[0]!.traps.length);
  });

  it("keeps the deep dive and the hints closed at first", () => {
    openTopics();
    const first = document.getElementById("topic-1.1")!;
    expect(within(first).getByText("Deep dive").closest("details")).not.toHaveAttribute("open");
    for (const hint of within(first).getAllByText("Show hint")) {
      expect(hint.closest("details")).not.toHaveAttribute("open");
    }
  });

  it("shows the question block only for a topic with questions", () => {
    openTopics();
    expect(
      within(document.getElementById("topic-1.1")!).getByRole("button", {
        name: "Show a question",
      }),
    ).toBeInTheDocument();
    expect(
      within(document.getElementById("topic-1.3")!).queryByRole("button", {
        name: "Show a question",
      }),
    ).not.toBeInTheDocument();
  });

  it("answers a question, explains it and saves nothing", () => {
    openTopics();
    const before = JSON.stringify({ ...localStorage });
    const first = document.getElementById("topic-1.1")!;
    fireEvent.click(within(first).getByRole("button", { name: "Show a question" }));
    const options = first.querySelectorAll<HTMLButtonElement>("button.option");
    expect(options).toHaveLength(4);
    // either question is shown: pick options until it is answered
    const isSelectTwo = first.querySelector(".select-hint") !== null;
    fireEvent.click(options[0]!);
    if (isSelectTwo) {
      fireEvent.click(options[1]!);
      fireEvent.click(within(first).getByRole("button", { name: "Check answer" }));
    }
    expect(first.querySelector(".verdict")).toBeInTheDocument();
    expect(within(first).getByText(/Why .* correct/)).toBeInTheDocument();
    expect(JSON.stringify({ ...localStorage })).toBe(before);
  });

  it("starts a counted round from the hint under a question", () => {
    openTopics();
    const first = document.getElementById("topic-1.1")!;
    fireEvent.click(within(first).getByRole("button", { name: "Show a question" }));
    expect(within(first).getByText(/Nothing is recorded here/)).toBeInTheDocument();
    fireEvent.click(
      within(first).getByRole("button", { name: "Practice task 1.1 to count your answers" }),
    );
    expect(window.location.hash).toBe("#run");
  });

  it("links a topic to the decision tables of its domain", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    openTopics();
    const first = document.getElementById("topic-1.1")!;
    const callsBefore = scrollIntoView.mock.calls.length; // opening the topic scrolls as well
    fireEvent.click(
      within(first).getByRole("button", { name: /See .Which one when\?. for this domain/ }),
    );
    expect(scrollIntoView.mock.calls.length).toBe(callsBefore + 1);
    expect(window.location.hash).toBe("#learn/1.1");
  });

  it("puts the current-state hint after the exam traps", () => {
    const withCurrent = LEARN.D1.topics.find((topic) => topic.current)!;
    openNotes();
    const body = document.getElementById(`topic-${withCurrent.id}`)!;
    const traps = body.querySelector(".topic-traps")!;
    expect(traps.querySelector(".learn-current")).toHaveTextContent(withCurrent.current!);
    expect(body.querySelector(".topic-points .learn-current")).not.toBeInTheDocument();
  });

  it("offers another question and keeps the first one answered until then", () => {
    openTopics();
    const first = document.getElementById("topic-1.1")!;
    fireEvent.click(within(first).getByRole("button", { name: "Show a question" }));
    const firstText = first.querySelector(".topic-question-text")!.textContent;
    fireEvent.click(within(first).getByRole("button", { name: "Next question" }));
    expect(first.querySelector(".topic-question-text")!.textContent).not.toBe(firstText);
    expect(first.querySelector(".verdict")).not.toBeInTheDocument();
  });
});
