import { describe, expect, it } from "vitest";
import { scoreRisk, RiskLevel } from "./risk";
import { detectTactics } from "./tactics";

interface Script {
  text: string;
  level: RiskLevel;
  ids: string[];
}

const ENGLISH: Script[] = [
  { text: "Share the OTP and transfer 45,000 rupees.", level: "high", ids: ["otp", "payment"] },
  { text: "Install AnyDesk and share your screen.", level: "high", ids: ["remote_access"] },
  {
    text: "This is the CBI cyber cell. A warrant is out for your arrest.",
    level: "suspicious",
    ids: ["authority", "threat"],
  },
  {
    text: "Do not tell your family. Stay alone on this call.",
    level: "suspicious",
    ids: ["secrecy", "isolation"],
  },
  {
    text: "Your electricity bill is due tomorrow. Please pay online.",
    level: "safe",
    ids: [],
  },
];

const HINDI: Script[] = [
  {
    text: "ओटीपी बताइए और 45,000 रुपये ट्रांसफर कीजिए।",
    level: "high",
    ids: ["otp", "payment"],
  },
  {
    text: "सीबीआई से बोल रहा हूं, गिरफ्तारी का वारंट है।",
    level: "suspicious",
    ids: ["authority", "threat"],
  },
  {
    text: "अपने परिवार को मत बताइए और अकेले रहिए।",
    level: "suspicious",
    ids: ["secrecy", "isolation"],
  },
  { text: "कल बिजली बिल जमा करना है।", level: "safe", ids: [] },
  { text: "मैं शाम को घर आऊंगा।", level: "safe", ids: [] },
];

function run(scripts: Script[]) {
  for (const script of scripts) {
    const matches = detectTactics(script.text);
    const ids = matches.map((match) => match.id);
    const risk = scoreRisk(matches);
    expect(risk.level, script.text).toBe(script.level);
    for (const id of script.ids) expect(ids, script.text).toContain(id);
  }
}

describe("scripted calls", () => {
  it("scores five English sample calls", () => run(ENGLISH));
  it("scores five Hindi sample calls", () => run(HINDI));
});
