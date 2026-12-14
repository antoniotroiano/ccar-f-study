import { afterEach, describe, expect, it, vi } from "vitest";
import { checkForUpdate, checkForUpdateOnReturn } from "./service-worker";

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

describe("checkForUpdate", () => {
  const containerWith = (registration: unknown) => ({
    getRegistration: vi.fn().mockResolvedValue(registration),
  });

  it("is unsupported without a service worker", async () => {
    expect(await checkForUpdate(undefined)).toBe("unsupported");
    expect(await checkForUpdate(containerWith(undefined))).toBe("unsupported");
  });

  it("reports the newest version when nothing is loading", async () => {
    const registration = { update: vi.fn().mockResolvedValue(undefined) };
    expect(await checkForUpdate(containerWith(registration))).toBe("current");
    expect(registration.update).toHaveBeenCalledTimes(1);
  });

  it("reports a new version that is installing or waiting", async () => {
    const installing = { update: vi.fn().mockResolvedValue(undefined), installing: {} };
    const waiting = { update: vi.fn().mockResolvedValue(undefined), waiting: {} };
    expect(await checkForUpdate(containerWith(installing))).toBe("available");
    expect(await checkForUpdate(containerWith(waiting))).toBe("available");
  });

  it("reports a failed check, for example offline", async () => {
    const registration = { update: vi.fn().mockRejectedValue(new Error("offline")) };
    expect(await checkForUpdate(containerWith(registration))).toBe("failed");
  });
});
