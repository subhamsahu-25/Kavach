import type { Metadata } from "next";
import Link from "next/link";
import { Barcode } from "@/components/Barcode";
import CurvedLoop from "@/components/CurvedLoop";
import { HeroRiskTotal } from "@/components/HeroRiskTotal";
import { ArrowIcon, MicIcon, PlayIcon, ReceiptIcon } from "@/components/icons";
import { SiteHeader } from "@/components/SiteHeader";
import { HeroHeadline } from "@/components/HeroHeadline";
import { DEMO_LINES } from "@/lib/demo";
import { sessionRef } from "@/lib/format";
import { RiskLevel, scoreRisk } from "@/lib/risk";
import { TACTIC_RULES, detectTactics } from "@/lib/tactics";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const DEMO_REF = sessionRef("2026-03-12T09:41:00.000Z");
const DEMO_MATCHES = DEMO_LINES.en.flatMap((line) => detectTactics(line));
const DEMO_RISK = scoreRisk(DEMO_MATCHES);
const DEMO_STATE: Record<RiskLevel, string> = { safe: "Safe", suspicious: "On hold", high: "Declined" };
const DEMO_TEXT: Record<RiskLevel, string> = { safe: "text-safe", suspicious: "text-amber", high: "text-red" };
const DEMO_FILL: Record<RiskLevel, string> = { safe: "bg-safe", suspicious: "bg-amber", high: "bg-red" };
const DEMO_BAND: Record<RiskLevel, string> = { safe: "bg-navy", suspicious: "bg-amber", high: "bg-red" };

const STEPS = [
  {
    title: "Listen",
    body: "Put the call on speaker on your phone and keep Kavach open on a second device. Live speech is transcribed, and no audio is saved.",
  },
  {
    title: "Itemize",
    body: "Twelve manipulation patterns are detected, weighted and combined into a risk score capped at 100.",
  },
  {
    title: "Decline",
    body: "At the risk threshold, Kavach gives you a safe response. End the call and verify through official channels.",
  },
  {
    title: "File",
    body: "Get a transcript, detected charges and complaint draft. Download and submit it through the appropriate cybercrime channel.",
  },
];

const PRIVACY = [
  ["Audio", "Never saved by Kavach. Live chunks go to Gnani Prisma for transcription, or to the browser speech service when no Gnani key is set."],
  ["Transcript", "Kept only when you tick the save box. Stays in localStorage on this device."],
  ["Merchant copy", "Text only. Downloaded by you. No account, no server copy."],
];

const ORDERED_TACTICS = [...TACTIC_RULES].sort((a, b) => b.weight - a.weight);

