/* The Practice menu of the top bar and the overview page: opening, keys, focus, closing, and where the entries lead. */
import { act, fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { saveDiagnostics, saveProgress } from "../storage";
import { clickSectionLink, renderApp } from "../test-render";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const toggle = () => screen.getByRole("button", { name: "Practice menu" });
const menu = () => screen.getByRole("navigation", { name: "Practice" });
const entry = (name: RegExp | string) => within(menu()).getByRole("link", { name });
const entryNames = () =>
  within(menu())
    .getAllByRole("link")
    .map((link) => link.querySelector("b")?.textContent);

function openWithClick() {
  renderApp();
  fireEvent.click(toggle());
}

function openWithKey(key: string) {
  renderApp();
  toggle().focus();
  fireEvent.keyDown(toggle(), { key });
}

describe("Practice menu: opening", () => {
  it("is closed at first and keeps its entries out of reach", () => {
    renderApp();
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("navigation", { name: "Practice" })).not.toBeInTheDocument();
  });

  it("opens with a click on the arrow and lists the six ways in two groups", () => {
    openWithClick();
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    expect(entryNames()).toEqual([
      "Diagnostic",
      "Questions",
      "Mock exam",
      "Browse",
      "Cards",
      "Glossary",
    ]);
    expect(within(menu()).getByRole("heading", { name: "Test yourself" })).toBeInTheDocument();
    expect(within(menu()).getByRole("heading", { name: "Learn" })).toBeInTheDocument();
  });

  it("leaves the focus on the arrow after a click", () => {
    openWithClick();
    toggle().focus();
    expect(entry(/^Diagnostic/)).not.toHaveFocus();
  });

  it.each(["Enter", " ", "ArrowDown"])("opens with %j and focuses the first entry", (key) => {
    openWithKey(key);
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    expect(entry(/^Diagnostic/)).toHaveFocus();
  });

  it("controls the panel it opens", () => {
    openWithClick();
    const id = toggle().getAttribute("aria-controls");
    expect(id).toBeTruthy();
    expect(document.getElementById(id as string)).toContainElement(menu());
  });

  it("repeats a line of text only for Diagnostic and Questions", () => {
    openWithClick();
    expect(entry(/^Diagnostic/).querySelector("small")).not.toBeNull();
    expect(entry(/^Questions/).querySelector("small")).not.toBeNull();
    for (const name of [/^Mock exam/, /^Browse/, /^Cards/, /^Glossary/]) {
      expect(entry(name).querySelector("small")).toBeNull();
    }
  });
});

describe("Practice menu: keys inside it", () => {
  it("moves with the arrows and stops at the ends", () => {
    openWithKey("ArrowDown");
    fireEvent.keyDown(entry(/^Diagnostic/), { key: "ArrowUp" });
    expect(entry(/^Diagnostic/)).toHaveFocus();
    fireEvent.keyDown(entry(/^Diagnostic/), { key: "ArrowDown" });
    expect(entry(/^Questions/)).toHaveFocus();
    fireEvent.keyDown(entry(/^Questions/), { key: "ArrowDown" });
    expect(entry(/^Mock exam/)).toHaveFocus();
    fireEvent.keyDown(entry(/^Mock exam/), { key: "ArrowUp" });
    expect(entry(/^Questions/)).toHaveFocus();
  });

  it("jumps to the first and the last entry with Home and End", () => {
    openWithKey("Enter");
    fireEvent.keyDown(entry(/^Diagnostic/), { key: "End" });
    expect(entry(/^Glossary/)).toHaveFocus();
    fireEvent.keyDown(entry(/^Glossary/), { key: "ArrowDown" });
    expect(entry(/^Glossary/)).toHaveFocus();
    fireEvent.keyDown(entry(/^Glossary/), { key: "Home" });
    expect(entry(/^Diagnostic/)).toHaveFocus();
  });

  it("closes on Escape and gives the focus back to the arrow", () => {
    openWithKey("Enter");
    fireEvent.keyDown(entry(/^Diagnostic/), { key: "Escape" });
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(toggle()).toHaveFocus();
  });

  it("closes on Escape pressed on the arrow without moving the focus", () => {
    openWithClick();
    toggle().focus();
    fireEvent.keyDown(toggle(), { key: "Escape" });
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
  });

  it("moves into the entries with the down arrow when it is already open", () => {
    openWithClick();
    toggle().focus();
    fireEvent.keyDown(toggle(), { key: "ArrowDown" });
    expect(entry(/^Diagnostic/)).toHaveFocus();
  });
});

