import { describe, expect, it } from "vitest";
import { buildCoach } from "./coach";
import { scoreRisk } from "./risk";
import { detectTactics } from "./tactics";

describe("buildCoach", () => {
  it("returns English advice for an OTP request", () => {
    const matches = detectTactics("Share the OTP and transfer money.");
    const coach = buildCoach(matches, "en", scoreRisk(matches).level);
    expect(coach).not.toBeNull();
    expect(coach!.headline).toMatch(/scam/i);
    expect(coach!.lines.some((line) => line.toLowerCase().includes("otp"))).toBe(true);
  });

  it("treats a lone OTP request as a scam script", () => {
    const matches = detectTactics("Share the OTP.");
    const risk = scoreRisk(matches);
    const coach = buildCoach(matches, "en", risk.level);
    expect(risk.level).toBe("high");
    expect(coach!.headline).toMatch(/scam/i);
  });

  it("returns Hindi advice for a Hindi OTP request", () => {
    const matches = detectTactics("ओटीपी बताइए और रुपये ट्रांसफर कीजिए।");
    const coach = buildCoach(matches, "hi", scoreRisk(matches).level);
    expect(coach).not.toBeNull();
    expect(coach!.lines.some((line) => line.includes("ओटीपी"))).toBe(true);
  });

  it("uses a soft headline for early low-risk flags", () => {
    const matches = detectTactics("This is CBI cyber cell.");
    const coach = buildCoach(matches, "en", scoreRisk(matches).level);
    expect(coach!.headline).toContain("Early warning");
  });

  it("uses a softer core line for early warnings", () => {
    const matches = detectTactics("This is CBI cyber cell.");
    const coach = buildCoach(matches, "en", "safe");
    expect(coach!.lines[0]).toContain("Pause");
    expect(coach!.speak).not.toContain("OTP");
  });

  it("returns null when nothing is flagged", () => {
    expect(buildCoach([], "en", "safe")).toBeNull();
  });

  it("keeps the list short and free of duplicates", () => {
    const matches = detectTactics(
      "CBI arrest warrant, do not tell your family, share the OTP and transfer money.",
    );
    const coach = buildCoach(matches, "en", scoreRisk(matches).level);
    expect(coach!.headline).toContain("scam");
    expect(coach!.lines.length).toBeLessThanOrEqual(4);
    expect(new Set(coach!.lines).size).toBe(coach!.lines.length);
  });
});
