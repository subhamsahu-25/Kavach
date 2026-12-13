"use client";

import { useEffect, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { EvidencePack } from "@/lib/evidence";
import { formatClock, sessionRef } from "@/lib/format";
import { Barcode } from "./Barcode";
import { CloseIcon, DownloadIcon } from "./icons";

interface EvidenceDialogProps {
  open: boolean;
  pack: EvidencePack | null;
  copied: boolean;
  callerNumber: string;
  slipLink: string;
  onCallerNumber: (value: string) => void;
  onClose: () => void;
  onCopy: () => void;
  onDownloadJson: () => void;
  onDownloadTxt: () => void;
}

export function EvidenceDialog({
  open,
  pack,
  copied,
  callerNumber,
  slipLink,
  onCallerNumber,
  onClose,
  onCopy,
  onDownloadJson,
  onDownloadTxt,
}: EvidenceDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";
    document.body.classList.add("kavach-dialog-open");
    const focusTimer = setTimeout(() => closeRef.current?.focus(), 0);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const root = dialogRef.current;
      if (!root) return;
      const focusable = Array.from(
        root.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((node) => node.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      document.body.classList.remove("kavach-dialog-open");
      restoreRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open || !pack) return null;

  const preview = pack.transcript.slice(0, 5);
  const remaining = pack.transcript.length - preview.length;
  const ref = sessionRef(pack.startedAt);
  const hindi = pack.language === "hi";
  const riskLabel = hindi
    ? pack.risk.level === "high"
      ? "उच्च जोखिम"
      : pack.risk.level === "suspicious"
        ? "संदिग्ध"
        : "अभी कोई आरोप नहीं"
    : pack.risk.level === "high"
      ? "High risk"
      : pack.risk.level === "suspicious"
        ? "Suspicious"
        : "No charge yet";
  const stampLabel = hindi
    ? pack.risk.level === "high"
      ? "अस्वीकृत"
      : pack.risk.level === "suspicious"
        ? "होल्ड पर"
        : "निगरानी"
    : pack.risk.level === "high"
      ? "Declined"
      : pack.risk.level === "suspicious"
        ? "On hold"
        : "Monitoring over";
  const stampTone =
    pack.risk.level === "high"
      ? "stamp stamp-land"
      : pack.risk.level === "suspicious"
        ? "stamp stamp-land border-amber text-amber"
        : "stamp stamp-land stamp-navy";
  const riskValue =
    pack.risk.level === "high" ? "text-red" : pack.risk.level === "suspicious" ? "text-amber" : "text-safe";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-navy/70 print:static print:block print:bg-transparent sm:items-center sm:p-6 sm:print:p-0"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <div
        ref={dialogRef}
        data-print-root
        role="dialog"
        aria-modal="true"
        aria-labelledby="evidence-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden border border-ink bg-sheet text-ink print:max-h-none print:max-w-none print:overflow-visible print:border-0"
      >
        <div className="flex items-center justify-between gap-4 bg-navy px-6 py-3 text-slip print:border-b-2 print:border-ink print:bg-white print:text-ink sm:px-10">
          <span className="mono text-[11px] font-semibold uppercase tracking-[0.16em]">
            Kavach · {hindi ? "मर्चेंट कॉपी" : "Merchant copy"}
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="-mr-1 p-1 text-slip/70 transition-colors hover:text-slip focus-visible:outline-slip print-hide print:text-ink"
            aria-label="Close evidence pack"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 print:overflow-visible sm:px-10 sm:py-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <h2 id="evidence-title" className="display text-[38px] leading-none sm:text-[44px]">
                Incident receipt
              </h2>
              <p className="mt-2 text-[13px] text-carbon">
                {hindi ? "केवल टेक्स्ट। ऑडियो कभी सेव नहीं हुआ।" : "Text only. Audio was never stored."}
              </p>
            </div>
            <span className={`${stampTone} mt-1 text-lg print:mt-0`}>{stampLabel}</span>
          </div>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-y-2 border-ink py-3">
            <dl className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-4">
              <div>
                <dt className="mono-label text-carbon">{hindi ? "अवधि" : "Duration"}</dt>
                <dd className="mono mt-1 text-sm">{formatClock(pack.durationSeconds)}</dd>
              </div>
              <div>
                <dt className="mono-label text-carbon">{hindi ? "जोखिम" : "Risk"}</dt>
                <dd className={`mono mt-1 text-sm font-semibold ${riskValue}`}>{pack.risk.score}/100</dd>
              </div>
              <div>
                <dt className="mono-label text-carbon">{hindi ? "आरोप" : "Charges"}</dt>
                <dd className="mono mt-1 text-sm">{pack.tactics.length}</dd>
              </div>
              <div>
                <dt className="mono-label text-carbon">{hindi ? "स्रोत" : "Source"}</dt>
                <dd className="mt-1 text-sm">{pack.source === "live" ? (hindi ? "लाइव कॉल" : "Live call") : hindi ? "सैंपल कॉल" : "Sample call"}</dd>
              </div>
            </dl>
            <Barcode value={ref} className="shrink-0" />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-carbon">
            <span className="mono">{riskLabel}</span>
            <span>{hindi ? "कानूनी फाइलिंग नहीं" : "Not a legal filing"}</span>
            <span>{pack.generatedAt.slice(0, 10)}</span>
          </div>

          {pack.transcriptHash ? (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-dotted border-line-strong py-4">
              <div className="min-w-0 flex-1">
                <span className="mono-label text-carbon">{hindi ? "ट्रांसक्रिप्ट SHA-256" : "Transcript SHA-256"}</span>
                <p className="mono mt-1 break-all text-[11px] leading-5">{pack.transcriptHash}</p>
                <p className="mt-1 text-[11px] leading-5 text-carbon">
                  {slipLink
                    ? hindi
                      ? "QR स्कैन करने पर यही रसीद खुलेगी। वहाँ से व्हाट्सऐप, ईमेल या पीडीएफ से आगे भेजें।"
                      : "Scan the QR to open this receipt, then pass it on by WhatsApp, email or PDF."
                    : hindi
                      ? "रसीद में ज़रा सा बदलाव होने पर हैश बदल जाएगा।"
                      : "Any change to this receipt changes the hash."}
                </p>
              </div>
              {slipLink ? (
                <QRCodeSVG
                  value={slipLink}
                  size={128}
                  bgColor="#ffffff"
                  fgColor="#151713"
                  level="L"
                  className="shrink-0"
                  role="img"
                  aria-label="Receipt link QR code"
                  title="Receipt link"
                />
              ) : (
                <span className="mono text-[10px] uppercase tracking-[0.08em] text-carbon">
                  {hindi ? "लिंक तैयार हो रहा है" : "Preparing the link"}
                </span>
              )}
            </div>
          ) : null}

          <div className="mt-6">
            <label htmlFor="caller-number" className="mono-label text-carbon">
              {hindi ? "कॉलर नंबर (वैकल्पिक)" : "Scam caller number (optional)"}
            </label>
            <input
              id="caller-number"
              value={callerNumber}
              onChange={(event) => onCallerNumber(event.target.value)}
              inputMode="tel"
              placeholder="+91 99999 99999"
              className="mono mt-1.5 w-full border-b border-dotted border-ink/50 bg-transparent py-2 text-sm placeholder:text-carbon/70 focus:border-solid focus:border-red focus-visible:outline-red"
            />
          </div>

          <div className="mt-6">
            <div className="flex items-baseline justify-between">
              <span className="mono-label text-carbon">{hindi ? "आरोप की सूची" : "Itemized charges"}</span>
              <span className="mono text-[11px] text-carbon">{pack.tactics.length}</span>
            </div>
            {pack.tactics.length ? (
              <ul className="mt-2">
                {pack.tactics.map((tactic) => (
                  <li key={tactic.id} className="flex items-baseline gap-3 border-t border-dotted border-line-strong py-2 text-sm">
                    <span>{tactic.label}</span>
                    <span className="leader" aria-hidden="true" />
                    <span className="mono text-[12px] text-red">{tactic.count}x</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm">{hindi ? "कोई नहीं" : "None"}</p>
            )}
          </div>

          <div className="mt-6 print-hide">
            <div className="flex items-baseline justify-between">
              <span className="mono-label text-carbon">{hindi ? "ट्रांसक्रिप्ट झलक" : "Transcript preview"}</span>
              <span className="mono text-[11px] text-carbon">{pack.transcript.length}</span>
            </div>
            <div className="mt-2 border-t border-ink">
              {preview.map((line) => (
                <div
                  key={line.id}
                  className="grid grid-cols-[44px_minmax(0,1fr)] gap-3 border-b border-dotted border-line-strong py-2.5"
                >
                  <span className="mono text-[11px] text-carbon">{line.at}</span>
                  <div>
                    <p className="text-sm leading-5">{line.text}</p>
                    {line.flags.length ? (
                      <p className="mono mt-1 text-[11px] uppercase tracking-[0.1em] text-red">{line.flags.join(" / ")}</p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
            {remaining > 0 ? (
              <p className="mono mt-2 text-xs text-carbon">
                + {remaining} more {remaining === 1 ? "line" : "lines"} in the download
              </p>
            ) : null}
          </div>

          <div className="mt-6 hidden print:block">
            <span className="mono-label text-carbon">Full transcript</span>
            <div className="mt-2 border-t border-ink">
              {pack.transcript.map((line) => (
                <div
                  key={`print-${line.id}`}
                  className="grid grid-cols-[44px_minmax(0,1fr)] gap-3 border-b border-dotted border-line-strong py-2"
                >
                  <span className="mono text-[11px] text-carbon">{line.at}</span>
                  <div>
                    <p className="text-sm leading-5">{line.text}</p>
                    {line.flags.length ? (
                      <p className="mono mt-1 text-[11px] uppercase tracking-[0.1em] text-red">{line.flags.join(" / ")}</p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-6 border-t border-ink pt-3 text-[11px] leading-5 text-carbon">
            {hindi
              ? "सिर्फ टेक्स्ट। कवच ऑडियो सेव नहीं करता। यह शिकायत ड्राफ्ट है, कानूनी फाइलिंग नहीं। cybercrime.gov.in पर दर्ज करें या 1930 पर कॉल करें।"
              : "Text only. Kavach never stores the call audio. The complaint is a draft, not a legal filing. File it at cybercrime.gov.in or call 1930."}
          </p>
        </div>

        <div className="border-t border-ink bg-sheet px-6 py-4 print-hide sm:px-10">
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={onDownloadTxt} className="btn-primary">
              <DownloadIcon />
              {hindi ? "शिकायत डाउनलोड करें" : "Download complaint"}
            </button>
            <button type="button" onClick={onDownloadJson} className="btn-secondary">
              <DownloadIcon />
              JSON
            </button>
            <button type="button" onClick={() => window.print()} className="btn-secondary">
              {hindi ? "प्रिंट / PDF" : "Print / PDF"}
            </button>
            <button
              type="button"
              onClick={onCopy}
              className="text-[13px] font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-red"
            >
              {copied ? (hindi ? "कॉपी हो गया" : "Copied") : hindi ? "शिकायत टेक्स्ट कॉपी करें" : "Copy complaint text"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
