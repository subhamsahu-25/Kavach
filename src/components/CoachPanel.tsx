import { Coach, Lang } from "@/lib/coach";
import { RiskLevel } from "@/lib/risk";
import { MutedIcon, VolumeIcon } from "./icons";

interface CoachPanelProps {
  coach: Coach | null;
  level: RiskLevel;
  language: Lang;
  muted: boolean;
  onToggleMute: () => void;
  onSpeak: () => void;
}

const LABEL: Record<RiskLevel, { en: string; hi: string }> = {
  safe: { en: "Early caution", hi: "शुरुआती सावधानी" },
  suspicious: { en: "Verify before you decide", hi: "फैसले से पहले जांचें" },
  high: { en: "Say this now", hi: "अभी यह कहें" },
};

const TONE: Record<RiskLevel, string> = {
  safe: "bg-navy text-slip",
  suspicious: "bg-amber text-white",
  high: "bg-red text-white",
};

export function CoachPanel({ coach, level, language, muted, onToggleMute, onSpeak }: CoachPanelProps) {
  if (!coach) {
    return (
      <section className="border-t border-dashed border-line-strong px-5 pb-4 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="mono-label text-carbon">{language === "hi" ? "कोच" : "Coach"}</span>
          <span className="mono text-[11px] uppercase tracking-[0.08em] text-carbon">
            {language === "hi" ? "तैयार" : "Standing by"}
          </span>
        </div>
        <p className="mt-2 text-sm leading-6 text-carbon">
          {language === "hi"
            ? "अभी कोई जाना-पहचाना धोखे का पैटर्न नहीं मिला। सुनते रहें।"
            : "No known manipulation pattern yet. Keep listening."}
        </p>
      </section>
    );
  }

  const label = LABEL[level][language];

  return (
    <section
      className={`p-5 ${TONE[level]}`}
      aria-label={language === "hi" ? "कोच सलाह" : "Coach advice"}
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-4">
        <span className="mono text-[11px] font-semibold uppercase tracking-[0.1em]">{label}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSpeak}
            className="inline-flex h-8 w-8 items-center justify-center border border-white/45 transition-colors hover:bg-white hover:text-ink focus-visible:outline-white"
            aria-label="Read the warning aloud"
            title="Read the warning aloud"
          >
            <VolumeIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex h-8 w-8 items-center justify-center border border-white/45 transition-colors hover:bg-white hover:text-ink focus-visible:outline-white"
            aria-label={muted ? "Unmute the coach" : "Mute the coach"}
            title={muted ? "Unmute the coach" : "Mute the coach"}
          >
            {muted ? <MutedIcon className="h-4 w-4" /> : <VolumeIcon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <p className="display mt-3 text-[24px] leading-[1.12] sm:text-[26px]">{coach.speak}</p>

      <p className="mt-4 border-t border-white/25 pt-3 text-xs leading-5">
        {language === "hi"
          ? "यह सलाह है, कानूनी फैसला नहीं। आधिकारिक नंबर पर खुद जांच करें।"
          : "Guidance, not a legal verdict. Verify any demand on an official number."}
      </p>
    </section>
  );
}