describe("Practice menu: closing", () => {
  it("closes on a click on the arrow", () => {
    openWithClick();
    fireEvent.click(toggle());
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
  });

  it("closes on a press outside it but not on one inside", () => {
    openWithClick();
    fireEvent.pointerDown(menu());
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    fireEvent.pointerDown(document.body);
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
  });

  it("closes when the focus leaves it with Tab", () => {
    openWithKey("Enter");
    const outside = within(screen.getByRole("navigation", { name: "Sections" })).getByRole("link", {
      name: "Stats",
    });
    fireEvent.blur(entry(/^Diagnostic/), { relatedTarget: outside });
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
  });

  it("stays open while the focus moves between its own entries", () => {
    openWithKey("Enter");
    fireEvent.blur(entry(/^Diagnostic/), { relatedTarget: entry(/^Questions/) });
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
  });

  it("closes after an entry is chosen, even the one that is already open", () => {
    openWithClick();
    fireEvent.click(entry(/^Browse/));
    expect(window.location.hash).toBe("#browse");
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle());
    fireEvent.click(entry(/^Browse/));
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
  });
});

describe("Practice menu: where the entries lead", () => {
  it.each([
    [/^Diagnostic/, "#diagnostic"],
    [/^Questions/, "#catalog/test"],
    [/^Mock exam/, "#catalog/test/exam"],
    [/^Browse/, "#browse"],
    [/^Cards/, "#cards"],
    [/^Glossary/, "#glossary"],
  ])("%s opens %s", (name, hash) => {
    openWithClick();
    fireEvent.click(entry(name));
    expect(window.location.hash).toBe(hash);
  });

  it("opens the Questions page on the mock exam view from the mock exam entry", () => {
    openWithClick();
    fireEvent.click(entry(/^Mock exam/));
    expect(screen.getByRole("heading", { level: 1, name: "Mock exam" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Questions per round" })).not.toBeInTheDocument();
  });

  it("opens the round view from the Questions entry", () => {
    openWithClick();
    fireEvent.click(entry(/^Questions/));
    expect(screen.getByRole("heading", { level: 2, name: "Round" })).toBeInTheDocument();
  });

  it("opens the Practice overview from the word Practice", () => {
    renderApp();
    clickSectionLink("Practice");
    expect(window.location.hash).toBe("#practice");
  });

  it("marks the entry of the page you are on and keeps Practice current", () => {
    window.location.hash = "#cards";
    renderApp();
    fireEvent.click(toggle());
    expect(entry(/^Cards/)).toHaveAttribute("aria-current", "page");
    expect(entry(/^Browse/)).not.toHaveAttribute("aria-current");
    const bar = screen.getByRole("navigation", { name: "Sections" });
    expect(within(bar).getByRole("link", { name: "Practice" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("marks the mock exam, not Questions, on its view", () => {
    window.location.hash = "#catalog/test/exam";
    renderApp();
    fireEvent.click(toggle());
    expect(entry(/^Mock exam/)).toHaveAttribute("aria-current", "page");
    expect(entry(/^Questions/)).not.toHaveAttribute("aria-current");
  });
});

describe("Practice menu: small marks", () => {
  it("says where to start until a diagnostic is saved", () => {
    openWithClick();
    expect(entry(/^Diagnostic/)).toHaveTextContent("Start here");
  });

  it("drops the mark once the diagnostic was done", () => {
    saveDiagnostics({ test: { t: 1, perDomain: { D1: { correct: 1, wrong: 0 } } } });
    openWithClick();
    expect(entry(/^Diagnostic/)).not.toHaveTextContent("Start here");
  });

  it("shows how many terms were seen next to the glossary, and nothing before the first", () => {
    openWithClick();
    expect(entry(/^Glossary/)).not.toHaveTextContent(/\d+ of \d+/);
    fireEvent.click(toggle());
    act(() => {
      saveProgress({
        "glossary::gl-d1-001": {
          box: 2,
          right: 1,
          wrong: 0,
          last: 1,
          byDevice: { legacy: { right: 1, wrong: 0 } },
        },
      });
    });
    fireEvent.click(toggle());
    expect(entry(/^Glossary/)).toHaveTextContent(/1 of \d+/);
  });
});

describe("Practice overview", () => {
  it("shows a tile for each way with a line of text, in two groups", () => {
    window.location.hash = "#practice";
    renderApp();
    const main = within(screen.getByRole("main"));
    expect(main.getByRole("heading", { level: 1, name: "Practice" })).toBeInTheDocument();
    expect(main.getByRole("heading", { level: 2, name: "Test yourself" })).toBeInTheDocument();
    expect(main.getByRole("heading", { level: 2, name: "Learn" })).toBeInTheDocument();
    const tiles = main.getAllByRole("link");
    expect(tiles.map((tile) => tile.querySelector("b")?.textContent)).toEqual([
      "Diagnostic" + "Start here",
      "Questions",
      "Mock exam",
      "Browse",
      "Cards",
      "Glossary",
    ]);
    for (const tile of tiles) expect(tile.querySelector("small")?.textContent).toBeTruthy();
  });

  it("leads each tile to its page", () => {
    window.location.hash = "#practice";
    renderApp();
    fireEvent.click(within(screen.getByRole("main")).getByRole("link", { name: /^Glossary/ }));
    expect(window.location.hash).toBe("#glossary");
  });

  it("marks Practice as the current tab on a phone", () => {
    window.location.hash = "#practice";
    renderApp();
    const tabs = screen.getByRole("navigation", { name: "Main" });
    expect(within(tabs).getByRole("link", { name: "Practice" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
