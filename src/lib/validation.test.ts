import { describe, expect, it } from "vitest";
import { isImportId, isPlainObject } from "./validation";

describe("isPlainObject", () => {
  it("accepts objects and rejects null, arrays and primitives", () => {
    expect(isPlainObject({})).toBe(true);
    expect(isPlainObject(null)).toBe(false);
    expect(isPlainObject([])).toBe(false);
    expect(isPlainObject("text")).toBe(false);
  });
});

describe("isImportId", () => {
  it("accepts letters, digits, dash and underscore", () => {
    expect(isImportId("core-ccar-f")).toBe(true);
    expect(isImportId("q_01")).toBe(true);
  });

  it("rejects empty, leading dash, special characters and ids over 64 characters", () => {
    expect(isImportId("")).toBe(false);
    expect(isImportId("-a")).toBe(false);
    expect(isImportId("a b")).toBe(false);
    expect(isImportId("a::b")).toBe(false);
    expect(isImportId("a".repeat(65))).toBe(false);
    expect(isImportId("a".repeat(64))).toBe(true);
    expect(isImportId(42)).toBe(false);
  });
});
