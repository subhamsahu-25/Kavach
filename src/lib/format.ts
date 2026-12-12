import { RiskLevel } from "./risk";

export function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(safe / 60)).padStart(2, "0");
  const ss = String(safe % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export function sessionRef(at: string | number): string {
  const date = new Date(at);
  const stamp = Number.isNaN(date.getTime()) ? new Date() : date;
  const day = stamp.toISOString().slice(0, 10).replaceAll("-", "");
  const tail = Math.floor(stamp.getTime() / 1000)
    .toString(36)
    .toUpperCase()
    .slice(-4)
    .padStart(4, "0");
  return `KV-${day}-${tail}`;
}

export interface RiskTone {
  label: string;
  text: string;
  bar: string;
  dot: string;
}

export function riskTone(level: RiskLevel, lang: "en" | "hi" = "en"): RiskTone {
  if (level === "high") {
    return {
      label: lang === "hi" ? "उच्च जोखिम" : "High risk",
      text: "text-red",
      bar: "bg-red",
      dot: "bg-red",
    };
  }
  if (level === "suspicious") {
    return {
      label: lang === "hi" ? "संदिग्ध" : "Suspicious",
      text: "text-amber",
      bar: "bg-amber",
      dot: "bg-amber",
    };
  }
  return {
    label: lang === "hi" ? "अभी कोई आरोप नहीं" : "No charge yet",
    text: "text-safe",
    bar: "bg-safe",
    dot: "bg-safe",
  };
}
