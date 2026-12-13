import { describe, expect, it } from "vitest";
import { DOMAINS, EXAM } from "./config";

describe("EXAM.DOMAIN_WEIGHTS", () => {
  it("adds up to 100 percent", () => {
    const sum = DOMAINS.reduce((total, domain) => total + EXAM.DOMAIN_WEIGHTS[domain], 0);
    expect(sum).toBe(100);
  });
});
