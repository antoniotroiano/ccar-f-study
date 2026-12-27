import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  answerQuestion,
  clickBackLink,
  clickButton,
  openPracticeTile,
  noQuestionDialog,
  questionDialog,
  renderApp,
} from "../test-render";

// Two cards in D1, one in D2, none in D3 to D5
vi.mock("../data/flashcards", () => ({
  FLASHCARDS: [
    {
      id: "fc-d1-001",
      domain: "D1",
      taskId: "1.1",
      front: "Front one",
      back: "Back one",
      source: "t.md",
    },
    { id: "fc-d1-002", domain: "D1", front: "Front two", back: "Back two", source: "t.md" },
    { id: "fc-d2-001", domain: "D2", front: "Front three", back: "Back three", source: "t.md" },
  ],
}));

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/#cards");
});

const currentFront = () => screen.getByText(/^Front /).textContent;
const doneCount = () =>
  screen.getByRole("progressbar", { name: "Cards done" }).getAttribute("aria-valuenow");
// A tab chooses the domain, the button under it starts the deck
function startDomain(domain: string) {
  clickButton(new RegExp(`^${domain}`));
  clickButton(/^Start /);
}
const press = (key: string) => fireEvent.keyDown(document.body, { key });

/* Answer every card with "Got it"; returns the fronts in the order they came */
function gotItAll(): string[] {
  const order: string[] = [];
  while (screen.queryByRole("button", { name: /^Show answer/ })) {
    order.push(currentFront() ?? "");
    clickButton(/^Show answer/);
    clickButton(/^Got it/);
  }
  return order;
}

