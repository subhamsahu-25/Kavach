"use client";

import { Fragment, ReactNode, useEffect, useRef } from "react";
import { Lang } from "@/lib/coach";
import { TranscriptLine } from "@/lib/evidence";
import { formatClock } from "@/lib/format";
import { TacticMatch } from "@/lib/tactics";

interface TranscriptViewProps {
  lines: TranscriptLine[];
  interim: string;
  language: Lang;
  active: boolean;
  reveal?: { id: string; chars: number } | null;
}

function highlighted(text: string, matches: TacticMatch[]): ReactNode {
  if (matches.length === 0) return text;

  const parts: ReactNode[] = [];
  let cursor = 0;
  let lastEnd = 0;

  const sorted = [...matches].sort((a, b) => a.start - b.start || b.end - a.end);

  for (const match of sorted) {
    if (match.start < lastEnd) continue;
    if (match.start > cursor) parts.push(text.slice(cursor, match.start));
    parts.push(
      <mark
        key={`${match.id}-${match.start}-${match.end}`}
        title={`${match.label}: ${match.why}`}
        className="bg-transparent font-semibold text-ink underline decoration-red decoration-2 underline-offset-[3px]"
      >
        {text.slice(match.start, match.end)}
      </mark>,
    );
    cursor = match.end;
    lastEnd = match.end;
  }

  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts.map((part, index) => <Fragment key={index}>{part}</Fragment>);
}

export function TranscriptView({ lines, interim, language, active, reveal }: TranscriptViewProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [lines.length, interim, reveal]);

  const emptyCopy =
    language === "hi"
      ? "सुन रहे हैं। फोन स्पीकर पर रखें और कॉलर को बोलने दें।"
      : "Awaiting signal. Keep the phone on speaker.";

  return (
    <section className="flex min-h-0 flex-col">
      <div className="flex items-end justify-between gap-4 border-b-2 border-ink pb-2.5">
        <div>
          <h2 className="mono-label text-ink">{language === "hi" ? "कॉल लॉग" : "Call log"}</h2>
          <p className="mt-1 text-[13px] text-carbon">
            {language === "hi" ? "हिंदी + English code-mix" : "English + Hindi code-mix"}
          </p>
        </div>
        <span className="mono text-[11px] text-carbon">
          {lines.length}{" "}
          {language === "hi" ? (lines.length === 1 ? "पंक्ति" : "पंक्तियाँ") : lines.length === 1 ? "line" : "lines"}
        </span>
      </div>

      <div
        ref={scrollRef}
        className="max-h-[45vh] min-h-[200px] flex-1 overflow-y-auto lg:max-h-[58vh] lg:min-h-[460px]"
        aria-label="Call transcript"
      >
        {lines.length === 0 && !interim ? (
          <div className="flex h-full min-h-[200px] items-center justify-center px-4 py-10 text-center">
            <p className="display max-w-sm text-[22px] leading-snug text-carbon">{emptyCopy}</p>
          </div>
        ) : (
          <div>
            {lines.map((line) => {
              const typing = Boolean(
                active && reveal && reveal.id === line.id && reveal.chars < line.text.length,
              );
              const shown = typing && reveal ? reveal.chars : line.text.length;
              const text = line.text.slice(0, shown);
              const matches = line.matches.filter((match) => match.end <= shown);
              return (
                <article
                  key={line.id}
                  className="grid grid-cols-[52px_minmax(0,1fr)] gap-3 border-b border-dotted border-line-strong py-3.5"
                >
                  <span className="mono pt-0.5 text-[11px] text-carbon">{formatClock(line.at)}</span>
                  <p className="text-[15px] leading-6">
                    {highlighted(text, matches)}
                    {typing ? <span className="text-red">▍</span> : null}
                  </p>
                </article>
              );
            })}
            {active && interim ? (
              <article
                className="grid grid-cols-[52px_minmax(0,1fr)] gap-3 border-b border-dotted border-line-strong py-3.5"
                aria-live="polite"
              >
                <span className="mono pt-0.5 text-[11px] text-carbon">···</span>
                <p className="text-[15px] italic leading-6 text-carbon">{interim}</p>
              </article>
            ) : null}
          </div>
        )}
      </div>

      {!active ? (
        <p className="mt-3 border-t border-line pt-3 text-[11px] text-carbon">
          {language === "hi" ? "लॉग बंद। ऑडियो कभी सेव नहीं हुआ।" : "Log closed. Audio was never stored."}
        </p>
      ) : null}
    </section>
  );
}
