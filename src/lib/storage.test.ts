import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { clearSessions, deleteSession, loadSessions, saveSession } from "./storage";

class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
}

function line(id: string, at: number, text: string) {
  return { id, at, text, matches: [] as never[] };
}

const review = {
  verdict: "high" as const,
  summary: "Fake bank officer asks for an OTP.",
  tactics: [{ name: "OTP demand", evidence: "share the six digit code" }],
  advice: "Hang up and call the bank.",
};

describe("session history", () => {
  beforeEach(() => {
    (globalThis as { window?: unknown }).window = { localStorage: new MemoryStorage() };
  });

  afterEach(() => {
    delete (globalThis as { window?: unknown }).window;
  });

  it("saves and loads a live call with its review", () => {
    const ok = saveSession({
      id: "call-1",
      language: "en",
      lines: [line("a", 0, "Share the six digit code we sent you.")],
      startedAt: 1000,
      endedAt: 61000,
      score: 50,
      level: "high",
      review,
    });
    expect(ok).toBe(true);

    const sessions = loadSessions();
    expect(sessions).toHaveLength(1);
    expect(sessions[0].id).toBe("call-1");
    expect(sessions[0].score).toBe(50);
    expect(sessions[0].review?.verdict).toBe("high");
    expect(sessions[0].lines[0].text).toContain("six digit");
  });

  it("updates the same call when the review arrives and keeps the saved time", () => {
    saveSession({
      id: "call-1",
      language: "en",
      lines: [line("a", 0, "Share the six digit code we sent you.")],
      startedAt: 1000,
      endedAt: 61000,
      score: 22,
      level: "safe",
      review: null,
    });
    const savedAt = loadSessions()[0].savedAt;

    saveSession({
      id: "call-1",
      language: "en",
      lines: [line("a", 0, "Share the six digit code we sent you.")],
      startedAt: 1000,
      endedAt: 61000,
      score: 50,
      level: "high",
      review,
    });

    const sessions = loadSessions();
    expect(sessions).toHaveLength(1);
    expect(sessions[0].score).toBe(50);
    expect(sessions[0].level).toBe("high");
    expect(sessions[0].savedAt).toBe(savedAt);
  });

  it("lists newest calls first", () => {
    const base = {
      language: "en" as const,
      lines: [line("a", 0, "Some words.")],
      startedAt: 0,
      score: 10,
      level: "safe" as const,
      review: null,
    };
    saveSession({ ...base, id: "older", endedAt: 2000 });
    saveSession({ ...base, id: "newer", endedAt: 9000 });

    expect(loadSessions().map((session) => session.id)).toEqual(["newer", "older"]);
  });

  it("deletes one call and then everything", () => {
    const base = {
      language: "en" as const,
      lines: [line("a", 0, "Some words.")],
      startedAt: 0,
      endedAt: 5000,
      score: 10,
      level: "safe" as const,
      review: null,
    };
    saveSession({ ...base, id: "one" });
    saveSession({ ...base, id: "two" });

    deleteSession("one");
    expect(loadSessions().map((session) => session.id)).toEqual(["two"]);

    clearSessions();
    expect(loadSessions()).toHaveLength(0);
  });

  it("ignores a corrupted stored payload", () => {
    (globalThis as unknown as { window: { localStorage: MemoryStorage } }).window.localStorage.setItem(
      "kavach.history.v3",
      "not json",
    );
    expect(loadSessions()).toEqual([]);
  });
});
