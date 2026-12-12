"use client";

import { useEffect, useRef, useState } from "react";
import { Lang } from "@/lib/coach";
import { prettyNumber } from "@/lib/numbers";

interface ReportedNumbersProps {
  language: Lang;
}

interface NumberRow {
  number: string;
  reports: number;
}

export function ReportedNumbers({ language }: ReportedNumbersProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<NumberRow[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "failed" | "expired">("idle");
  const [copied, setCopied] = useState("");
  const [fading, setFading] = useState(false);
  const [note, setNote] = useState("");
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setState("loading");
    const timer = setTimeout(() => {
      fetch(`/api/numbers/list${query ? `?q=${encodeURIComponent(query)}` : ""}`)
        .then((response) => {
          if (response.status === 401) return Promise.reject(new Error("expired"));
          return response.ok ? response.json() : Promise.reject(new Error("list failed"));
        })
        .then((data: { numbers?: NumberRow[] }) => {
          if (cancelled) return;
          setRows(Array.isArray(data.numbers) ? data.numbers : []);
          setState("ready");
        })
        .catch((error: unknown) => {
          if (!cancelled) setState(error instanceof Error && error.message === "expired" ? "expired" : "failed");
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query]);

  const copyNumber = async (digits: string) => {
    const value = prettyNumber(digits);
    try {
      await navigator.clipboard.writeText(value);
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      setFading(false);
      setCopied(digits);
      setNote(language === "hi" ? `${value} कॉपी हो गया।` : `${value} copied.`);
      fadeTimerRef.current = setTimeout(() => setFading(true), 1300);
      clearTimerRef.current = setTimeout(() => {
        setCopied("");
        setNote("");
        setFading(false);
      }, 1500);
    } catch {
      setCopied("");
      setNote(
        language === "hi" ? "कॉपी नहीं हो सका। नंबर खुद चुनकर कॉपी करें।" : "Could not copy. Select the number manually.",
      );
    }
  };

  const countLabel = (count: number) =>
    language === "hi"
      ? `${count} बार रिपोर्ट`
      : count === 1
        ? "Reported once"
        : `Reported ${count} times`;

  return (
    <section className="mt-4 max-w-xl" aria-label="Reported numbers">
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-expanded={open}
        className="mono border border-ink px-3 py-1.5 text-[11px] uppercase tracking-[0.1em] transition-colors hover:border-red hover:bg-red hover:text-white focus-visible:border-red focus-visible:bg-red focus-visible:text-white focus-visible:no-underline aria-expanded:border-red aria-expanded:bg-red aria-expanded:text-white"
      >
        {language === "hi" ? "रिपोर्ट किए नंबर" : "Reported numbers"}
      </button>

      {open ? (
        <div className="mt-3 border-t border-dotted border-line-strong pt-3">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            inputMode="numeric"
            placeholder={language === "hi" ? "नंबर खोजें" : "Search a number"}
            aria-label={language === "hi" ? "रिपोर्ट किए नंबर खोजें" : "Search reported numbers"}
            className="mono block w-full max-w-sm border border-line-strong bg-slip px-2 py-1.5 text-[13px]"
          />
          <p className="mt-1 text-[12px] leading-5 text-carbon">
            {language === "hi"
              ? "नंबर दबाकर कॉपी करें। गिनती उन अकाउंट्स की है जिन्होंने रिपोर्ट की।"
              : "Tap a number to copy it. The count is the accounts that reported it."}
          </p>

          {state === "expired" ? (
            <p className="mt-2 text-[13px] leading-5 text-red">
              {language === "hi" ? "सेशन खत्म हो गया। फिर से साइन इन करें।" : "Your session expired. Sign in again."}
            </p>
          ) : state === "failed" ? (
            <p className="mt-2 text-[13px] leading-5 text-red">
              {language === "hi" ? "नंबर सूची अभी ऑफ़लाइन है।" : "The number list is offline right now."}
            </p>
          ) : state === "loading" ? (
            <p className="mono mt-2 text-[12px] text-carbon">{language === "hi" ? "लोड हो रहा है…" : "Loading…"}</p>
          ) : rows.length === 0 ? (
            <p className="mt-2 text-[13px] leading-5 text-carbon">
              {query
                ? language === "hi"
                  ? "इस नंबर से कोई रिपोर्ट नहीं मिली।"
                  : "No reported number matches that."
                : language === "hi"
                  ? "अभी कोई नंबर रिपोर्ट नहीं हुआ।"
                  : "No reported numbers yet."}
            </p>
          ) : (
            <ul className="mt-2 border-t border-line">
              {rows.map((row) => (
                <li
                  key={row.number}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-dotted border-line-strong py-1.5"
                >
                  <button
                    type="button"
                    onClick={() => void copyNumber(row.number)}
                    aria-pressed={copied === row.number}
                    className={
                      copied === row.number
                        ? `mono -ml-2 border border-navy bg-navy px-2 py-1 text-[13px] text-white no-underline transition-opacity duration-200 ${
                            fading ? "opacity-0" : "opacity-100"
                          }`
                        : "mono -ml-2 border border-transparent px-2 py-1 text-[13px] underline decoration-line-strong underline-offset-4 transition-colors hover:border-red hover:bg-red hover:text-white hover:no-underline focus-visible:border-red focus-visible:bg-red focus-visible:text-white focus-visible:no-underline"
                    }
                  >
                    {prettyNumber(row.number)}
                  </button>
                  <span className="mono text-[11px] text-carbon">{countLabel(row.reports)}</span>
                </li>
              ))}
            </ul>
          )}
          {note ? <p className="mt-1 text-[12px] leading-5 text-carbon">{note}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
