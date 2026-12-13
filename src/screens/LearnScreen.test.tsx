import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LEARN } from "../data/learn";
import { KEY_PRACTICE } from "../storage";
import { makeCatalog, makeQuestion } from "../test-helpers";
import { clickButton, renderApp } from "../test-render";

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
    clickButton("Catalogs");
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
