import { describe, expect, it } from "vitest";
import { detectTactics } from "./tactics";
import { dossierCharges, dossierText, sha256Hex, transcriptHash, transcriptOf } from "./dossier";
import { StoredSession } from "./storage";

const session: StoredSession = {
  id: "call-1",
  savedAt: "2026-12-13T10:00:00.000Z",
  language: "en",
  startedAt: 1_000_000,
  endedAt: 1_060_000,
  score: 42,
  level: "high",
  lines: [
    {
      id: "a",
      at: 0,
      text: "Share the OTP you received.",
      matches: detectTactics("Share the OTP you received."),
    },
    {
      id: "b",
      at: 12,
      text: "Do not tell your family.",
      matches: detectTactics("Do not tell your family."),
    },
  ],
  review: {
    verdict: "high",
    summary: "OTP theft attempt.",
    tactics: [{ name: "OTP demand", evidence: "Share the OTP you received." }],
    advice: "Hang up.",
  },
};

describe("sha256Hex", () => {
  it("matches the known SHA-256 of abc", async () => {
    expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("hashes the joined transcript, so order matters", async () => {
    const forward = await transcriptHash(session.lines);
    const backward = await sha256Hex([...session.lines].reverse().map((line) => line.text).join("\n"));
    expect(forward).toHaveLength(64);
    expect(forward).not.toBe(backward);
    expect(await sha256Hex(transcriptOf(session.lines))).toBe(forward);
  });
});

describe("dossier", () => {
  it("lists unique charges from the saved lines", () => {
    const charges = dossierCharges(session);
    expect(charges.map((charge) => charge.id)).toContain("otp");
    expect(charges.map((charge) => charge.id)).toContain("secrecy");
  });

  it("writes the hash, charges, review and transcript into the file", async () => {
    const hash = await transcriptHash(session.lines);
    const text = dossierText(session, hash);
    expect(text).toContain("KAVACH CALL DOSSIER");
    expect(text).toContain(`Transcript SHA-256: ${hash}`);
    expect(text).toContain("OTP request");
    expect(text).toContain("OTP theft attempt.");
    expect(text).toContain("00:00  Share the OTP you received.");
  });
});
