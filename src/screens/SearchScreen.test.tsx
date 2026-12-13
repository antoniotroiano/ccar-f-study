import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { SEARCH_MAX_QUESTIONS } from "../search";
import { makeCatalog, makeQuestion } from "../test-helpers";
import { renderApp } from "../test-render";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/#search");
});

const CATALOG = makeCatalog(
  [
    makeQuestion("s-1", {
      question: "How should the retry budget be set?",
      explanation: "Bound the retries by a quota.",
      taskStatement: "1.1",
    }),
    makeQuestion("s-2", { question: "Which tool wins?", explanation: "Choose the narrow tool." }),
  ],
  { id: "search", title: "Search catalog" },
);

function search(text: string) {
  fireEvent.change(screen.getByLabelText(/Search the study notes/), { target: { value: text } });
}

describe("search page", () => {
  it("asks for more characters while the text is short", () => {
    renderApp([CATALOG]);
    expect(screen.getByText(/Type at least 2 characters/)).toBeInTheDocument();
    search("r");
    expect(screen.getByText(/Type at least 2 characters/)).toBeInTheDocument();
  });

  it("puts the cursor in the search box", () => {
    renderApp([CATALOG]);
    expect(screen.getByLabelText(/Search the study notes/)).toHaveFocus();
  });

  it("says so when nothing matches", () => {
    renderApp([CATALOG]);
    search("zzzzqqq");
    expect(screen.getByText("No matches.")).toBeInTheDocument();
  });

  it("finds a question by its explanation and shows the answer on demand", () => {
    renderApp([CATALOG]);
    search("QUOTA retries");
    expect(screen.getByRole("heading", { name: "Questions (1)" })).toBeInTheDocument();
    expect(screen.getByText("How should the retry budget be set?")).toBeInTheDocument();
    expect(screen.queryByText("Which tool wins?")).not.toBeInTheDocument();
    expect(screen.getByText(/Nothing is recorded/)).toBeInTheDocument();
  });

  it("needs every word to match", () => {
    renderApp([CATALOG]);
    search("quota narrow");
    expect(screen.getByText("No matches.")).toBeInTheDocument();
  });

  it("finds a study note and opens it", () => {
    renderApp([CATALOG]);
    search("agentic loops");
    fireEvent.click(screen.getByRole("button", { name: /1\.1 .*Agentic loops/ }));
    expect(screen.getByRole("heading", { name: "Study notes" })).toBeInTheDocument();
    expect(document.getElementById("topic-1.1")).toHaveAttribute("open");
  });

  it("offers the study note of a found question", () => {
    renderApp([CATALOG]);
    search("quota");
    fireEvent.click(screen.getByRole("button", { name: "Read the note for 1.1" }));
    expect(window.location.hash).toBe("#learn/1.1");
  });

  it("shows at most the limit of questions and counts the rest", () => {
    const many = makeCatalog(
      Array.from({ length: SEARCH_MAX_QUESTIONS + 5 }, (_, index) =>
        makeQuestion(`m-${index}`, { question: `Common phrase ${index}?` }),
      ),
      { id: "many", title: "Many" },
    );
    renderApp([many]);
    search("common phrase");
    expect(
      screen.getByRole("heading", { name: `Questions (${SEARCH_MAX_QUESTIONS + 5})` }),
    ).toBeInTheDocument();
    expect(screen.getByText("5 more. Refine your search to see them.")).toBeInTheDocument();
  });

  it("does not record an answer", () => {
    renderApp([CATALOG]);
    search("quota");
    expect(localStorage.getItem("ccarf.progress.v1")).toBeNull();
    expect(localStorage.getItem("ccarf.history.v1")).toBeNull();
  });
});
