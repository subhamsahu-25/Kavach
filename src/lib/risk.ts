import { TacticId, TacticMatch, uniqueTactics } from "./tactics";

export type RiskLevel = "safe" | "suspicious" | "high";

export interface RiskResult {
  score: number;
  level: RiskLevel;
  reasons: string[];
  tactics: TacticMatch[];
}

interface Combo {
  needs: TacticId[];
  bonus: number;
}

const COMBOS: Combo[] = [
  { needs: ["authority", "threat", "payment"], bonus: 15 },
  { needs: ["otp", "payment"], bonus: 10 },
  { needs: ["secrecy", "isolation"], bonus: 10 },
  { needs: ["remote_access", "payment"], bonus: 12 },
  { needs: ["remote_access", "otp"], bonus: 12 },
];

const HIGH_FLOOR: TacticId[] = ["otp", "remote_access"];
const SUSPICIOUS_FLOOR: TacticId[] = ["threat", "payment"];

export function riskLevel(score: number): RiskLevel {
  if (score >= 50) return "high";
  if (score >= 25) return "suspicious";
  return "safe";
}

const VERDICT_SCORE: Record<RiskLevel, number> = { safe: 0, suspicious: 50, high: 100 };

export function finalRiskScore(localScore: number, verdict: RiskLevel): number {
  const blended = (localScore + VERDICT_SCORE[verdict]) / 2;
  return Math.min(100, Math.max(0, Math.round(blended)));
}

export function scoreRisk(matches: TacticMatch[]): RiskResult {
  const tactics = uniqueTactics(matches);
  const base = Math.min(
    80,
    tactics.reduce((total, match) => total + match.weight, 0),
  );

  const present = new Set(tactics.map((match) => match.id));
  const bonus = COMBOS.reduce((total, combo) => {
    return combo.needs.every((id) => present.has(id)) ? total + combo.bonus : total;
  }, 0);

  const floor = HIGH_FLOOR.some((id) => present.has(id))
    ? 50
    : SUSPICIOUS_FLOOR.some((id) => present.has(id))
      ? 25
      : 0;
  const score = Math.min(100, Math.max(floor, base + Math.min(20, bonus)));

  return {
    score,
    level: riskLevel(score),
    reasons: tactics.slice(0, 3).map((match) => `${match.label}: “${match.text}”`),
    tactics,
  };
}
