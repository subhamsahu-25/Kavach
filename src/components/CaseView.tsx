"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { EvidencePack } from "@/lib/evidence";
import { formatClock, sessionRef } from "@/lib/format";

export function CaseView({ pack }: { pack: EvidencePack }) {
  const [href, setHref] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setHref(window.location.href);
  }, []);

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
  const charges = pack.tactics.length === 1 ? "1 charge" : `${pack.tactics.length} charges`;
  const summary = href
    ? `Kavach incident ${ref} · risk ${pack.risk.score}/100 (${pack.risk.level}) · ${charges}\n${href}`
    : "";
  const whatsappHref = summary ? `https://wa.me/?text=${encodeURIComponent(summary)}` : "";
  const mailHref = summary
    ? `mailto:?subject=${encodeURIComponent(`Kavach incident ${ref}`)}&body=${encodeURIComponent(summary)}`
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
        : "निगरानी"
    : pack.risk.level === "high"
      ? "Declined"
      : pack.risk.level === "suspicious"
        ? "On hold"
        : "Monitoring over";
  const riskValue =
    pack.risk.level === "high" ? "text-red" : pack.risk.level === "suspicious" ? "text-amber" : "text-safe";

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line-strong bg-paper print-hide">
        <div className="mx-auto flex max-w-[860px] items-baseline justify-between px-5 py-4">
          <Link href="/" className="display text-[24px] tracking-[-0.02em] text-red">
            Kavach
          </Link>
          <span className="mono text-[11px] uppercase tracking-[0.12em] text-carbon">
            {hindi ? "घटना रसीद" : "Incident receipt"}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[860px] px-4 py-8 print:max-w-none print:p-0">
        <article className="border border-ink/25 bg-sheet print:border-0">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-navy px-6 py-3 text-slip print:border-b-2 print:border-ink print:bg-white print:text-ink">
            <span className="mono text-[11px] font-semibold uppercase tracking-[0.16em]">
              Kavach · {hindi ? "घटना रसीद" : "Incident receipt"}
            </span>
            <span className="mono text-[11px] tracking-[0.1em]">{ref}</span>
          </div>

          <div className="px-6 py-6 sm:px-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="display text-[38px] leading-none sm:text-[44px]">
                  {hindi ? "घटना रसीद" : "Incident receipt"}
                </h1>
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
                  <dd className="mt-1 text-sm">
                    {pack.source === "live" ? (hindi ? "लाइव कॉल" : "Live call") : hindi ? "सैंपल कॉल" : "Sample call"}
                  </dd>
                </div>
              </dl>
            </div>

            {pack.transcriptHash ? (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-dotted border-line-strong pb-4">
                <div className="min-w-0 flex-1">
                  <span className="mono-label text-carbon">
                    {hindi ? "ट्रांसक्रिप्ट SHA-256" : "Transcript SHA-256"}
                  </span>
                  <p className="mono mt-1 break-all text-[11px] leading-5">{pack.transcriptHash}</p>
                  <p className="mt-1 text-[11px] leading-5 text-carbon">
                    {hindi
                      ? "रसीद में ज़रा सा बदलाव होने पर हैश बदल जाएगा।"
                      : "Any change to this receipt changes the hash."}
                  </p>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <QRCodeSVG
                    value={href || ref}
                    size={200}
                    bgColor="#ffffff"
                    fgColor="#151713"
                    level="L"
                    role="img"
                    aria-label="Receipt link QR code"
                    title="Receipt link"
                  />
                  <span className="mono text-[10px] uppercase tracking-[0.08em] text-carbon">
                    {hindi ? "यह रसीद खोलें" : "Open this receipt"}
                  </span>
                </div>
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
                <span className="mono-label text-carbon">{hindi ? "ट्रांसक्रिप्ट" : "Transcript"}</span>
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

            <p className="mt-6 border-t border-ink pt-3 text-[11px] leading-5 text-carbon">
              {hindi
                ? "सिर्फ टेक्स्ट। कवच ऑडियो सेव नहीं करता। यह शिकायत ड्राफ्ट है, कानूनी फाइलिंग नहीं। cybercrime.gov.in पर दर्ज करें या 1930 पर कॉल करें।"
                : "Text only. Kavach never stores the call audio. The complaint is a draft, not a legal filing. File it at cybercrime.gov.in or call 1930."}
            </p>
            <p className="mt-2 text-[11px] leading-5 text-carbon">
              {hindi ? "जिसके पास यह लिंक है, वह इसे पढ़ सकता है।" : "Anyone holding this link can read it."}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-2 border-t border-dotted border-line-strong pt-4 print-hide sm:grid-cols-4">
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn-secondary justify-center">
                {hindi ? "व्हाट्सऐप" : "WhatsApp"}
              </a>
              <a href={mailHref} className="btn-secondary justify-center">
                {hindi ? "ईमेल" : "Email"}
              </a>
              <button type="button" onClick={copyLink} className="btn-secondary justify-center">
                {copied ? (hindi ? "कॉपी हो गया" : "Copied") : hindi ? "लिंक कॉपी करें" : "Copy link"}
              </button>
              <button type="button" onClick={() => window.print()} className="btn-primary justify-center">
                {hindi ? "पीडीएफ सेव करें" : "Save as PDF"}
              </button>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}
