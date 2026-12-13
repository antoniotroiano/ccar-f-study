import { afterEach, describe, expect, it, vi } from "vitest";
import { checkForUpdateOnReturn } from "./service-worker";

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

afterEach(() => setVisibility("visible"));

describe("checkForUpdateOnReturn", () => {
  it("asks for an update when the page becomes visible", () => {
    const registration = { update: vi.fn().mockResolvedValue(undefined) };
    const stop = checkForUpdateOnReturn(registration);
    setVisibility("visible");
    expect(registration.update).toHaveBeenCalledTimes(1);
    stop();
  });

  it("does nothing while the page is hidden", () => {
    const registration = { update: vi.fn().mockResolvedValue(undefined) };
    const stop = checkForUpdateOnReturn(registration);
    setVisibility("hidden");
    expect(registration.update).not.toHaveBeenCalled();
    stop();
  });

  it("ignores a failed check, for example offline", async () => {
    const registration = { update: vi.fn().mockRejectedValue(new Error("offline")) };
    const stop = checkForUpdateOnReturn(registration);
    expect(() => setVisibility("visible")).not.toThrow();
    await Promise.resolve();
    stop();
  });

  it("stops asking after it was stopped", () => {
    const registration = { update: vi.fn().mockResolvedValue(undefined) };
    checkForUpdateOnReturn(registration)();
    setVisibility("visible");
    expect(registration.update).not.toHaveBeenCalled();
  });
});
