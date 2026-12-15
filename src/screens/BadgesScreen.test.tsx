/* Badges through the app: from the Stats page, filters, and a badge that follows the stored progress. */
import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { dataId, progressKey, saveDiagnostics, saveProgress } from "../storage";
import {
  clickBackLink,
  clickButton,
  clickSectionLink,
  renderApp,
  TEST_CATALOG,
} from "../test-render";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

function openBadges() {
  renderApp();
  clickSectionLink("Stats");
  clickButton("See badges");
}

const cards = () => document.querySelectorAll<HTMLElement>(".badge-card");
const cardOf = (title: RegExp | string) =>
  screen.getByRole("heading", { level: 3, name: title }).closest<HTMLElement>(".badge-card")!;

function answerDomain(domain: string, box: number) {
  const key = dataId(TEST_CATALOG);
  const progress: Record<string, unknown> = {};
  for (let i = 0; i < 4; i++) {
    progress[progressKey(key, `${domain.toLowerCase()}-${i}`)] = {
      box,
      right: 1,
      wrong: 0,
      last: 1,
      byDevice: { legacy: { right: 1, wrong: 0 } },
    };
  }
  saveProgress(progress as Parameters<typeof saveProgress>[0]);
}

describe("Badges page", () => {
  it("opens from the Stats page and goes back to it", () => {
    openBadges();
    expect(window.location.hash).toBe("#badges");
    expect(screen.getByRole("heading", { level: 1, name: "Badges" })).toBeTruthy();
    clickBackLink("Stats");
    expect(window.location.hash).toBe("#stats");
  });

  it("shows every badge locked on a fresh start, each with its condition", () => {
    openBadges();
    expect(screen.getByText(/^0 of \d+$/)).toBeTruthy();
    expect(cards().length).toBeGreaterThanOrEqual(7);
    for (const card of cards()) expect(card.dataset.earned).toBe("false");
    expect(within(cardOf(/^D1/)).getByText("Locked")).toBeTruthy();
    expect(within(cardOf(/^D1/)).getByText("Answer every D1 question once")).toBeTruthy();
    expect(within(cardOf(/^D1/)).getByText("0 / 4")).toBeTruthy();
  });

  it("says what comes first when nothing is earned", () => {
    openBadges();
    fireEvent.click(screen.getByRole("button", { name: /^Earned/ }));
    expect(screen.getByText("Nothing earned yet. The first one is the Diagnostic.")).toBeTruthy();
    expect(cards()).toHaveLength(0);
  });

  it("earns a level from stored progress and filters by state", () => {
    answerDomain("D1", 4);
    saveDiagnostics({ test: { t: 1, perDomain: { D1: { correct: 1, wrong: 1 } } } });
    openBadges();
    expect(within(cardOf(/^D1/)).getByText("Level 2 of 3")).toBeTruthy();
    expect(within(cardOf(/^D1/)).getByText("Get every D1 question into box 5")).toBeTruthy();
    expect(within(cardOf("First Diagnostic")).getByText("Earned")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /^Earned/ }));
    expect(Array.from(cards()).map((card) => card.querySelector("h3")?.textContent)).toEqual([
      expect.stringMatching(/^D1/),
      "First Diagnostic",
    ]);

    fireEvent.click(screen.getByRole("button", { name: /^Locked/ }));
    expect(screen.queryByRole("heading", { level: 3, name: "First Diagnostic" })).toBeNull();
    expect(screen.getByRole("heading", { level: 3, name: /^D2/ })).toBeTruthy();
  });

  it("shows no bar for a complete badge", () => {
    saveDiagnostics({ test: { t: 1, perDomain: { D1: { correct: 1, wrong: 1 } } } });
    openBadges();
    expect(cardOf("First Diagnostic").querySelector(".badge-progress")).toBeNull();
  });
});

describe("Stats block", () => {
  it("counts the earned badges", () => {
    saveDiagnostics({ test: { t: 1, perDomain: { D1: { correct: 1, wrong: 1 } } } });
    renderApp();
    clickSectionLink("Stats");
    expect(screen.getByText(/^1 of \d+$/)).toBeTruthy();
  });
});
