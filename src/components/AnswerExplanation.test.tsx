import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { QUESTION_REVIEWS } from "../data/question-reviews";
import { buildQuestion } from "../quiz";
import { makeFullCatalog } from "../test-helpers";
import { AnswerExplanation } from "./AnswerExplanation";

const catalog = makeFullCatalog(1, { id: "test", title: "Test" });
const sourceQuestion = catalog.questions[0]!;
const question = buildQuestion(
  sourceQuestion,
  sourceQuestion.options.map((_, index) => index),
  0,
);

function renderExplanation(target: typeof catalog, showReview?: boolean, showOptionText = false) {
  return render(
    <AnswerExplanation
      catalog={target}
      question={question}
      selected={[]}
      showOptionText={showOptionText}
      showReview={showReview}
    />,
  );
}

afterEach(() => {
  delete QUESTION_REVIEWS[question.id];
});

describe("review label in AnswerExplanation", () => {
  it("says not checked for a question without an entry", () => {
    renderExplanation(catalog);
    expect(screen.getByText("Not independently checked yet")).toBeInTheDocument();
  });

  it("shows the review date for a question with an entry", () => {
    QUESTION_REVIEWS[question.id] = { at: "2026-12-14" };
    renderExplanation(catalog);
    expect(screen.getByText(/Second AI review of 14 Dec 2026: no objections/)).toBeInTheDocument();
  });

  it("shows nothing for an imported catalog", () => {
    renderExplanation({ ...catalog, imported: true });
    expect(screen.queryByText(/independently checked|AI review/)).toBeNull();
  });

  it("shows nothing where the label is switched off", () => {
    renderExplanation(catalog, false);
    expect(screen.queryByText(/independently checked|AI review/)).toBeNull();
  });
});

describe("option text in AnswerExplanation", () => {
  const correctOption = question.options.find((option) => option.isCorrect)!;
  const correctTitle = /^Why .+ (is|are) correct$/;

  it("repeats the text of the correct option in its block when asked", () => {
    renderExplanation(catalog, undefined, true);
    const block = screen.getByRole("heading", { name: correctTitle }).parentElement!;
    expect(block).toHaveTextContent(correctOption.text);
  });

  it("leaves the option text out otherwise", () => {
    renderExplanation(catalog);
    const block = screen.getByRole("heading", { name: correctTitle }).parentElement!;
    expect(block).not.toHaveTextContent(correctOption.text);
  });
});
