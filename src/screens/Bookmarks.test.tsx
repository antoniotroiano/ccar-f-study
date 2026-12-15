/* The star on a question and the round that follows from it, through the app. */
import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { loadProgress } from "../storage";
import { TEST_CATALOG, clickButton, clickSectionLink, renderApp } from "../test-render";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const star = () => screen.getByRole("button", { name: "Star this question" });

describe("starred questions", () => {
  it("star a question in a round, then practise it from the Practice page", () => {
    renderApp();
    clickButton("Practice");
    clickButton("5");
    clickButton("Start round");
    expect(star().getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(star());
    expect(star().getAttribute("aria-pressed")).toBe("true");
    const starred = Object.values(loadProgress()).filter((entry) => entry.bookmark?.on);
    expect(starred).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: /Pause and save progress/ }));
    clickSectionLink("Practice");
    expect(screen.queryByRole("button", { name: /Practice starred/ })).not.toBeNull();
  });

  it("offers no button and explains the star when nothing is starred", () => {
    renderApp();
    clickButton("Practice");
    expect(screen.queryByRole("button", { name: /Practice starred/ })).toBeNull();
    expect(screen.getByText(/No starred questions yet/)).toBeTruthy();
    expect(TEST_CATALOG.questions.length).toBeGreaterThan(0);
  });
});
