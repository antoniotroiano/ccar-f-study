/* The Browse page through the app: filter, search, open a question, star it. */
import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { KEY_PROGRESS, loadProgress, saveProgress, setBookmark } from "../storage";
import { TEST_CATALOG, clickButton, renderApp } from "../test-render";

// jsdom is 1024 px wide, so a test says which layout it wants
const realMatchMedia = window.matchMedia;
function setWide(isWide: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: isWide && query.includes("min-width: 1024px"),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  setWide(false);
});

afterEach(() => {
  window.matchMedia = realMatchMedia;
});

function openBrowse() {
  renderApp();
  clickButton("More");
  fireEvent.click(
    within(screen.getByRole("dialog", { name: "More" })).getByRole("link", { name: "Browse" }),
  );
}

const rowButtons = () => document.querySelectorAll<HTMLButtonElement>(".browse-row");

describe("Browse page", () => {
  it("lists every question of the catalog, grouped by domain", () => {
    openBrowse();
    expect(window.location.hash).toBe("#browse");
    expect(rowButtons()).toHaveLength(TEST_CATALOG.questions.length);
    expect(document.querySelectorAll(".browse-domain")).toHaveLength(5);
    expect(screen.getByRole("heading", { name: "Browse" })).toBeTruthy();
  });

  it("filters by domain and by search text, and says when nothing matches", () => {
    openBrowse();
    fireEvent.click(screen.getByRole("button", { name: /^D2/ }));
    expect(rowButtons()).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: /^All/ }));
    fireEvent.change(screen.getByPlaceholderText("Search questions"), {
      target: { value: "d3-1?" },
    });
    expect(rowButtons()).toHaveLength(1);
    fireEvent.change(screen.getByPlaceholderText("Search questions"), {
      target: { value: "quantum" },
    });
    expect(screen.getByText("No questions match")).toBeTruthy();
    clickButton("Clear search and filters");
    expect(rowButtons()).toHaveLength(TEST_CATALOG.questions.length);
  });

  it("opens a question with its right answer marked, and closes it again", () => {
    openBrowse();
    fireEvent.click(rowButtons()[0]!);
    const first = rowButtons()[0]!;
    expect(first.getAttribute("aria-expanded")).toBe("true");
    expect(document.querySelectorAll(".browse-options li.correct")).toHaveLength(1);
    expect(screen.getByText(/Correct answer/)).toBeTruthy();
    fireEvent.click(first);
    expect(first.getAttribute("aria-expanded")).toBe("false");
    expect(document.querySelector(".browse-options")).toBeNull();
  });

  it("stars a question and lists it under Bookmarked", () => {
    openBrowse();
    fireEvent.click(rowButtons()[0]!);
    fireEvent.click(screen.getByRole("button", { name: "Star this question" }));
    expect(Object.values(loadProgress()).filter((entry) => entry.bookmark?.on)).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: /^Bookmarked/ }));
    expect(rowButtons()).toHaveLength(1);
    expect(within(rowButtons()[0]!).getByText(/Starred/)).toBeTruthy();
  });

  it("shows mistakes only under the Mistakes filter", () => {
    const question = TEST_CATALOG.questions[0]!;
    saveProgress({
      [`${TEST_CATALOG.id}::${question.id}`]: {
        box: 1,
        right: 0,
        wrong: 1,
        last: 1,
        byDevice: { legacy: { right: 0, wrong: 1 } },
      },
    });
    openBrowse();
    fireEvent.click(screen.getByRole("button", { name: /^Mistakes/ }));
    expect(rowButtons()).toHaveLength(1);
    expect(within(rowButtons()[0]!).getByText(/In box 1/)).toBeTruthy();
  });

  it("answers nothing and writes nothing but the star", () => {
    const progress = {};
    setBookmark(progress, TEST_CATALOG.id, TEST_CATALOG.questions[0]!.id, true, 5);
    saveProgress(progress);
    const before = localStorage.getItem(KEY_PROGRESS);
    openBrowse();
    fireEvent.click(rowButtons()[1]!);
    fireEvent.click(screen.getByRole("button", { name: /^D1/ }));
    expect(localStorage.getItem(KEY_PROGRESS)).toBe(before);
  });

  it("on a wide screen shows the chosen question in a pane and marks its row", () => {
    setWide(true);
    openBrowse();
    const pane = screen.getByRole("complementary", { name: "Question" });
    expect(within(pane).getByRole("heading", { level: 2 }).textContent).toBe("Question d1-0?");
    fireEvent.click(rowButtons()[2]!);
    expect(within(pane).getByRole("heading", { level: 2 }).textContent).toBe("Question d1-2?");
    expect(rowButtons()[2]!.getAttribute("aria-current")).toBe("true");
    expect(rowButtons()[0]!.getAttribute("aria-current")).toBeNull();
    // the row opens nothing in the list, the pane holds the one copy of the question
    expect(document.querySelectorAll(".browse-options")).toHaveLength(1);
  });

  it("on a phone has no pane", () => {
    openBrowse();
    expect(screen.queryByRole("complementary", { name: "Question" })).toBeNull();
  });
});
