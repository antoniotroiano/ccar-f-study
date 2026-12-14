import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveExamResults, saveFlag, saveHistory, saveRounds } from "../storage";
import type { Domain } from "../config";
import type { HistoryEntry } from "../types";
import { clickButton, renderApp, clickBackLink, clickSectionLink } from "../test-render";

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

describe("statistics page", () => {
  it("opens from the start page and leads back", () => {
    openStats();
    expect(screen.getByRole("heading", { name: "Stats" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#stats");
    clickBackLink("Home");
    expect(screen.getByRole("button", { name: "Practice" })).toBeInTheDocument();
  });

  it("says so when nothing was practised yet", () => {
    openStats();
    expect(screen.getByRole("heading", { name: "Test catalog" })).toBeInTheDocument();
    expect(screen.getByText("No finished rounds yet.")).toBeInTheDocument();
    expect(screen.getByText("No exam simulations yet.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Ready indicator: not yet" })).toBeInTheDocument();
    expect(screen.getByText(/0 of 20 questions answered at least once/)).toBeInTheDocument();
  });

  it("shows the rate per domain and marks a weak area", () => {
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
    const rows = within(screen.getByRole("table")).getAllByRole("row");
    const d1 = rows.find((row) => within(row).queryByRole("rowheader", { name: /^D1/ }));
    const d2 = rows.find((row) => within(row).queryByRole("rowheader", { name: /^D2/ }));
    expect(d1).toHaveTextContent("0 %");
    expect(d1).toHaveTextContent("Weak area");
    expect(d2).toHaveTextContent("100 %");
    expect(d2).not.toHaveTextContent("Weak area");
  });

  it("calls a domain with few answers not enough data", () => {
    saveHistory(historyOf("D3", [true, true]));
    openStats();
    const row = within(screen.getByRole("table"))
      .getAllByRole("row")
      .find((item) => within(item).queryByRole("rowheader", { name: /^D3/ }));
    expect(row).toHaveTextContent("Not enough data");
    expect(row).not.toHaveTextContent("not enough data");
    expect(within(row!).getByTitle("not enough data")).toBeInTheDocument();
  });

  it("lists finished rounds and exam simulations", () => {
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
    expect(
      screen.getByText(/D1 75 % · above ≈72 % · time ran out · no time limit/),
    ).toBeInTheDocument();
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
    expect(screen.getByText(/below ≈72 %/)).toBeInTheDocument();
  });
});

describe("reported questions", () => {
  it("explains how to report when there are none", () => {
    openStats();
    expect(screen.getByText(/None yet\. After answering a question/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Download list" })).not.toBeInTheDocument();
  });

  it("lists a report and removes it", () => {
    saveFlag("test", "d1-0", "answer B also fits");
    openStats();
    expect(screen.getByText("Question d1-0?")).toBeInTheDocument();
    expect(screen.getByText("answer B also fits")).toBeInTheDocument();
    clickButton("Remove report");
    expect(screen.queryByText("answer B also fits")).not.toBeInTheDocument();
    expect(screen.getByText(/None yet/)).toBeInTheDocument();
  });

  it("says when the reported question left the catalog", () => {
    saveFlag("test", "gone", "");
    openStats();
    expect(screen.getByText("This question is no longer in the catalog.")).toBeInTheDocument();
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
