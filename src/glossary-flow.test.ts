import { beforeEach, describe, expect, it, vi } from "vitest";
import { recordTermAnswer } from "./glossary-flow";
import { KEY_PROGRESS, loadProgress, progressEntry } from "./storage";

beforeEach(() => localStorage.clear());

describe("recordTermAnswer", () => {
  it("stores the answer under the glossary", () => {
    expect(recordTermAnswer("gl-d1-001", true, 99)).toBe(true);
    expect(progressEntry(loadProgress(), "glossary", "gl-d1-001")).toMatchObject({
      box: 2,
      right: 1,
      last: 99,
    });
  });

  it("keeps the progress of other terms and questions", () => {
    recordTermAnswer("gl-d1-001", true);
    recordTermAnswer("gl-d1-002", false);
    expect(Object.keys(loadProgress()).sort()).toEqual([
      "glossary::gl-d1-001",
      "glossary::gl-d1-002",
    ]);
  });

  it("returns false when storing fails", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(recordTermAnswer("gl-d1-001", true)).toBe(false);
    spy.mockRestore();
    expect(localStorage.getItem(KEY_PROGRESS)).toBeNull();
  });
});
