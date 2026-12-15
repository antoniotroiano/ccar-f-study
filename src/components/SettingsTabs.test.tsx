import { describe, expect, it } from "vitest";
import { activeSectionId, hasMoreToRight } from "./SettingsTabs";

describe("activeSectionId", () => {
  it("is the first section before anything has reached the line", () => {
    expect(
      activeSectionId([
        { id: "settings-rounds", top: 300 },
        { id: "settings-exam", top: 900 },
      ]),
    ).toBe("settings-rounds");
  });

  it("is the last section whose heading is above the line", () => {
    expect(
      activeSectionId([
        { id: "settings-rounds", top: -800 },
        { id: "settings-exam", top: -100 },
        { id: "settings-appearance", top: 400 },
      ]),
    ).toBe("settings-exam");
  });

  it("counts a heading exactly on the line as reached", () => {
    expect(
      activeSectionId([
        { id: "settings-rounds", top: -50 },
        { id: "settings-exam", top: 120 },
      ]),
    ).toBe("settings-exam");
  });

  it("falls back to the first section without any heading", () => {
    expect(activeSectionId([])).toBe("settings-rounds");
  });
});

describe("hasMoreToRight", () => {
  it("is true while tabs are hidden on the right", () => {
    expect(hasMoreToRight(0, 340, 640)).toBe(true);
  });

  it("is false at the end of the strip", () => {
    expect(hasMoreToRight(300, 340, 640)).toBe(false);
  });

  it("is false when everything fits", () => {
    expect(hasMoreToRight(0, 700, 640)).toBe(false);
  });

  it("ignores a rounding gap of one pixel", () => {
    expect(hasMoreToRight(299.5, 340, 640)).toBe(false);
  });
});
