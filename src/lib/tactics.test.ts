import { describe, expect, it } from "vitest";
import { DEMO_LINES } from "./demo";
import { scoreRisk } from "./risk";
import { TACTIC_RULES, detectAcross, detectTactics, uniqueTactics } from "./tactics";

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
    expect(ids).not.toContain("authority");
    expect(ids).not.toContain("prize");
  });

  it("does not match short agency codes inside ordinary words", () => {
    const ids = detectTactics("The training on acid and lucid warranty terms was calm.").map(
      (match) => match.id,
    );
    expect(ids).not.toContain("authority");
    expect(ids).not.toContain("threat");
  });

  it("does not treat lowercase ed or bare pan as an agency or identity word", () => {
    const ids = detectTactics("Ed washed the pan after dinner.").map((match) => match.id);
    expect(ids).not.toContain("authority");
    expect(ids).not.toContain("kyc");
  });

  it("keeps the landing-page weights unchanged", () => {
    expect(TACTIC_RULES.map((rule) => [rule.id, rule.weight])).toEqual([
      ["otp", 22],
      ["payment", 20],
      ["remote_access", 20],
      ["threat", 16],
      ["authority", 14],
      ["secrecy", 14],
      ["isolation", 12],
      ["urgency", 10],
      ["courier", 8],
      ["kyc", 8],
      ["prize", 6],
      ["verification", 5],
    ]);
  });

  it("flags the expanded English vocabulary", () => {
    const cases: [string, string][] = [
      ["Read out the CVV on your card.", "otp"],
      ["Type the security code now.", "otp"],
      ["Your account is frozen until KYC is done.", "kyc"],
      ["This is a digital arrest notice from the CBI.", "threat"],
      ["Scan the QR code to get your refund.", "payment"],
      ["Download the APK and allow accessibility permission.", "remote_access"],
      ["Your lottery prize money is ready.", "prize"],
      ["Stay on the call and cooperate.", "isolation"],
      ["This is a confidential investigation.", "secrecy"],
      ["Guaranteed returns on your trading account.", "prize"],
      ["Press 1 to continue.", "urgency"],
      ["This is your final warning.", "urgency"],
      ["A shipment with contraband was caught.", "courier"],
      ["Share screen with me.", "remote_access"],
      ["Share your pan number with me.", "kyc"],
      ["An ed officer is on the line.", "authority"],
      ["The blocked account cannot receive money.", "kyc"],
    ];
    for (const [text, id] of cases) {
      expect(detectTactics(text).map((match) => match.id), text).toContain(id);
    }
  });

  it("flags the expanded Hindi vocabulary", () => {
    const cases: [string, string][] = [
      ["सीवीवी बताइए।", "otp"],
      ["आपका खाता फ्रीज हो जाएगा।", "kyc"],
      ["यह डिजिटल अरेस्ट है।", "threat"],
      ["क्यूआर कोड स्कैन कीजिए।", "payment"],
      ["स्क्रीन शेयर कीजिए।", "remote_access"],
      ["गारंटीड रिटर्न मिलेगा।", "prize"],
      ["कॉल मत काटिए।", "isolation"],
      ["किसी को मत बताइए।", "secrecy"],
      ["आखिरी मौका है।", "urgency"],
      ["ट्रैकिंग नंबर बताइए।", "courier"],
      ["सिम ब्लॉक हो जाएगा।", "kyc"],
      ["पैसे ट्रांसफर कीजिए।", "payment"],
    ];
    for (const [text, id] of cases) {
      expect(detectTactics(text).map((match) => match.id), text).toContain(id);
    }
  });

  it("scores a live call by the strongest phrase per tactic", () => {
    const text = "Your bank account is being used. Move the money to the safe account.";
    const matches = detectTactics(text);
    const payment = uniqueTactics(matches).find((match) => match.id === "payment");
    expect(payment?.weight).toBe(16);
    expect(scoreRisk(matches).level).toBe("suspicious");
  });

  it("keeps the landing hero demo at 100 and high", () => {
    for (const lang of ["en", "hi"] as const) {
      const risk = scoreRisk(DEMO_LINES[lang].flatMap((line) => detectTactics(line)));
      expect(risk.score, lang).toBe(100);
      expect(risk.level, lang).toBe("high");
    }
  });
});

describe("detectAcross", () => {
  it("recovers a phrase split across two committed lines", () => {
    const ids = detectAcross("Do not", "tell your family about this call.").map(
      (match) => match.id,
    );
    expect(ids).toContain("secrecy");
    expect(ids).toContain("isolation");
  });

  it("keeps every span inside the current line", () => {
    const text = "tell your family about this call.";
    for (const match of detectAcross("Do not", text)) {
      expect(match.start).toBeGreaterThanOrEqual(0);
      expect(match.end).toBeLessThanOrEqual(text.length);
      expect(match.end).toBeGreaterThan(match.start);
    }
  });

  it("does not duplicate matches already inside the current line", () => {
    const text = "Share the OTP now.";
    expect(detectAcross("Hello there.", text)).toHaveLength(detectTactics(text).length);
  });

  it("falls back to the single line when there is no history", () => {
    const text = "Share the OTP now.";
    expect(detectAcross("", text)).toEqual(detectTactics(text));
  });

  it("does not weld unrelated sentences into a false phrase", () => {
    const ids = detectAcross("The door is open.", "Tell me the balance.").map(
      (match) => match.id,
    );
    expect(ids).not.toContain("secrecy");
  });
});
