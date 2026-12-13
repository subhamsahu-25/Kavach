import { describe, expect, it } from "vitest";
import { buildEvidence, complaintText, TranscriptLine } from "./evidence";
import { detectTactics } from "./tactics";
import { scoreRisk } from "./risk";

const lines: TranscriptLine[] = [
  {
    id: "1",
    at: 2,
    text: "This is Inspector Verma from the CBI.",
    matches: detectTactics("This is Inspector Verma from the CBI."),
  },
  {
    id: "2",
    at: 8,
    text: "Share the OTP and transfer 45000 rupees.",
    matches: detectTactics("Share the OTP and transfer 45000 rupees."),
  },
];

const risk = scoreRisk(lines.flatMap((line) => line.matches));

const pack = buildEvidence({
  startedAt: Date.parse("2026-12-12T10:00:00Z"),
  endedAt: Date.parse("2026-12-12T10:01:20Z"),
  language: "en",
  source: "replay",
  callerNumber: "9999999999",
  lines,
  score: risk.score,
  level: risk.level,
});

describe("buildEvidence", () => {
  it("records that no audio was stored", () => {
    expect(pack.audioStored).toBe(false);
  });

  it("counts tactics and keeps the transcript", () => {
    expect(pack.tactics.find((tactic) => tactic.id === "otp")?.count).toBe(1);
    expect(pack.transcript).toHaveLength(2);
    expect(pack.transcript[1].flags).toContain("OTP request");
    expect(pack.durationSeconds).toBe(80);
  });

  it("builds a complaint with the key fields and no audio claim", () => {
    const complaint = complaintText(pack);
    expect(complaint).toContain("CYBER FRAUD COMPLAINT DRAFT");
    expect(complaint).toContain("9999999999");
    expect(complaint).toContain("cybercrime.gov.in");
    expect(complaint).toContain("1930");
    expect(complaint.toLowerCase()).toContain("did not store the call audio");
  });

  it("does not claim what the user did or shared", () => {
    const complaint = complaintText(pack);
    expect(complaint).not.toContain("I did not share");
    expect(complaint).toContain("whether you shared");
  });

  it("marks replay evidence as a synthetic demo", () => {
    expect(complaintText(pack)).toContain("SYNTHETIC DEMO CALL");
  });

  it("carries the transcript hash into the pack and the complaint", () => {
    const hashed = buildEvidence({
      startedAt: Date.parse("2026-12-12T10:00:00Z"),
      endedAt: Date.parse("2026-12-12T10:01:20Z"),
      language: "en",
      source: "live",
      callerNumber: "",
      lines,
      score: risk.score,
      level: risk.level,
      transcriptHash: "abc123",
    });
    expect(hashed.transcriptHash).toBe("abc123");
    expect(complaintText(hashed)).toContain("Transcript SHA-256: abc123");
    expect(JSON.parse(JSON.stringify(hashed)).transcriptHash).toBe("abc123");
  });
});
