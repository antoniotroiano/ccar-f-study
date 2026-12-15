/* "Where you stand" on Home: shown once something was answered, with the three conditions and the small map. */
import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { saveProgress } from "../storage";
import { renderApp } from "../test-render";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("Where you stand", () => {
  it("is not shown before the first answer", () => {
    renderApp();
    expect(screen.queryByRole("complementary", { name: /Where you stand/ })).toBeNull();
  });

  it("lists the three conditions and leads to the Stats page", () => {
    saveProgress({
      "test::d1-0": {
        box: 1,
        right: 1,
        wrong: 0,
        last: 1,
        byDevice: { legacy: { right: 1, wrong: 0 } },
      },
    });
    renderApp();
    const stand = screen.getByRole("complementary", { name: /Where you stand/ });
    expect(within(stand).getAllByRole("listitem")).toHaveLength(3);
    expect(within(stand).getByText(/timed mock exams at 72/)).toBeInTheDocument();
    fireEvent.click(within(stand).getByRole("button", { name: "Full map on Stats" }));
    expect(window.location.hash).toBe("#stats");
  });
});
