import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clickButton, renderApp, clickBackLink } from "../test-render";

// Two cards in D1, one in D2, none in D3 to D5
vi.mock("../data/flashcards", () => ({
  FLASHCARDS: [
    { id: "fc-d1-001", domain: "D1", front: "Front one", back: "Back one", source: "t.md" },
    { id: "fc-d1-002", domain: "D1", front: "Front two", back: "Back two", source: "t.md" },
    { id: "fc-d2-001", domain: "D2", front: "Front three", back: "Back three", source: "t.md" },
  ],
}));

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/#cards");
});

const currentFront = () => screen.getByText(/^Front /).textContent;

/* Answer every card with "Got it"; returns the fronts in the order they came */
function gotItAll(): string[] {
  const order: string[] = [];
  while (screen.queryByRole("button", { name: "Show answer" })) {
    order.push(currentFront() ?? "");
    clickButton("Show answer");
    clickButton("Got it");
  }
  return order;
}

describe("flashcards screen", () => {
  it("offers all and every domain with the number of cards", () => {
    renderApp();
    expect(screen.getByRole("button", { name: /^All \(3\)/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^D1 .* \(2\)/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^D5 .* \(0\)/ })).toBeInTheDocument();
  });

  it("shows the front first and the back after Show answer", () => {
    renderApp();
    clickButton(/^D2/);
    expect(screen.getByText("Front three")).toBeInTheDocument();
    expect(screen.queryByText("Back three")).not.toBeInTheDocument();
    clickButton("Show answer");
    expect(screen.getByText("Back three")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Again" })).toBeInTheDocument();
  });

  it("flips with Space", () => {
    renderApp();
    clickButton(/^D2/);
    fireEvent.keyDown(document.body, { key: " " });
    expect(screen.getByText("Back three")).toBeInTheDocument();
  });

  it("flips with Enter", () => {
    renderApp();
    clickButton(/^D2/);
    fireEvent.keyDown(document.body, { key: "Enter" });
    expect(screen.getByText("Back three")).toBeInTheDocument();
  });

  it("brings an Again card back after the others", () => {
    renderApp();
    clickButton(/^D1/);
    const first = currentFront();
    expect(screen.getByText("2 left")).toBeInTheDocument();
    clickButton("Show answer");
    clickButton("Again");
    expect(currentFront()).not.toBe(first);
    expect(screen.getByText("2 left")).toBeInTheDocument();
    clickButton("Show answer");
    clickButton("Got it");
    expect(currentFront()).toBe(first);
    expect(screen.getByText("1 left")).toBeInTheDocument();
  });

  it("ends with a message and starts again", () => {
    renderApp();
    clickButton(/^D1/);
    expect(gotItAll()).toHaveLength(2);
    expect(screen.getByText("All cards done")).toBeInTheDocument();
    clickButton("Start again");
    expect(screen.getByText("2 left")).toBeInTheDocument();
  });

  it("says so for a domain without cards", () => {
    renderApp();
    clickButton(/^D5/);
    expect(screen.getByText("There are no cards for this domain yet.")).toBeInTheDocument();
    clickButton("Domains");
    expect(screen.getByRole("button", { name: /^All/ })).toBeInTheDocument();
  });

  it("saves nothing", () => {
    renderApp();
    clickButton(/^All/);
    gotItAll();
    expect(localStorage.length).toBe(0);
  });

  it("opens from the start page and leads back without a question", () => {
    window.history.replaceState(null, "", "/");
    const confirm = vi.spyOn(window, "confirm");
    renderApp();
    clickButton("Flashcards");
    expect(screen.getByRole("heading", { name: "Flashcards" })).toBeInTheDocument();
    clickBackLink("Home");
    expect(screen.getByRole("button", { name: "Practice" })).toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
  });

  it("leaves a running deck without a question", () => {
    const confirm = vi.spyOn(window, "confirm");
    renderApp();
    clickButton(/^D1/);
    clickButton("Domains");
    clickBackLink("Home");
    expect(screen.getByRole("button", { name: "Practice" })).toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
  });
});
