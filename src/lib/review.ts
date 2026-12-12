import { RiskLevel } from "./risk";

export interface Review {
  verdict: RiskLevel;
  summary: string;
  tactics: { name: string; evidence: string }[];
  advice: string;
}
