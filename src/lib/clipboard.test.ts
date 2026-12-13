import { afterEach, describe, expect, it, vi } from "vitest";
import { copyText } from "./clipboard";

function setClipboard(writeText: ((text: string) => Promise<void>) | undefined) {
  Object.defineProperty(navigator, "clipboard", {
    value: writeText ? { writeText } : undefined,
    configurable: true,
  });
}

function setExecCommand(result: boolean | Error) {
  document.execCommand = vi.fn(() => {
    if (result instanceof Error) throw result;
    return result;
  });
}

afterEach(() => {
  setClipboard(undefined);
});

describe("copyText", () => {
  it("uses the Clipboard API when it works", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    expect(await copyText("hello")).toBe(true);
    expect(writeText).toHaveBeenCalledWith("hello");
  });

  it("falls back to a text field when the Clipboard API refuses", async () => {
    setClipboard(vi.fn().mockRejectedValue(new Error("denied")));
    setExecCommand(true);
    expect(await copyText("hello")).toBe(true);
    expect(document.execCommand).toHaveBeenCalledWith("copy");
    expect(document.querySelector("textarea")).toBeNull();
  });

  it("falls back to a text field when there is no Clipboard API", async () => {
    setClipboard(undefined);
    setExecCommand(true);
    expect(await copyText("hello")).toBe(true);
  });

  it("returns false when the fallback fails or throws", async () => {
    setClipboard(undefined);
    setExecCommand(false);
    expect(await copyText("hello")).toBe(false);
    setExecCommand(new Error("blocked"));
    expect(await copyText("hello")).toBe(false);
  });
});
