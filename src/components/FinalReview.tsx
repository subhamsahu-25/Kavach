import { Lang } from "@/lib/coach";
import { Review } from "@/lib/review";

interface FinalReviewProps {
  review: Review | null;
  state: "idle" | "loading" | "done" | "failed";
  language: Lang;
}

const VERDICT: Record<Review["verdict"], { en: string; hi: string; tone: string }> = {
  safe: { en: "No pressure pattern", hi: "दबाव का पैटर्न नहीं", tone: "text-navy" },
  suspicious: { en: "Suspicious", hi: "संदिग्ध", tone: "text-amber" },
  high: { en: "High risk", hi: "उच्च जोखिम", tone: "text-red" },
};

export function FinalReview({ review, state, language }: FinalReviewProps) {
  if (state === "idle") return null;

  return (
    <section
      className="border-t border-dashed border-line-strong px-5 py-4"
      aria-label={language === "hi" ? "अंतिम समीक्षा" : "Final review"}
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="mono-label text-carbon">{language === "hi" ? "अंतिम समीक्षा" : "Final review"}</span>
        <span className="mono text-[10px] uppercase tracking-[0.08em] text-carbon">Gemini</span>
      </div>

      {state === "loading" ? (
        <p className="mt-2 animate-pulse text-sm leading-6 text-carbon">
          {language === "hi" ? "पूरी कॉल का मतलब पढ़ा जा रहा है…" : "Reading the whole call for meaning, not just words…"}
        </p>
      ) : null}

      {state === "failed" ? (
        <p className="mt-2 text-sm leading-6 text-carbon">
          {language === "hi"
            ? "समीक्षा उपलब्ध नहीं। ऊपर का स्कोर ही मान्य है।"
            : "Review unavailable. The score above still stands."}
        </p>
      ) : null}

      {state === "done" && review ? (
        <>
          <p className={`mono mt-2 text-[11px] font-semibold uppercase tracking-[0.1em] ${VERDICT[review.verdict].tone}`}>
            {VERDICT[review.verdict][language]}
          </p>
          <p className="mt-1 text-[15px] leading-6">{review.summary}</p>

          {review.tactics.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {review.tactics.map((tactic) => (
                <li key={tactic.name} className="text-sm leading-5">
                  <span className="font-semibold">{tactic.name}</span>
                  {tactic.evidence ? <span className="text-carbon"> — “{tactic.evidence}”</span> : null}
                </li>
              ))}
            </ul>
          ) : null}

          <p className="mt-3 border-t border-dotted border-line-strong pt-3 text-sm leading-6">
            <span className="mono mr-2 inline-block text-[10px] uppercase tracking-[0.08em] text-carbon">
              {language === "hi" ? "अगला कदम" : "Next step"}
            </span>
            {review.advice}
          </p>
        </>
      ) : null}

      <p className="mono mt-3 text-[10px] uppercase tracking-[0.08em] text-carbon">
        {language === "hi"
          ? "समीक्षा के लिए टेक्स्ट Gemini को भेजा गया · ऑडियो कभी सेव नहीं होता"
          : "Transcript text sent to Gemini for this review · No audio ever stored"}
      </p>
    </section>
  );
}
