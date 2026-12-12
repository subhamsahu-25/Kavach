import { describe, expect, it } from "vitest";
import {
  TEST_ACCOUNT_EMAIL,
  TEST_ACCOUNT_PASSWORD,
  isEmail,
  isTestAccount,
  normalizeEmail,
  passwordProblem,
  safeNextPath,
} from "./account";

describe("normalizeEmail", () => {
  it("trims and lowercases", () => {
    expect(normalizeEmail("  Ravi@Example.COM ")).toBe("ravi@example.com");
  });
});

describe("isEmail", () => {
  it("accepts a normal address", () => {
    expect(isEmail("ravi@example.com")).toBe(true);
  });

  it("rejects missing parts and spaces", () => {
    expect(isEmail("ravi@example")).toBe(false);
    expect(isEmail("ravi example.com")).toBe(false);
    expect(isEmail("@example.com")).toBe(false);
  });

  it("rejects overlong addresses", () => {
    const long = `${"a".repeat(250)}@x.com`;
    expect(isEmail(long)).toBe(false);
  });
});

describe("passwordProblem", () => {
  it("requires eight characters", () => {
    expect(passwordProblem("short")).toBe("Password must be at least 8 characters.");
  });

  it("caps length at 128", () => {
    expect(passwordProblem("a".repeat(129))).toBe("Password must be 128 characters or fewer.");
  });

  it("accepts a normal password", () => {
    expect(passwordProblem("correct horse")).toBeNull();
  });
});

describe("isTestAccount", () => {
  it("accepts only the published judge credentials", () => {
    expect(isTestAccount(TEST_ACCOUNT_EMAIL, TEST_ACCOUNT_PASSWORD)).toBe(true);
    expect(isTestAccount(TEST_ACCOUNT_EMAIL, "kavach@1234")).toBe(false);
    expect(isTestAccount("judge@example.com", TEST_ACCOUNT_PASSWORD)).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("keeps a local call path", () => {
    expect(safeNextPath("/call?mode=demo")).toBe("/call?mode=demo");
  });

  it("falls back when missing", () => {
    expect(safeNextPath(undefined)).toBe("/call");
    expect(safeNextPath("")).toBe("/call");
  });

  it("rejects other hosts and odd paths", () => {
    expect(safeNextPath("//evil.test/call")).toBe("/call");
    expect(safeNextPath("https://evil.test")).toBe("/call");
    expect(safeNextPath("/auth")).toBe("/call");
    expect(safeNextPath("/call\nnext")).toBe("/call");
  });
});
