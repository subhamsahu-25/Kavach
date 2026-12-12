"use client";

import { useState } from "react";
import { Lang } from "@/lib/coach";
import { downloadFile } from "@/lib/download";
import { formatClock, riskTone } from "@/lib/format";
import { StoredSession } from "@/lib/storage";

interface CallHistoryProps {
  sessions: StoredSession[];
  language: Lang;
  onDelete: (id: string) => void;
  onDeleteAll: () => void;
}

function transcriptFile(session: StoredSession): string {
  const review = session.review
    ? `${session.review.verdict} — ${session.review.summary}\nAdvice: ${session.review.advice}`
    : "No Gemini review";
  return [
    "Kavach call transcript",
    `Saved: ${new Date(session.endedAt).toLocaleString()}`,
    `Duration: ${formatClock(Math.floor((session.endedAt - session.startedAt) / 1000))} · ${
      session.language === "hi" ? "Hindi" : "English"
    }`,
    `Risk: ${session.score}/100 (${session.level})`,
    `Gemini: ${review}`,
    "",
    "Lines",
    ...session.lines.map((line) => `${formatClock(line.at)}  ${line.text}`),
    "",
    "Audio was never stored. Guidance, not a legal verdict.",
  ].join("\n");
}

export function CallHistory({ sessions, language, onDelete, onDeleteAll }: CallHistoryProps) {
  const [openId, setOpenId] = useState<string | null>(null);

  if (sessions.length === 0) {
    return (
      <p className="mt-3 max-w-xl text-sm leading-6 text-carbon">
        {language === "hi"
          ? "अभी कोई लाइव कॉल सेव नहीं हुई। सैंपल कॉल यहाँ नहीं आती।"
          : "No live calls saved yet. Sample calls are not kept here."}
      </p>
    );
  }

  return (
    <section className="mt-3 max-w-2xl border-t border-line-strong" aria-label="Call history">
      <ol>
        {sessions.map((session) => {
          const tone = riskTone(session.level, language);
          const open = openId === session.id;
          const when = new Date(session.endedAt).toLocaleString(undefined, {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          });
          return (
            <li key={session.id} className="border-b border-dotted border-line-strong py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span className="mono text-[11px] uppercase tracking-[0.08em] text-carbon">
                  {when} · {formatClock(Math.floor((session.endedAt - session.startedAt) / 1000))} ·{" "}
                  {session.language === "hi" ? "हिंदी" : "English"}
                </span>
                <span className={`mono text-[11px] font-semibold uppercase tracking-[0.08em] ${tone.text}`}>
                  {tone.label}
                </span>
              </div>

              <div className="mt-2 flex items-baseline gap-2">
                <span className={`mono text-[30px] leading-none tabular-nums ${tone.text}`}>{session.score}</span>
                <span className="mono text-[11px] text-carbon">/ 100</span>
              </div>

              {session.review ? (
                <div className="mt-2">
                  <p className="text-[15px] leading-6">{session.review.summary}</p>
                  {session.review.tactics.length > 0 ? (
                    <ul className="mt-2 space-y-1">
                      {session.review.tactics.map((tactic) => (
                        <li key={tactic.name} className="text-[14px] leading-5">
                          <span className="font-semibold">{tactic.name}</span>
                          {tactic.evidence ? <span className="text-carbon"> — “{tactic.evidence}”</span> : null}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {session.review.advice ? (
                    <p className="mt-2 text-[14px] leading-5">
                      <span className="mono mr-2 inline-block text-[10px] uppercase tracking-[0.08em] text-carbon">
                        {language === "hi" ? "अगला कदम" : "Next step"}
                      </span>
                      {session.review.advice}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="mt-2 text-[13px] leading-5 text-carbon">
                  {language === "hi" ? "इस कॉल की जेमिनी समीक्षा नहीं है।" : "No Gemini review for this call."}
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-5 text-[13px] font-medium">
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : session.id)}
                  aria-expanded={open}
                  className="underline decoration-line-strong underline-offset-4 hover:decoration-red"
                >
                  {open
                    ? language === "hi"
                      ? "ट्रांसक्रिप्ट छिपाएं"
                      : "Hide transcript"
                    : language === "hi"
                      ? `ट्रांसक्रिप्ट (${session.lines.length} पंक्तियाँ)`
                      : `Transcript (${session.lines.length} lines)`}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      `kavach-call-${new Date(session.endedAt).toISOString().slice(0, 16).replaceAll(":", "-")}.txt`,
                      transcriptFile(session),
                      "text/plain;charset=utf-8",
                    )
                  }
                  className="underline decoration-line-strong underline-offset-4 hover:decoration-red"
                >
                  {language === "hi" ? "ट्रांसक्रिप्ट फ़ाइल डाउनलोड करें" : "Download transcript"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const ok = window.confirm(
                      language === "hi" ? "यह कॉल हिस्ट्री से हटाएं?" : "Delete this call from history?",
                    );
                    if (ok) onDelete(session.id);
                  }}
                  className="text-red underline decoration-red/40 underline-offset-4"
                >
                  {language === "hi" ? "हटाएं" : "Delete"}
                </button>
              </div>

              {open ? (
                <ul className="mt-3 border-t border-dotted border-line-strong pt-2">
                  {session.lines.map((line) => (
                    <li
                      key={line.id}
                      className="grid grid-cols-[52px_minmax(0,1fr)] gap-3 py-1.5 text-[15px] leading-6"
                    >
                      <span className="mono pt-0.5 text-[11px] text-carbon">{formatClock(line.at)}</span>
                      <span>{line.text}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ol>

      <div className="py-3 text-right">
        <button
          type="button"
          onClick={() => {
            const ok = window.confirm(
              language === "hi" ? "इस अकाउंट की सारी सेव कॉल हटाएं?" : "Delete all saved calls for this account?",
            );
            if (ok) onDeleteAll();
          }}
          className="mono text-[10px] uppercase tracking-[0.08em] text-carbon underline decoration-line-strong underline-offset-4 hover:text-red"
        >
          {language === "hi" ? "पूरी हिस्ट्री हटाएं" : "Delete all history"}
        </button>
      </div>
    </section>
  );
}
