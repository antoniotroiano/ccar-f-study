import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildQuestion } from "../quiz";
import { makeCatalog, makeQuestion } from "../test-helpers";
import { QuestionStem } from "./QuestionStem";
import { ScenarioBox } from "./ScenarioBox";

const SCENARIOS = [
  { id: "s1", title: "Support agent", description: "You build an agent." },
  { id: "s2", title: "Code review", description: "You review code." },
];
const catalog = makeCatalog(
  [
    makeQuestion("a", { scenario: "s1" }),
    makeQuestion("b", { scenario: "s1" }),
    makeQuestion("c", { scenario: "s2" }),
    makeQuestion("d"),
  ],
  { id: "scenic", title: "Scenic", scenarios: SCENARIOS },
);

function roundQuestion(id: string) {
  const source = catalog.questions.find((item) => item.id === id)!;
  return buildQuestion(source, [0, 1, 2, 3], 0);
}

// jsdom does not fire the toggle event of <details> by itself
function openScenario(title: string) {
  const details = screen.getByText(title).closest("details")!;
  fireEvent.click(screen.getByText(title));
  fireEvent(details, new Event("toggle"));
}

function mockTextHeight(scrollHeight: number, clientHeight: number) {
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(scrollHeight);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(clientHeight);
}

afterEach(() => vi.restoreAllMocks());

describe("ScenarioBox", () => {
  it("shows the scenario title in one line and the description only when opened", () => {
    render(<ScenarioBox catalog={catalog} question={roundQuestion("a")} />);
    expect(screen.getByText("Support agent")).toBeInTheDocument();
    expect(screen.getByText("You build an agent.").closest("details")).not.toHaveAttribute("open");
    openScenario("Support agent");
    expect(screen.getByText("You build an agent.").closest("details")).toHaveAttribute("open");
  });

  it("keeps the scenario open for the next question of the same scenario", () => {
    const { rerender } = render(<ScenarioBox catalog={catalog} question={roundQuestion("a")} />);
    openScenario("Support agent");
    rerender(<ScenarioBox catalog={catalog} question={roundQuestion("b")} />);
    expect(screen.getByText("You build an agent.").closest("details")).toHaveAttribute("open");
  });

  it("closes it again for another scenario", () => {
    const { rerender } = render(<ScenarioBox catalog={catalog} question={roundQuestion("a")} />);
    openScenario("Support agent");
    rerender(<ScenarioBox catalog={catalog} question={roundQuestion("c")} />);
    expect(screen.getByText("You review code.").closest("details")).not.toHaveAttribute("open");
  });

  it("shows nothing without a scenario and without tags", () => {
    const { container } = render(<ScenarioBox catalog={catalog} question={roundQuestion("d")} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows only the tags when the question has no scenario", () => {
    render(<ScenarioBox catalog={catalog} question={roundQuestion("d")} chips={<span>D1</span>} />);
    expect(screen.getByText("D1")).toBeInTheDocument();
    expect(screen.queryByText("Scenario")).not.toBeInTheDocument();
  });

  it("shows the tags next to the scenario title", () => {
    render(<ScenarioBox catalog={catalog} question={roundQuestion("a")} chips={<span>D2</span>} />);
    expect(screen.getByText("D2").closest("summary")).toContainElement(
      screen.getByText("Support agent"),
    );
  });
});

describe("QuestionStem", () => {
  it("shows no Read all button when the text fits", () => {
    mockTextHeight(60, 60);
    render(<QuestionStem catalog={catalog} question={roundQuestion("a")} />);
    expect(screen.queryByRole("button", { name: "Read all" })).not.toBeInTheDocument();
  });

  it("offers Read all when the text is cut, and Show less after opening", () => {
    mockTextHeight(160, 72);
    render(<QuestionStem catalog={catalog} question={roundQuestion("a")} />);
    const button = screen.getByRole("button", { name: "Read all" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button);
    expect(screen.getByRole("button", { name: "Show less" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("never folds the text when it is not foldable, as in the exam", () => {
    mockTextHeight(160, 72);
    render(<QuestionStem catalog={catalog} question={roundQuestion("a")} isFoldable={false} />);
    expect(screen.queryByRole("button", { name: "Read all" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading").className).not.toContain("stem-text");
  });

  it("starts the next question folded again", () => {
    mockTextHeight(160, 72);
    const { rerender } = render(<QuestionStem catalog={catalog} question={roundQuestion("a")} />);
    fireEvent.click(screen.getByRole("button", { name: "Read all" }));
    rerender(<QuestionStem catalog={catalog} question={roundQuestion("b")} />);
    expect(screen.getByRole("button", { name: "Read all" })).toBeInTheDocument();
  });
});
