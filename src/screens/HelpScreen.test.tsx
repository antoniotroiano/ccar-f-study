import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { catalogPromptText } from "../catalog-template";
import { APP_VERSION } from "../version";
import { clickBackLink, clickButton, clickLink, renderApp } from "../test-render";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/#help");
  vi.restoreAllMocks();
});

describe("help page", () => {
  it("opens from the top bar and leads back", () => {
    window.history.replaceState(null, "", "/");
    renderApp();
    clickLink("Help");
    expect(screen.getByRole("heading", { name: "Help" })).toBeInTheDocument();
    clickBackLink("Home");
    expect(screen.getByRole("button", { name: "Practice" })).toBeInTheDocument();
  });

  it("shows the first two sections open and folds the others", () => {
    renderApp();
    expect(
      screen.getByRole("heading", { name: "What this app does", level: 2 }).closest("details"),
    ).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Quick start", level: 2 }).closest("details"),
    ).toBeNull();
    const folded = screen
      .getByRole("heading", { name: "Learning rounds", level: 2 })
      .closest("details");
    expect(folded).not.toBeNull();
    expect(folded).not.toHaveAttribute("open");
  });

  it("explains the flashcards and that nothing is saved", () => {
    renderApp();
    expect(screen.getByRole("heading", { name: "Cards", level: 2 })).toBeInTheDocument();
    expect(
      screen.getByText(/Nothing is saved: closing the screen starts over/),
    ).toBeInTheDocument();
  });

  it("names the version of the app", () => {
    renderApp();
    expect(
      screen.getByText(new RegExp(`version ${APP_VERSION.replaceAll(".", "\\.")}`)),
    ).toBeInTheDocument();
  });

  it("copies the prompt and says so", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    renderApp();
    fireEvent.click(screen.getAllByRole("button", { name: "Copy prompt for an AI" })[0]!);
    await waitFor(() => expect(screen.getAllByText("Prompt copied.").length).toBeGreaterThan(0));
    expect(writeText).toHaveBeenCalledWith(catalogPromptText());
  });

  it("says when copying is blocked", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    document.execCommand = vi.fn(() => false);
    renderApp();
    fireEvent.click(screen.getAllByRole("button", { name: "Copy prompt for an AI" })[0]!);
    await waitFor(() =>
      expect(screen.getAllByText(/Copying is blocked here/).length).toBeGreaterThan(0),
    );
  });

  it("downloads the template as a file", () => {
    const createObjectURL = vi.fn(() => "blob:test");
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    renderApp();
    clickButton("Download template (JSON)");
    expect(createObjectURL).toHaveBeenCalledTimes(1);
  });
});