describe("flashcards screen: start", () => {
  it("chooses all cards first and starts them", () => {
    renderApp();
    expect(screen.getByRole("heading", { name: "Fact cards" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "All cards" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("What is inside")).not.toBeInTheDocument();
    clickButton("Start 3 cards");
    expect(doneCount()).toBe("0");
    expect(screen.getByRole("progressbar", { name: "Cards done" })).toHaveAttribute(
      "aria-valuemax",
      "3",
    );
  });

  it("shows the name and the number of cards of the chosen domain", () => {
    renderApp();
    clickButton(/^D1/);
    expect(screen.getByRole("button", { name: /^D1/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("heading", { name: /Agentic Architecture/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start 2 cards" })).toBeInTheDocument();
  });

  it("names the exam weight of the chosen domain as its share of the exam", () => {
    renderApp();
    clickButton(/^D1/);
    expect(screen.getByText("cards · 27 % of the exam")).toBeInTheDocument();
  });

  it("lists the task statements of the domain with their cards", () => {
    renderApp();
    clickButton(/^D1/);
    expect(screen.getByText("What is inside")).toBeInTheDocument();
    expect(screen.getByText("Agentic loops for autonomous task execution")).toBeInTheDocument();
    expect(screen.getByText("Other facts")).toBeInTheDocument();
  });

  it("says one card in the singular", () => {
    renderApp();
    clickButton(/^D2/);
    expect(screen.getByRole("button", { name: "Start 1 card" })).toBeInTheDocument();
  });

  it("cannot start a domain without cards", () => {
    renderApp();
    clickButton(/^D5/);
    expect(screen.getByRole("button", { name: "No cards yet" })).toBeDisabled();
  });

  it("states once that the cards are AI-written and nothing is saved", () => {
    renderApp();
    expect(screen.getAllByText(/not independently reviewed/)).toHaveLength(1);
    expect(screen.getByText(/Nothing is saved/)).toBeInTheDocument();
  });

  it("saves nothing", () => {
    renderApp();
    clickButton("Start 3 cards");
    gotItAll();
    expect(localStorage.length).toBe(0);
  });

  it("offers 5, 10 or all cards with 10 chosen first", () => {
    renderApp();
    const sizes = within(screen.getByRole("group", { name: "Cards in the deck" }));
    expect(sizes.getByRole("button", { name: "10" })).toHaveAttribute("aria-pressed", "true");
    expect(sizes.getByRole("button", { name: "5" })).toHaveAttribute("aria-pressed", "false");
    expect(sizes.getByRole("button", { name: "All 3" })).toBeInTheDocument();
    clickButton(/^D1/);
    expect(sizes.getByRole("button", { name: "All 2" })).toBeInTheDocument();
  });

  it("keeps the chosen number of cards after a deck", () => {
    renderApp();
    clickButton("5");
    clickButton("Start 3 cards");
    clickBackLink("Domains");
    const sizes = within(screen.getByRole("group", { name: "Cards in the deck" }));
    expect(sizes.getByRole("button", { name: "5" })).toHaveAttribute("aria-pressed", "true");
  });

  it("opens from the start page and leads back without a question", () => {
    window.history.replaceState(null, "", "/");
    renderApp();
    openPracticeTile(/^Cards/);
    expect(screen.getByRole("heading", { name: "Fact cards" })).toBeInTheDocument();
    clickBackLink("Practice");
    expect(screen.getByRole("heading", { level: 1, name: "Practice" })).toBeInTheDocument();
    expect(noQuestionDialog()).not.toBeInTheDocument();
  });
});

describe("flashcards screen: card", () => {
  it("shows the front first and the back after Show answer", () => {
    renderApp();
    startDomain("D2");
    expect(screen.getByText("Front three")).toBeInTheDocument();
    expect(screen.getByText("Question")).toBeInTheDocument();
    expect(screen.queryByText("Back three")).not.toBeInTheDocument();
    clickButton(/^Show answer/);
    expect(screen.getByText("Back three")).toBeInTheDocument();
    expect(screen.getByText("Answer")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Again/ })).toBeInTheDocument();
  });

  it("names the domain and the task statement on the card", () => {
    renderApp();
    startDomain("D1");
    while (currentFront() !== "Front one") {
      clickButton(/^Show answer/);
      clickButton(/^Again/);
    }
    expect(screen.getByText("Task 1.1")).toBeInTheDocument();
    expect(document.querySelector(".flashcard-code")?.textContent).toBe("D1");
  });

  it("moves the focus to the answer when the card turns and to the next card after an answer", () => {
    renderApp();
    startDomain("D1");
    expect(screen.getByText(/^Front /)).toHaveFocus();
    clickButton(/^Show answer/);
    expect(screen.getByText(/^Back /)).toHaveFocus();
    clickButton(/^Got it/);
    expect(screen.getByText(/^Front /)).toHaveFocus();
  });

  it("explains what Again does once the answer is shown", () => {
    renderApp();
    startDomain("D2");
    expect(screen.queryByText(/brings the card back/)).not.toBeInTheDocument();
    clickButton(/^Show answer/);
    expect(screen.getByText(/brings the card back later/)).toBeInTheDocument();
  });

  it("brings an Again card back after the others", () => {
    renderApp();
    startDomain("D1");
    const first = currentFront();
    clickButton(/^Show answer/);
    clickButton(/^Again/);
    expect(currentFront()).not.toBe(first);
    expect(doneCount()).toBe("0");
    clickButton(/^Show answer/);
    clickButton(/^Got it/);
    expect(currentFront()).toBe(first);
    expect(doneCount()).toBe("1");
  });
});

describe("flashcards screen: keys", () => {
  it("flips with Space", () => {
    renderApp();
    startDomain("D2");
    press(" ");
    expect(screen.getByText("Back three")).toBeInTheDocument();
  });

  it("flips with Enter", () => {
    renderApp();
    startDomain("D2");
    press("Enter");
    expect(screen.getByText("Back three")).toBeInTheDocument();
  });

  it("answers Got it with 2 and Again with 1 once the card is turned", () => {
    renderApp();
    startDomain("D1");
    press(" ");
    press("2");
    expect(doneCount()).toBe("1");
    press(" ");
    press("1");
    expect(doneCount()).toBe("1");
    expect(screen.getByRole("button", { name: /^Show answer/ })).toBeInTheDocument();
  });

  it("answers with the arrow keys", () => {
    renderApp();
    startDomain("D1");
    press(" ");
    press("ArrowRight");
    expect(doneCount()).toBe("1");
    press(" ");
    press("ArrowLeft");
    expect(doneCount()).toBe("1");
    expect(screen.getByRole("button", { name: /^Show answer/ })).toBeInTheDocument();
  });

  it("does not answer before the card is turned", () => {
    renderApp();
    startDomain("D1");
    press("2");
    press("ArrowRight");
    expect(doneCount()).toBe("0");
    expect(screen.queryByText(/^Back /)).not.toBeInTheDocument();
  });

  it("does not answer with a digit when the letter and digit shortcuts are off", () => {
    localStorage.setItem("ccarf.settings.v1", JSON.stringify({ shortcuts: false }));
    renderApp();
    startDomain("D1");
    press(" ");
    press("2");
    expect(doneCount()).toBe("0");
    press("ArrowRight");
    expect(doneCount()).toBe("1");
  });

  it("leaves a key alone while a text field has the focus", () => {
    renderApp();
    startDomain("D1");
    press(" ");
    const field = document.createElement("input");
    document.body.appendChild(field);
    fireEvent.keyDown(field, { key: "2" });
    field.remove();
    expect(doneCount()).toBe("0");
  });
});

describe("flashcards screen: end", () => {
  it("ends with a summary and starts again", () => {
    renderApp();
    startDomain("D1");
    expect(gotItAll()).toHaveLength(2);
    expect(screen.getByText("All cards done")).toBeInTheDocument();
    expect(screen.getByText("Every card was right the first time")).toBeInTheDocument();
    clickButton("Start again");
    expect(doneCount()).toBe("0");
  });

  it("counts the cards that needed another look once each", () => {
    renderApp();
    startDomain("D1");
    clickButton(/^Show answer/);
    clickButton(/^Again/);
    clickButton(/^Show answer/);
    clickButton(/^Got it/);
    clickButton(/^Show answer/);
    clickButton(/^Again/);
    clickButton(/^Show answer/);
    clickButton(/^Got it/);
    expect(screen.getByText("1 card needed another look")).toBeInTheDocument();
  });

  it("goes back to the domains from the end and puts the focus on the domain just played", () => {
    renderApp();
    startDomain("D1");
    gotItAll();
    clickButton("Other domain");
    expect(screen.getByRole("button", { name: /^D1/ })).toHaveFocus();
    expect(screen.getByRole("button", { name: /^D1/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("leads to Practice from the end", () => {
    renderApp();
    startDomain("D2");
    gotItAll();
    clickButton("Practice");
    expect(window.location.hash).toMatch(/^#catalog\//);
  });
});

describe("flashcards screen: leaving a deck", () => {
  it("leaves a deck that has just started without a question and keeps the domain chosen", () => {
    renderApp();
    startDomain("D1");
    clickBackLink("Domains");
    expect(noQuestionDialog()).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start 2 cards" })).toBeInTheDocument();
  });

  it("asks before leaving a deck that is more than half done and stays when cancelled", async () => {
    renderApp();
    clickButton("Start 3 cards");
    clickButton(/^Show answer/);
    clickButton(/^Got it/);
    clickButton(/^Show answer/);
    clickButton(/^Got it/);
    clickBackLink("Domains");
    expect(within(questionDialog()).getByText(/Leave this deck/)).toBeInTheDocument();
    await answerQuestion(false);
    expect(doneCount()).toBe("2");
  });

  it("leaves a deck that is more than half done when confirmed", async () => {
    renderApp();
    clickButton("Start 3 cards");
    clickButton(/^Show answer/);
    clickButton(/^Got it/);
    clickButton(/^Show answer/);
    clickButton(/^Got it/);
    clickBackLink("Domains");
    await answerQuestion(true);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Start 3 cards" })).toBeInTheDocument(),
    );
  });
});
