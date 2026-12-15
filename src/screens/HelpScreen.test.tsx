import { fireEvent, screen, waitFor, within } from "@testing-library/react";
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

  it("shows the intro and the quick start open and folds the topics", () => {
    renderApp();
    for (const name of ["What this app does", "Quick start"]) {
      expect(screen.getByRole("heading", { name, level: 2 })).toBeInTheDocument();
    }
    const folded = screen.getByText("Start a round").closest("details");
    expect(folded).not.toBeNull();
    expect(folded).not.toHaveAttribute("open");
  });

  it("orders the topics under four group headings", () => {
    renderApp();
    const headings = screen.getAllByRole("heading", { level: 2 }).map((node) => node.textContent);
    expect(headings).toEqual([
      "What this app does",
      "Quick start",
      "Study",
      "Exams and progress",
      "Phone and data",
      "Own questions",
    ]);
  });

  it("keeps the titles of folded topics out of the headings", () => {
    renderApp();
    expect(screen.queryByRole("heading", { name: "Start a round" })).not.toBeInTheDocument();
  });

  it("keeps the note about AI-drafted questions visible", () => {
    renderApp();
    expect(screen.getByText(/drafted by AI and no person has reviewed them/)).toBeInTheDocument();
  });

  it("jumps to a group from the topic list", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    renderApp();
    clickButton("Phone and data");
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it("leads from the quick start to Settings", () => {
    renderApp();
    const quickStart = screen.getByRole("heading", { name: "Quick start" }).nextElementSibling!;
    fireEvent.click(within(quickStart as HTMLElement).getByRole("button", { name: "Settings" }));
    expect(window.location.hash).toBe("#settings");
  });

  it("lists the search and cards keys in the keyboard table", () => {
    renderApp();
    expect(screen.getByRole("rowheader", { name: "/" })).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Space or Enter" })).toBeInTheDocument();
  });

  it("explains the flashcards and that nothing is saved", () => {
    renderApp();
    expect(screen.getByText("Cards", { selector: ".help-title" })).toBeInTheDocument();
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