export default function HomePage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />

      <main>
        <section className="relative overflow-hidden bg-navy text-slip">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-10 z-0 h-24 lg:h-[200px]">
            <CurvedLoop
              marqueeText="alert !"
              separator="•"
              separatorColor="#ffffff"
              color="#c92a22"
              edgeFade={0.15}
              interactive={false}
              direction="right"
              curveAmount={140}
              fontSize={72}
              speed={1.6}
              className="display"
            />
          </div>

          <div className="relative z-10 mx-auto grid max-w-7xl gap-10 px-5 pb-14 pt-24 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-12 lg:pb-20 lg:pt-16">
            <div>
              <HeroHeadline />
              <div className="mt-7 max-w-xl">
                <p className="text-[23px] font-semibold leading-[1.2] text-slip sm:text-[29px]">
                  While they script the scam, Kavach writes the evidence.
                </p>
                <p className="mt-2 text-[20px] leading-[1.3] text-slip/75 sm:text-[25px]">
                  Every manipulation tracked, every risk scored, every move exposed.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link href="/call" className="btn-primary">
                  <MicIcon />
                  Open console
                </Link>
                <Link
                  href="/call?mode=demo"
                  className="inline-flex items-center justify-center gap-2 border border-slip/60 px-5 py-3 text-sm font-semibold text-slip transition-colors hover:bg-slip hover:text-navy"
                >
                  <PlayIcon />
                  Play sample call
                </Link>
              </div>
            </div>

            <div className="w-full lg:justify-self-end">
              <div className="slip mx-auto w-full max-w-[440px] border border-ink/25">
                <div className="px-5 pb-4 pt-5">
                  <div className="flex items-baseline justify-between">
                    <span className="mono-label text-[13px] font-bold text-carbon">Charges</span>
                    <span className="mono text-[13px] font-bold text-carbon">{ORDERED_TACTICS.length}</span>
                  </div>
                  <ul className="mt-1">
                    {ORDERED_TACTICS.map((tactic) => (
                      <li key={tactic.id} className="flex items-baseline gap-3 py-1.5 text-sm">
                        <span>{tactic.label}</span>
                        <span className="leader" aria-hidden="true" />
                        <span className="mono text-[12px] text-red">+{tactic.weight}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-dotted border-line-strong pb-5">
                  <HeroRiskTotal
                    score={DEMO_RISK.score}
                    state={DEMO_STATE[DEMO_RISK.level]}
                    stateClass={DEMO_TEXT[DEMO_RISK.level]}
                    fillClass={DEMO_FILL[DEMO_RISK.level]}
                  />
                </div>

                <div className={`relative px-5 py-4 text-white ${DEMO_BAND[DEMO_RISK.level]}`}>
                  <span className="mono text-[12px] font-bold uppercase tracking-[0.1em]">
                    Say this now
                  </span>
                  <p className="display mt-1.5 pr-24 text-[22px] leading-[1.06]">
                    Hang up. Call the official number yourself.
                  </p>
                  <div className="absolute inset-y-0 right-10 flex w-24 items-center justify-center">
                    <span
                      key={DEMO_RISK.level}
                      className="stamp stamp-land border-white text-[13px] text-white"
                      aria-hidden="true"
                    >
                      {DEMO_STATE[DEMO_RISK.level]}
                    </span>
                  </div>
                </div>

                <div className="slip-edge px-5 pb-4 pt-4">
                  <Barcode value={DEMO_REF} />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="scroll-mt-16 border-b border-line">
          <div className="mx-auto max-w-7xl px-5 py-14 sm:py-16">
            <h2 className="display text-[34px] leading-[1.02] sm:text-[42px] lg:whitespace-nowrap">
              From suspicion to documented action.
            </h2>
            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step) => (
                <div key={step.title} className="border-t-2 border-ink pt-3">
                  <h3 className="text-center text-[21px] font-extrabold">{step.title}</h3>
                  <p className="mt-2 text-center text-[16px] leading-6 text-carbon">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="tactics" className="scroll-mt-16 border-b border-line bg-slip">
          <div className="mx-auto max-w-7xl px-5 py-14 sm:py-16">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <h2 className="display max-w-xl text-[34px] leading-[1.02] sm:text-[42px]">
                Twelve tactics. One total.
              </h2>
              <p className="display max-w-xs text-[22px] leading-[1.12] text-ink sm:text-[26px]">
                Each phrase adds weight.
              </p>
            </div>

            <div className="mt-8 grid gap-x-12 border-t border-ink sm:grid-cols-2">
              {ORDERED_TACTICS.map((tactic) => (
                <div key={tactic.id} className="flex items-baseline gap-3 border-b border-dotted border-line-strong py-3 text-base">
                  <span className="font-medium">{tactic.label}</span>
                  <span className="leader" aria-hidden="true" />
                  <span className="mono text-[14px] text-red">+{tactic.weight}</span>
                </div>
              ))}
            </div>

            <p className="mono mt-6 border-t border-ink pt-4 text-center text-[22px] font-bold uppercase tracking-[0.08em] text-red sm:text-[26px]">
              A high risk total starts at 50.
            </p>
          </div>
        </section>

        <section id="privacy" className="scroll-mt-16 border-b border-line">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 pb-14 pt-8 sm:pb-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:pt-16">
            <div className="flex items-center py-10 lg:py-0">
              <h2 className="display text-[34px] leading-[1.02] sm:text-[42px]">
                Your call.
                <br />
                Your data.
                <br />
                Your control.
              </h2>
            </div>

            <div className="border-y border-ink">
              {PRIVACY.map(([label, body]) => (
                <div key={label} className="grid grid-cols-[132px_minmax(0,1fr)] gap-4 border-b border-dotted border-line-strong py-4 last:border-b-0">
                  <span className="mono-label pt-0.5 text-[14px] font-bold text-ink">{label}</span>
                  <span className="text-[16px] leading-6 text-carbon">{body}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-red text-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:py-12">
            <div>
              <h2 className="display text-[30px] leading-[1.04] sm:text-[38px] lg:whitespace-nowrap">
                Lost money to a scam? Dial 1930. Don&apos;t wait.
              </h2>
              <p className="mt-8 max-w-3xl text-[17px] leading-6 text-white">
                Every minute matters. Report it early, preserve every screenshot, payment record and transcript. And
                never pay anyone promising to recover your money — that&apos;s how the next scam begins.
              </p>
            </div>
            <div className="flex w-full flex-col gap-4 sm:w-auto sm:items-end">
              <a
                href="https://cybercrime.gov.in"
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center justify-center gap-2 border border-white px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-red"
              >
                cybercrime.gov.in
                <ArrowIcon />
              </a>
              <p className="display self-end text-[22px] leading-[1.1] sm:text-[28px]">
                Don&apos;t let 1 scam turn into 2 !
              </p>
            </div>
          </div>
        </section>

        <section>
          <div className="mx-auto flex max-w-7xl flex-col gap-7 px-5 py-14 sm:flex-row sm:items-end sm:justify-between sm:py-16">
            <h2 className="display text-[34px] leading-[1.02] sm:text-[42px]">
              When the call comes, let Kavach take the line.
            </h2>
            <div className="flex shrink-0 flex-wrap gap-4">
              <Link href="/call" className="btn-primary">
                <ReceiptIcon />
                Open console
              </Link>
              <Link href="/call?mode=demo" className="btn-secondary">
                <PlayIcon />
                Sample call
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
