import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LEARN } from "../data/learn";
import { KEY_PRACTICE } from "../storage";
import { makeCatalog, makeQuestion } from "../test-helpers";
import { clickButton, renderApp, clickBackLink } from "../test-render";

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
  if (path === "/") clickButton("Study notes");
}

describe("study notes", () => {
  it("opens from the start page at the first domain and leads back", () => {
    openNotes();
    expect(screen.getByRole("heading", { name: "Study notes" })).toBeInTheDocument();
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

  it("enables Practice only for a task statement that has questions", () => {
    openNotes();
    const first = document.getElementById("topic-1.1")!;
    expect(
      within(first).getByRole("button", { name: /Practice 1\.1 \(2 questions\)/ }),
    ).toBeEnabled();
    const third = document.getElementById("topic-1.3")!;
    expect(within(third).getByRole("button", { name: "Practice 1.3" })).toBeDisabled();
  });

  it("starts a round for the task statement", () => {
    openNotes();
    const first = document.getElementById("topic-1.1")!;
    fireEvent.click(within(first).getByRole("button", { name: /Practice 1\.1/ }));
    expect(window.location.hash).toBe("#run");
    expect(screen.getByText(/Question n-/)).toBeInTheDocument();
  });

  it("saves a ticked exercise and counts it", () => {
    openNotes();
    const first = LEARN.D1.practice[0]!;
    fireEvent.click(screen.getByLabelText(first.text));
    expect(screen.getByLabelText(first.text)).toBeChecked();
    expect(Object.keys(JSON.parse(localStorage.getItem(KEY_PRACTICE)!))).toEqual([first.id]);
    expect(screen.getByText(`1 of ${LEARN.D1.practice.length} done`)).toBeInTheDocument();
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
    const alert = vi.spyOn(window, "alert").mockImplementation(() => undefined);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const first = LEARN.D1.practice[0]!;
    fireEvent.click(screen.getByLabelText(first.text));
    expect(alert).toHaveBeenCalledWith(expect.stringContaining("Could not save"));
    expect(screen.getByLabelText(first.text)).not.toBeChecked();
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
    expect(within(first).getByRole("heading", { name: "Build it" })).toBeInTheDocument();
    const second = document.getElementById("topic-1.2")!;
    expect(within(second).queryByText("Deep dive")).not.toBeInTheDocument();
    expect(within(second).queryByRole("heading", { name: "Build it" })).not.toBeInTheDocument();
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
