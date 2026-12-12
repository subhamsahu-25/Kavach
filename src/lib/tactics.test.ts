import { describe, expect, it } from "vitest";
import { detectTactics } from "./tactics";

describe("detectTactics", () => {
  it("flags an English digital arrest script", () => {
    const text =
      "This is Inspector Verma from the CBI. Share the OTP and transfer 45000 rupees.";
    const ids = detectTactics(text).map((match) => match.id);
    expect(ids).toContain("authority");
    expect(ids).toContain("otp");
    expect(ids).toContain("payment");
  });

  it("flags a Hindi OTP and transfer line", () => {
    const text = "नाम साफ करने के लिए ओटीपी बताइए और 45,000 रुपये ट्रांसफर कीजिए।";
    const ids = detectTactics(text).map((match) => match.id);
    expect(ids).toContain("otp");
    expect(ids).toContain("payment");
  });

  it("flags secrecy and isolation together", () => {
    const text = "Do not tell your family about this call. This is confidential.";
    const ids = detectTactics(text).map((match) => match.id);
    expect(ids).toContain("secrecy");
    expect(ids).toContain("isolation");
  });

  it("does not flag a normal bill reminder as an OTP or payment scam", () => {
    const text = "Your electricity bill is due tomorrow. Please pay online.";
    const ids = detectTactics(text).map((match) => match.id);
    expect(ids).not.toContain("otp");
    expect(ids).not.toContain("payment");
  });

  it("returns spans that point at the matched text", () => {
    const text = "Share the OTP now.";
    const matches = detectTactics(text);
    expect(matches.length).toBeGreaterThan(0);
    for (const match of matches) {
      expect(text.slice(match.start, match.end)).toBe(match.text);
    }
  });

  it("flags every landing-page cue with its tactic", () => {
    const cues: [string, string][] = [
      ["Share the code you just received.", "otp"],
      ["Transfer the money to clear your name.", "payment"],
      ["Install AnyDesk and share your screen.", "remote_access"],
      ["A warrant is out for your arrest.", "threat"],
      ["This is the CBI cyber cell.", "authority"],
      ["Do not tell anyone about this call.", "secrecy"],
      ["Are you alone? Do not involve family.", "isolation"],
      ["This is your last warning.", "urgency"],
      ["Your account will freeze today.", "kyc"],
      ["A parcel with drugs was caught.", "courier"],
      ["You won a lottery you never entered.", "prize"],
      ["Verify your identity right now.", "verification"],
    ];
    for (const [text, id] of cues) {
      expect(detectTactics(text).map((match) => match.id), text).toContain(id);
    }
  });

  it("ignores words that merely contain a marker", () => {
    const ids = detectTactics(
      "The secretary Abhishek met the skycolor team at Upinder's office. It is notpossible.",
    ).map((match) => match.id);
    expect(ids).not.toContain("secrecy");
    expect(ids).not.toContain("urgency");
    expect(ids).not.toContain("kyc");
    expect(ids).not.toContain("payment");
    expect(ids).not.toContain("otp");
  });
});
