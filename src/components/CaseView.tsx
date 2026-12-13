"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { EvidencePack } from "@/lib/evidence";
import { formatClock, sessionRef } from "@/lib/format";

export function CaseView({ pack }: { pack: EvidencePack }) {
  const [href, setHref] = useState("");
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState(false);
  const qrRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setHref(window.location.href);
  }, []);

  const shareQr = async (channel: "whatsapp" | "email") => {
    if (!href) return;
    const canvas = qrRef.current;
    const png = canvas ? canvas.toDataURL("image/png") : "";
    if (png) {
      try {
        const file = new File([await (await fetch(png)).blob()], `kavach-${ref}.png`, { type: "image/png" });
        const data: ShareData = { files: [file], title: `Kavach incident ${ref}`, text: summary };
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share(data);
          return;
        }
      } catch (error) {
        if ((error as DOMException)?.name === "AbortError") return;
      }
      const link = document.createElement("a");
      link.href = png;
      link.download = `kavach-${ref}.png`;
      link.click();
      setShareNote(true);
    }
    window.open(channel === "whatsapp" ? whatsappHref : mailHref, "_blank", "noopener");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const ref = sessionRef(pack.startedAt);
  const hindi = pack.language === "hi";
  const charges = String(pack.tactics.length);
  const summary = href
    ? [
        `*Kavach incident:* ${ref}`,
        `*Risk:* ${pack.risk.score}/100 (${pack.risk.level})`,
        `*Charges:* ${charges}`,
        `*Link:* ${href}`,
      ].join("\n")
    : "";
  const whatsappHref = summary ? `https://wa.me/?text=${encodeURIComponent(summary)}` : "";
  const mailHref = summary
    ? `mailto:?subject=${encodeURIComponent(`Kavach incident ${ref}`)}&body=${encodeURIComponent(summary.replace(/\*/g, ""))}`
    : "";

  const stampTone =
    pack.risk.level === "high"
      ? "stamp stamp-land"
      : pack.risk.level === "suspicious"
        ? "stamp stamp-land border-amber text-amber"
        : "stamp stamp-land stamp-navy";
  const stampLabel = hindi
    ? pack.risk.level === "high"
      ? "अस्वीकृत"
      : pack.risk.level === "suspicious"
        ? "होल्ड पर"
        : "सुरक्षित"
    : pack.risk.level === "high"
      ? "Declined"
      : pack.risk.level === "suspicious"
        ? "On hold"
        : "Safe";
  const riskValue =
    pack.risk.level === "high" ? "text-red" : pack.risk.level === "suspicious" ? "text-amber" : "text-safe";

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line-strong bg-paper print-hide">
        <div className="mx-auto flex max-w-3xl items-baseline justify-between px-5 py-4">
          <Link href="/" className="display text-[24px] tracking-[-0.02em] text-red">
            Kavach
          </Link>
          <span className="mono text-[11px] uppercase tracking-[0.12em] text-carbon">
            {hindi ? "घटना रसीद" : "Incident receipt"}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 print:max-w-none print:p-0">
        <article className="border border-ink bg-sheet print:border-0">
          <div className="flex items-center justify-between gap-4 bg-navy px-6 py-3 text-slip print:border-b-2 print:border-ink print:bg-white print:text-ink sm:px-10">
            <span className="mono text-[11px] font-semibold uppercase tracking-[0.16em]">
              Kavach · {hindi ? "घटना रसीद" : "Incident receipt"}
            </span>
            <span className="mono text-[11px] tracking-[0.1em]">{ref}</span>
          </div>

          <div className="px-6 py-6 sm:px-10 sm:py-8">
            <div className="flex justify-center">
              <h1 className="sr-only">Incident receipt</h1>
              <span
                className={`${stampTone} ${pack.risk.level === "safe" ? "text-[24px]" : "text-[21px]"}`}
              >
                {stampLabel}
              </span>
            </div>

            <div className="mt-6 border-y-2 border-ink py-3">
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
                  <dt className="mono-label text-carbon">{hindi ? "तारीख" : "Date"}</dt>
                  <dd className="mono mt-1 text-sm">{pack.generatedAt.slice(0, 10)}</dd>
                </div>
              </dl>
            </div>

            {href ? (
              <div className="mt-6 flex justify-center border-y border-dotted border-line-strong py-4">
                <QRCodeCanvas
                  ref={qrRef}
                  value={href}
                  size={200}
                  marginSize={2}
                  bgColor="#ffffff"
                  fgColor="#151713"
                  level="L"
                  role="img"
                  aria-label="Receipt link QR code"
                  title="Receipt link"
                />
              </div>
            ) : null}

            <div className="mt-6">
              <div className="flex items-baseline justify-between">
                <span className="mono-label text-carbon">{hindi ? "आरोप की सूची" : "Itemized charges"}</span>
                <span className="mono text-[11px] text-carbon">{pack.tactics.length}</span>
              </div>
              {pack.tactics.length ? (
                <ul className="mt-2">
                  {pack.tactics.map((tactic) => (
                    <li
                      key={tactic.id}
                      className="flex items-baseline gap-3 border-t border-dotted border-line-strong py-2 text-sm"
                    >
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

            <div className="mt-6">
              <div className="flex items-baseline justify-between">
                <span className="mono-label text-carbon">{hindi ? "पूरा ट्रांसक्रिप्ट" : "Full transcript"}</span>
                <span className="mono text-[11px] text-carbon">{pack.transcript.length}</span>
              </div>
              <div className="mt-2 border-t border-ink">
                {pack.transcript.map((line) => (
                  <div
                    key={line.id}
                    className="grid grid-cols-[44px_minmax(0,1fr)] gap-3 border-b border-dotted border-line-strong py-2"
                  >
                    <span className="mono text-[11px] text-carbon">{line.at}</span>
                    <div>
                      <p className="text-sm leading-5">{line.text}</p>
                      {line.flags.length ? (
                        <p className="mono mt-1 text-[11px] uppercase tracking-[0.1em] text-red">
                          {line.flags.join(" / ")}
                        </p>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2 border-t border-dotted border-line-strong pt-4 print-hide sm:grid-cols-4">
              <button type="button" onClick={() => shareQr("whatsapp")} className="btn-secondary justify-center">
                {hindi ? "व्हाट्सऐप" : "WhatsApp"}
              </button>
              <button type="button" onClick={() => shareQr("email")} className="btn-secondary justify-center">
                {hindi ? "ईमेल" : "Email"}
              </button>
              <button type="button" onClick={copyLink} className="btn-secondary justify-center">
                {copied ? (hindi ? "कॉपी हो गया" : "Copied") : hindi ? "लिंक कॉपी करें" : "Copy link"}
              </button>
              <button type="button" onClick={() => window.print()} className="btn-primary justify-center">
                {hindi ? "पीडीएफ सेव करें" : "Save as PDF"}
              </button>
            </div>
            {shareNote ? (
              <p className="mono mt-3 text-[12px] leading-5 text-carbon print-hide">
                {hindi
                  ? "QR इमेज डाउनलोड में सेव हो गई है। जो मैसेज खुला है, उसमें उसे अटैच करें — व्हाट्सऐप और ईमेल लिंक खुद के साथ इमेज नहीं भेज सकते।"
                  : "QR image saved to your downloads. Attach it to the message that just opened — a WhatsApp or email link cannot carry an image by itself."}
              </p>
            ) : null}
          </div>
        </article>
      </main>
    </div>
  );
}
