import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DiagnosticCards } from "./DiagnosticCards";

const PER_DOMAIN = { D1: { correct: 1, wrong: 3 }, D2: { correct: 4, wrong: 0 } };

describe("DiagnosticCards", () => {
  it("says where to start by default", () => {
    render(<DiagnosticCards perDomain={PER_DOMAIN} onPractice={vi.fn()} />);
    expect(screen.getByText(/Start with/)).toBeInTheDocument();
  });

  it("leaves the sentence out where a head above already says it", () => {
    render(<DiagnosticCards perDomain={PER_DOMAIN} onPractice={vi.fn()} showsIntro={false} />);
    expect(screen.queryByText(/Start with/)).not.toBeInTheDocument();
    expect(screen.getByText("Start here")).toBeInTheDocument();
  });

  it("leaves the sentence out when the lead button already names the domain", () => {
    render(<DiagnosticCards perDomain={PER_DOMAIN} onPractice={vi.fn()} leadAction />);
    expect(screen.queryByText(/Start with/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Practice D1 first" })).toBeInTheDocument();
  });

  it("keeps the sentence when everything was right, because there is no lead button", () => {
    render(
      <DiagnosticCards
        perDomain={{ D1: { correct: 4, wrong: 0 } }}
        onPractice={vi.fn()}
        leadAction
      />,
    );
    expect(screen.getByText(/Everything was right/)).toBeInTheDocument();
  });

  it("hides the bars from screen readers because the score stands beside them as text", () => {
    const { container } = render(<DiagnosticCards perDomain={PER_DOMAIN} onPractice={vi.fn()} />);
    const bars = container.querySelectorAll(".bar");
    expect(bars).toHaveLength(2);
    bars.forEach((bar) => expect(bar).toHaveAttribute("aria-hidden", "true"));
    expect(screen.getByText("1/4 right · 25 %")).toBeInTheDocument();
  });

  it("practises the lead domain from the lead button", () => {
    const onPractice = vi.fn();
    render(<DiagnosticCards perDomain={PER_DOMAIN} onPractice={onPractice} leadAction />);
    screen.getByRole("button", { name: "Practice D1 first" }).click();
    expect(onPractice).toHaveBeenCalledWith("D1");
  });
});
