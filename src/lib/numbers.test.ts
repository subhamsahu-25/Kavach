import { describe, expect, it } from "vitest";
import { normalizeNumber, prettyNumber, reportsLabel } from "./numbers";

describe("normalizeNumber", () => {
  it("keeps digits only", () => {
    expect(normalizeNumber("+91 98765 43210")).toBe("919876543210");
    expect(normalizeNumber("(987) 654-3210")).toBe("9876543210");
  });

  it("rejects short and long values", () => {
    expect(normalizeNumber("12345")).toBeNull();
    expect(normalizeNumber("1234567890123456")).toBeNull();
    expect(normalizeNumber("no digits here")).toBeNull();
  });
});

describe("prettyNumber", () => {
  it("formats Indian numbers with the country code", () => {
    expect(prettyNumber("919876543210")).toBe("+91 98765 43210");
    expect(prettyNumber("9876543210")).toBe("+9876543210");
  });
});

describe("reportsLabel", () => {
  it("handles singular and plural", () => {
    expect(reportsLabel(1, "en")).toContain("once");
    expect(reportsLabel(12, "en")).toContain("12 times");
    expect(reportsLabel(1, "hi")).toContain("1 बार");
  });
});
