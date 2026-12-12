import { Lang } from "@/lib/coach";
import { riskTone } from "@/lib/format";
import { RiskLevel } from "@/lib/risk";

interface RiskMeterProps {
  score: number;
  level: RiskLevel;
  language: Lang;
}

const STATE: Record<RiskLevel, { en: string; hi: string }> = {
  safe: { en: "Monitoring", hi: "निगरानी" },
  suspicious: { en: "On hold", hi: "होल्ड पर" },
  high: { en: "Declined", hi: "अस्वीकृत" },
};

export function RiskMeter({ score, level, language }: RiskMeterProps) {
  const tone = riskTone(level, language);
  const title = language === "hi" ? "जोखिम कुल" : "Risk total";
  const state = STATE[level][language];
  const aria =
    language === "hi"
      ? `धोखे का जोखिम स्कोर: 100 में से ${score}, ${tone.label}`
      : `Manipulation risk score: ${score} out of 100, ${tone.label.toLowerCase()}`;
  const filled = Math.round(score / 5);

  return (
    <section aria-label={aria}>
      <div className="flex items-center justify-between gap-3">
        <span className="mono-label text-[14px] text-carbon">{title}</span>
        {level === "safe" ? (
          <span className="mono text-[11px] font-semibold uppercase tracking-[0.08em] text-safe">{state}</span>
        ) : (
          <span
            key={level}
            className={`stamp stamp-land px-2.5 py-1 text-[15px] ${
              level === "suspicious" ? "border-amber text-amber" : ""
            }`}
          >
            {state}
          </span>
        )}
      </div>

      <div className="mt-2 flex items-baseline gap-2">
        <span className="mono text-[64px] font-medium leading-[0.85] tracking-[-0.05em]">{score}</span>
        <span className="mono text-xs text-carbon">/ 100</span>
      </div>

      <div className="mt-4 flex gap-[3px]" aria-hidden="true">
        {Array.from({ length: 20 }).map((_, index) => (
          <span
            key={index}
            className={`h-3.5 flex-1 border ${
              index < filled ? `border-transparent ${tone.bar}` : "border-line-strong bg-transparent"
            }`}
          />
        ))}
      </div>
      <div className="mono mt-1.5 flex justify-between text-[11px] text-carbon">
        <span>0</span>
        <span>25</span>
        <span>40</span>
        <span>100</span>
      </div>
    </section>
  );
}
