/* The glossary through the app: look terms up, practise a round, and keep the box of each term. */
import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GLOSSARY } from "../data/glossary";
import { loadHistory, loadProgress, progressEntry } from "../storage";
import { clickButton, openPracticeTile, renderApp } from "../test-render";

// jsdom is 1024 px wide, so a test says which layout it wants (narrow unless it calls setWide)
const realMatchMedia = window.matchMedia;
function setLayout(isWide: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: isWide && query.includes("min-width: 1024px"),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
}
const setWide = () => setLayout(true);

afterEach(() => {
  window.matchMedia = realMatchMedia;
});

beforeEach(() => {
  setLayout(false);
  Element.prototype.scrollIntoView = () => undefined;
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

function openGlossary() {
  renderApp();
  openPracticeTile(/^Glossary/);
}

function startRound(options: { size?: number; direction?: RegExp } = {}) {
  clickButton("Practise terms");
  if (options.direction) fireEvent.click(screen.getByRole("button", { name: options.direction }));
  fireEvent.click(screen.getByRole("button", { name: String(options.size ?? 5) }));
  fireEvent.click(screen.getByRole("button", { name: /^Start \d+ cards?$/ }));
}

const rows = () => document.querySelectorAll<HTMLButtonElement>(".glossary-row");
const termProgress = (id: string) => progressEntry(loadProgress(), "glossary", id);

describe("Glossary page", () => {
  it("lists every term, grouped by domain", () => {
    openGlossary();
    expect(window.location.hash).toBe("#glossary");
    expect(rows()).toHaveLength(GLOSSARY.length);
    expect(document.querySelectorAll(".browse-domain")).toHaveLength(5);
  });

  it("filters by domain, searches, and says when nothing matches", () => {
    openGlossary();
    fireEvent.click(screen.getByRole("button", { name: /^D3/ }));
    expect(rows()).toHaveLength(GLOSSARY.filter((term) => term.domain === "D3").length);
    fireEvent.click(screen.getByRole("button", { name: /^All/ }));
    fireEvent.change(screen.getByPlaceholderText("Search terms"), {
      target: { value: "stop_reason" },
    });
    expect(rows().length).toBeGreaterThan(0);
    fireEvent.change(screen.getByPlaceholderText("Search terms"), {
      target: { value: "quantum zebra" },
    });
    expect(screen.getByText("No terms match")).toBeTruthy();
    clickButton("Clear search and filter");
    expect(rows()).toHaveLength(GLOSSARY.length);
  });

  it("opens a term in place and closes it again", () => {
    openGlossary();
    const first = rows()[0] as HTMLButtonElement;
    fireEvent.click(first);
    expect(first.getAttribute("aria-expanded")).toBe("true");
    expect(document.querySelector(".glossary-remember")).toBeTruthy();
    fireEvent.click(first);
    expect(document.querySelector(".glossary-remember")).toBeNull();
  });
});

describe("Glossary page on a wide screen", () => {
  it("shows every term as a full card with a list of domains on the side", () => {
    setWide();
    openGlossary();
    expect(document.querySelectorAll(".glossary-card")).toHaveLength(GLOSSARY.length);
    expect(rows()).toHaveLength(0);
    expect(document.querySelectorAll(".glossary-remember")).toHaveLength(GLOSSARY.length);
    const nav = screen.getByRole("navigation", { name: "Domains" });
    expect(within(nav).getAllByRole("button")).toHaveLength(5);
    expect(screen.queryByRole("group", { name: "Filter terms" })).toBeNull();
  });

  it("still searches and starts a round", () => {
    setWide();
    openGlossary();
    fireEvent.change(screen.getByPlaceholderText("Search terms"), {
      target: { value: "quantum zebra" },
    });
    expect(screen.getByText("No terms match")).toBeTruthy();
    clickButton("Clear search and filter");
    clickButton("Practise terms");
    expect(screen.getByRole("button", { name: /^Start \d+ cards?$/ })).toBeTruthy();
  });
});

describe("a glossary round", () => {
  it("saves the first answer of each term as a box and leaves the statistics alone", () => {
    openGlossary();
    startRound({ size: 5 });
    expect(screen.getByText(/Card 1/)).toBeTruthy();
    clickButton(/Show definition/);
    clickButton(/Knew it/);
    const stored = Object.keys(loadProgress()).filter((key) => key.startsWith("glossary::"));
    expect(stored).toHaveLength(1);
    const id = (stored[0] as string).replace("glossary::", "");
    expect(termProgress(id)).toMatchObject({ box: 2, right: 1, wrong: 0 });
    expect(loadHistory()).toEqual([]);
  });

  it("brings a term back after a miss and counts only the first answer", () => {
    openGlossary();
    startRound({ size: 5 });
    clickButton(/Show definition/);
    clickButton(/Didn.t know/);
    const id = Object.keys(loadProgress())[0]!.replace("glossary::", "");
    expect(termProgress(id)).toMatchObject({ box: 1, wrong: 1 });
    // answer the other four, then the repeat
    for (let index = 0; index < 4; index += 1) {
      clickButton(/Show definition/);
      clickButton(/Knew it/);
    }
    expect(screen.getByText("Another look")).toBeTruthy();
    clickButton(/Show definition/);
    clickButton(/Knew it/);
    expect(termProgress(id)).toMatchObject({ box: 1, right: 0, wrong: 1 });
    expect(screen.getByText("Known the first time")).toBeTruthy();
    expect(screen.getByText("To look at again")).toBeTruthy();
  });

  it("hides the term in the direction definition to term", () => {
    openGlossary();
    startRound({ direction: /^Definition → term/ });
    expect(screen.getByText("Which term is this?")).toBeTruthy();
    clickButton(/Show term/);
    expect(screen.getByText("Remember")).toBeTruthy();
  });

  it("works with the keyboard: Space turns the card and 2 means knew it", () => {
    openGlossary();
    startRound({ size: 5 });
    fireEvent.keyDown(document, { key: " " });
    expect(screen.getByText("Remember")).toBeTruthy();
    fireEvent.keyDown(document, { key: "2" });
    expect(screen.getByText(/Card 2/)).toBeTruthy();
    expect(Object.keys(loadProgress())).toHaveLength(1);
  });

  it("shows the box of a learned term in the list afterwards", () => {
    openGlossary();
    startRound({ size: 5 });
    for (let index = 0; index < 5; index += 1) {
      clickButton(/Show definition/);
      clickButton(/Knew it/);
    }
    clickButton("Back to the glossary");
    expect(screen.getAllByRole("img", { name: "Box 2 of 5" })).toHaveLength(5);
    expect(document.querySelector(".glossary-summary")?.textContent).toMatch(/5\s*seen/);
  });
});
