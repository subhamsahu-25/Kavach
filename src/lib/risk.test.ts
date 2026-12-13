import { describe, expect, it } from "vitest";
import { finalRiskScore, riskLevel, scoreRisk } from "./risk";
import { detectTactics } from "./tactics";
import { DEMO_LINES } from "./demo";

function scoreText(text: string) {
  return scoreRisk(detectTactics(text));
}

describe("scoreRisk", () => {
  it("keeps a safe reminder in the safe band", () => {
    const result = scoreText("Your electricity bill is due tomorrow. Please pay online.");
    expect(result.level).toBe("safe");
    expect(result.score).toBeLessThan(25);
  });

  it("turns suspicious once authority and a threat appear", () => {
    const result = scoreText(
      "This is Inspector Verma from the CBI. A warrant has been issued for your arrest.",
    );
    expect(result.score).toBeGreaterThanOrEqual(25);
    expect(result.level).toBe("suspicious");
  });

  it("reaches high risk on the full replay script", () => {
    const result = scoreRisk(detectTactics(DEMO_LINES.en.join(" ")));
    expect(result.score).toBeGreaterThanOrEqual(80);
    expect(result.level).toBe("high");
  });

  it("treats a lone OTP request as high risk", () => {
    const result = scoreText("Share the OTP now.");
    expect(result.level).toBe("high");
    expect(result.score).toBeGreaterThanOrEqual(50);
  });

  it("treats a lone remote-access request as high risk", () => {
    const result = scoreText("Install AnyDesk and share your screen.");
    expect(result.level).toBe("high");
  });

  it("treats a lone arrest threat as at least suspicious", () => {
    const result = scoreText("A warrant has been issued for your arrest.");
    expect(result.level).not.toBe("safe");
  });

  it("adds a combo bonus for secrecy plus isolation", () => {
    const alone = scoreText("Do not tell anyone.");
    const together = scoreText("Do not tell anyone and do not involve your family.");
    expect(together.score).toBeGreaterThan(alone.score + 5);
  });

  it("never goes above 100", () => {
    const text = [
      "CBI police inspector, arrest warrant, do not tell your family, stay alone.",
      "Share the OTP, transfer rupees to account number, install AnyDesk, last warning.",
      "You won the lottery, complete KYC, parcel with drugs.",
    ].join(" ");
    const result = scoreRisk(detectTactics(text));
    expect(result.score).toBe(100);
    expect(result.level).toBe("high");
  });

  it("explains the top reasons with the matched phrase", () => {
    const result = scoreText("Share the OTP and transfer 5000 rupees.");
    expect(result.reasons.length).toBeGreaterThan(0);
    expect(result.reasons[0]).toContain("OTP");
  });
});

describe("riskLevel", () => {
  it("switches bands at 25 and 50", () => {
    expect(riskLevel(24)).toBe("safe");
    expect(riskLevel(25)).toBe("suspicious");
    expect(riskLevel(49)).toBe("suspicious");
    expect(riskLevel(50)).toBe("high");
    expect(riskLevel(100)).toBe("high");
  });
});

describe("finalRiskScore", () => {
  it("keeps an obvious scam at 100 when Gemini agrees", () => {
    expect(finalRiskScore(100, "high")).toBe(100);
  });

  it("raises a call the rules missed but Gemini flags high", () => {
    const score = finalRiskScore(0, "high");
    expect(score).toBeGreaterThanOrEqual(50);
    expect(riskLevel(score)).toBe("high");
  });

  it("lifts a Gemini suspicious call into the suspicious band", () => {
    const score = finalRiskScore(0, "suspicious");
    expect(riskLevel(score)).toBe("suspicious");
  });

  it("can clear a keyword false positive that Gemini calls safe", () => {
    const score = finalRiskScore(20, "safe");
    expect(score).toBeLessThan(25);
  });

  it("cannot clear strong keyword evidence with a safe verdict", () => {
    expect(riskLevel(finalRiskScore(100, "safe"))).toBe("high");
  });
});
