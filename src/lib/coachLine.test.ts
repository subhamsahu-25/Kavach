import { describe, expect, it } from "vitest";
import { clampCoachLine, COACH_LINE_MAX } from "./coachLine";

describe("clampCoachLine", () => {
  it("collapses whitespace and strips wrapping quotes", () => {
    expect(clampCoachLine('  "Do not share\n the OTP."  ')).toBe("Do not share the OTP.");
  });

  it("cuts a long line at a word boundary inside the limit", () => {
    const long =
      "Ask for the officer name first and then call the number printed on the official website yourself today";
    const line = clampCoachLine(long);
    expect(line.length).toBeLessThanOrEqual(COACH_LINE_MAX);
    expect(long.startsWith(line)).toBe(true);
    expect(line.endsWith(" ")).toBe(false);
  });

  it("keeps a short line unchanged", () => {
    expect(clampCoachLine("Hang up now.")).toBe("Hang up now.");
  });
});
