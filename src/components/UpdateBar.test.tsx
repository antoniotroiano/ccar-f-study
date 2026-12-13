import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UpdateBar } from "./UpdateBar";

describe("update bar", () => {
  it("is hidden while no new version waits", () => {
    render(<UpdateBar isVisible={false} onReload={() => undefined} />);
    expect(screen.queryByRole("button", { name: "Reload" })).not.toBeInTheDocument();
  });

  it("offers a reload when a new version is ready", () => {
    const onReload = vi.fn();
    render(<UpdateBar isVisible onReload={onReload} />);
    expect(screen.getByText("A new version of the app is ready.")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Reload" }));
    expect(onReload).toHaveBeenCalledTimes(1);
  });
});
