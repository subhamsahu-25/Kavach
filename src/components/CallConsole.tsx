"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { buildCoach, Lang } from "@/lib/coach";
import { DEMO_CALLER_NUMBER, DEMO_DELAY_MS, DEMO_LINES } from "@/lib/demo";
import { downloadFile } from "@/lib/download";
import { transcriptHash } from "@/lib/dossier";
import { buildEvidence, complaintText, TranscriptLine } from "@/lib/evidence";
import { formatClock, sessionRef } from "@/lib/format";
import { finalRiskScore, riskLevel, scoreRisk } from "@/lib/risk";
import type { Review } from "@/lib/review";
import { clearSessions, deleteSession, loadSessions, saveSession, StoredSession } from "@/lib/storage";
import { detectAcross, uniqueTactics } from "@/lib/tactics";
import { useGnaniSpeech } from "@/lib/useGnaniSpeech";
import { useLiveSpeech } from "@/lib/useSpeech";
import { ActionBar } from "./ActionBar";
import { CallHistory } from "./CallHistory";
import { CoachPanel } from "./CoachPanel";
import { EvidenceDialog } from "./EvidenceDialog";
import { FinalReview } from "./FinalReview";
import { ArrowIcon, MicIcon, PhoneOffIcon, PlayIcon, ReceiptIcon } from "./icons";
import { MicMeter } from "./MicMeter";
import { ReportedNumbers } from "./ReportedNumbers";
import { RiskMeter } from "./RiskMeter";
import { SiteHeader } from "./SiteHeader";
import { TranscriptView } from "./TranscriptView";

type Phase = "setup" | "active" | "ended";
type Source = "live" | "replay";

const REVEAL_MS = 300;
const REVEAL_FAST_MS = 140;
const REVEAL_QUIET = 0.01;

export function CallConsole({
  initialMode,
  gnaniEnabled,
  userEmail,
}: {
  initialMode: "demo" | null;
  gnaniEnabled: boolean;
  userEmail: string;
}) {
  const [phase, setPhase] = useState<Phase>("setup");
  const [language, setLanguage] = useState<Lang>("en");
  const [consent, setConsent] = useState(false);
  const [source, setSource] = useState<Source>("live");
  const [lines, setLines] = useState<TranscriptLine[]>([]);
  const [interim, setInterim] = useState("");
  const [startedAt, setStartedAt] = useState(0);
  const [endedAt, setEndedAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const [callerNumber, setCallerNumber] = useState("");
  const [copied, setCopied] = useState(false);
  const [packHash, setPackHash] = useState("");
  const [slipLink, setSlipLink] = useState("");
  const [slipFailed, setSlipFailed] = useState(false);
  const [slipAttempt, setSlipAttempt] = useState(0);
  const [demoDone, setDemoDone] = useState(false);
  const [sessions, setSessions] = useState<StoredSession[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [reveal, setReveal] = useState<{ id: string; chars: number } | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [reviewState, setReviewState] = useState<"idle" | "loading" | "done" | "failed">("idle");
  const [liveLine, setLiveLine] = useState<{ key: string; text: string } | null>(null);
  const [coachApiFailed, setCoachApiFailed] = useState("");
  const reviewRunRef = useRef(0);
  const coachRequestRef = useRef(0);
  const linesRef = useRef<TranscriptLine[]>([]);
  const historyIdRef = useRef<string | null>(null);

  const startedAtRef = useRef(0);
  const demoIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const spokenTextRef = useRef<string | null>(null);
  const endCallRef = useRef<() => void>(() => {});
  const coachAudioRef = useRef<HTMLAudioElement | null>(null);
  const coachUrlRef = useRef<string | null>(null);
  const slipBodyRef = useRef("");
  const micLevelRef = useRef(0);
  const sourceRef = useRef<Source>("live");

  const makeLine = useCallback((text: string, previous: string): TranscriptLine | null => {
    const clean = text.trim();
    if (!clean) return null;
    const at = startedAtRef.current
      ? Math.floor((Date.now() - startedAtRef.current) / 1000)
      : 0;
    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      at,
      text: clean,
      matches: detectAcross(previous, clean),
    };
  }, []);

  const addLine = useCallback(
    (text: string) => {
      const entry = makeLine(text, linesRef.current.at(-1)?.text ?? "");
      if (!entry) return;
      linesRef.current = [...linesRef.current, entry];
      setError(null);
      setLines((previous) => [...previous, entry]);
      if (sourceRef.current === "replay") setReveal({ id: entry.id, chars: 0 });
    },
    [makeLine],
  );

  const runReview = useCallback(
    async (finalLines: TranscriptLine[]) => {
      const transcript = finalLines.map((line) => line.text).join("\n").trim();
      if (!transcript) return;
      const runId = ++reviewRunRef.current;
      setReview(null);
      setReviewState("loading");
      const attempt = async (): Promise<Review | null> => {
        try {
          const response = await fetch("/api/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ transcript, language }),
          });
          if (!response.ok) return null;
          return (await response.json()) as Review;
        } catch {
          return null;
        }
      };
      let data = await attempt();
      if (!data) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        if (reviewRunRef.current !== runId) return;
        data = await attempt();
      }
      if (reviewRunRef.current !== runId) return;
      if (data) {
        setReview(data);
        setReviewState("done");
      } else {
        setReviewState("failed");
      }
    },
    [language],
  );

  const browserSpeech = useLiveSpeech({
    lang: language,
    onFinal: addLine,
    onInterim: setInterim,
    onError: setError,
  });
  const gnaniSpeech = useGnaniSpeech({
    lang: language,
    onFinal: addLine,
    onError: setError,
    onInterim: setInterim,
    onLevel: (rms) => {
      micLevelRef.current = rms;
    },
  });
  const speech = gnaniEnabled ? gnaniSpeech : browserSpeech;

  const stopCoachAudio = useCallback(() => {
    const audio = coachAudioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      coachAudioRef.current = null;
    }
    if (coachUrlRef.current) {
      URL.revokeObjectURL(coachUrlRef.current);
      coachUrlRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speakCoachLine = useCallback(
    async (text: string) => {
      stopCoachAudio();
      if (gnaniEnabled) {
        try {
          const response = await fetch("/api/speak", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text, language }),
          });
          if (!response.ok) throw new Error("tts failed");
          const url = URL.createObjectURL(await response.blob());
          const audio = new Audio(url);
          coachAudioRef.current = audio;
          coachUrlRef.current = url;
          audio.addEventListener("ended", () => {
            URL.revokeObjectURL(url);
            if (coachUrlRef.current === url) coachUrlRef.current = null;
            if (coachAudioRef.current === audio) coachAudioRef.current = null;
          });
          await audio.play();
          return;
        } catch {
          if (coachUrlRef.current) {
            URL.revokeObjectURL(coachUrlRef.current);
            coachUrlRef.current = null;
          }
          coachAudioRef.current = null;
        }
      }
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === "hi" ? "hi-IN" : "en-IN";
      utterance.rate = 0.98;
      window.speechSynthesis.speak(utterance);
    },
    [gnaniEnabled, language, stopCoachAudio],
  );

  const speakInstant = useCallback(
    (text: string) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        void speakCoachLine(text);
        return;
      }
      stopCoachAudio();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === "hi" ? "hi-IN" : "en-IN";
      utterance.rate = 0.98;
      window.speechSynthesis.speak(utterance);
    },
    [language, speakCoachLine, stopCoachAudio],
  );

  const begin = useCallback(
    (nextSource: Source) => {
      if (demoIntervalRef.current) {
        clearInterval(demoIntervalRef.current);
        demoIntervalRef.current = null;
      }
      speech.stop();
      const stamp = Date.now();
      startedAtRef.current = stamp;
      setStartedAt(stamp);
      setNow(stamp);
      setEndedAt(0);
      setLines([]);
      linesRef.current = [];
      setInterim("");
      setError(null);
      setSource(nextSource);
      sourceRef.current = nextSource;
      setPhase("active");
      setEvidenceOpen(false);
      setCopied(false);
      setDemoDone(false);
      setCallerNumber("");
      spokenTextRef.current = null;
      setMuted(false);
      setReveal(null);
      historyIdRef.current = null;
      reviewRunRef.current += 1;
      coachRequestRef.current += 1;
      setLiveLine(null);
      setCoachApiFailed("");
      slipBodyRef.current = "";
      setReview(null);
      setReviewState("idle");
    },
    [speech],
  );

  const startLive = useCallback(() => {
    if (!consent) {
      setError("Accept the consent statement before starting a live call.");
      return;
    }
    begin("live");
    speech.start();
  }, [begin, consent, speech]);

  const startDemo = useCallback(() => {
    begin("replay");
    setCallerNumber(DEMO_CALLER_NUMBER);
    const script = DEMO_LINES[language];
    let index = 0;

    const pushNext = () => {
      if (index >= script.length) {
        if (demoIntervalRef.current) {
          clearInterval(demoIntervalRef.current);
          demoIntervalRef.current = null;
        }
        setDemoDone(true);
        return;
      }
      addLine(script[index]);
      index += 1;
    };

    pushNext();
    demoIntervalRef.current = setInterval(pushNext, DEMO_DELAY_MS);
  }, [addLine, begin, language]);

  const endCall = useCallback(() => {
    if (demoIntervalRef.current) {
      clearInterval(demoIntervalRef.current);
      demoIntervalRef.current = null;
    }
    speech.stop();
    stopCoachAudio();
    const pending = makeLine(interim, lines.at(-1)?.text ?? "");
    const finalLines = pending ? [...lines, pending] : lines;
    if (pending) setLines(finalLines);
    setInterim("");
    const stamp = Date.now();
    setNow(stamp);
    setEndedAt(stamp);
    setPhase("ended");
    if (finalLines.length > 0) void runReview(finalLines);
  }, [interim, language, lines, makeLine, runReview, source, speech, stopCoachAudio]);

  useEffect(() => {
    endCallRef.current = endCall;
  }, [endCall]);

  useEffect(() => {
    if (phase !== "active" || source !== "replay" || !demoDone) return;
    const timer = setTimeout(() => endCallRef.current(), 1800);
    return () => clearTimeout(timer);
  }, [phase, source, demoDone]);

  const reset = useCallback(() => {
    setPhase("setup");
    setLines([]);
    linesRef.current = [];
    setInterim("");
    setError(null);
    setEvidenceOpen(false);
    setSource("live");
    sourceRef.current = "live";
    setStartedAt(0);
    setEndedAt(0);
    setCopied(false);
    setDemoDone(false);
    setCallerNumber("");
    setMuted(false);
    setReveal(null);
    reviewRunRef.current += 1;
    coachRequestRef.current += 1;
    setLiveLine(null);
    slipBodyRef.current = "";
    setReview(null);
    setReviewState("idle");
    startedAtRef.current = 0;
    historyIdRef.current = null;
    setSessions(loadSessions(userEmail));
  }, [userEmail]);

  useEffect(() => {
    document.documentElement.lang = language === "hi" ? "hi" : "en";
  }, [language]);

  useEffect(() => {
    setSessions(loadSessions(userEmail));
  }, [userEmail]);

  useEffect(() => {
    if (!reveal) return;
    const line = lines.find((item) => item.id === reveal.id);
    if (!line || phase !== "active") {
      setReveal(null);
      return;
    }
    if (reveal.chars >= line.text.length) {
      setReveal(null);
      return;
    }
    const step = source === "replay" ? REVEAL_FAST_MS : REVEAL_MS;
    const timer = setInterval(() => {
      if (source === "live" && gnaniEnabled && micLevelRef.current < REVEAL_QUIET) return;
      setReveal((previous) => {
        if (!previous) return previous;
        const space = line.text.indexOf(" ", previous.chars);
        return { id: previous.id, chars: space === -1 ? line.text.length : space + 1 };
      });
    }, step);
    return () => clearInterval(timer);
  }, [reveal, lines, phase, source, gnaniEnabled]);

  useEffect(() => {
    if (phase !== "active") return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    return () => {
      if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      stopCoachAudio();
    };
  }, [stopCoachAudio]);

  const allMatches = useMemo(
    () =>
      lines.flatMap((line) =>
        reveal && reveal.id === line.id
          ? line.matches.filter((match) => match.end <= reveal.chars)
          : line.matches,
      ),
    [lines, reveal],
  );
  const risk = useMemo(() => scoreRisk(allMatches), [allMatches]);
  const finalRisk = useMemo(() => {
    if (phase !== "ended" || reviewState !== "done" || !review) return risk;
    const score = finalRiskScore(risk.score, review.verdict);
    return { ...risk, score, level: riskLevel(score) };
  }, [phase, review, reviewState, risk]);
  const coach = useMemo(() => buildCoach(allMatches, language, risk.level), [allMatches, language, risk.level]);
  const flags = useMemo(() => uniqueTactics(allMatches), [allMatches]);
  const coachKey = coach
    ? `${risk.level}:${uniqueTactics(allMatches)
        .slice(0, 3)
        .map((tactic) => tactic.id)
        .join(",")}`
    : "";

  useEffect(() => {
    linesRef.current = lines;
  }, [lines]);

  useEffect(() => {
    if (phase !== "active" || !coachKey) return;
    const runId = ++coachRequestRef.current;
    setCoachApiFailed("");
    const timer = setTimeout(async () => {
      const transcript = linesRef.current
        .map((line) => line.text)
        .join(" ")
        .trim()
        .slice(-6000);
      if (!transcript) return;
      try {
        const response = await fetch("/api/coach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ transcript, language }),
          signal: AbortSignal.timeout(12_000),
        });
        if (!response.ok) {
          if (coachRequestRef.current === runId) setCoachApiFailed(coachKey);
          return;
        }
        const data = (await response.json()) as { line?: unknown };
        if (coachRequestRef.current !== runId) return;
        if (typeof data.line !== "string") {
          setCoachApiFailed(coachKey);
          return;
        }
        setLiveLine({ key: coachKey, text: data.line });
      } catch {
        if (coachRequestRef.current === runId) setCoachApiFailed(coachKey);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [coachKey, phase, language]);

  const shownCoach = useMemo(
    () => (coach && liveLine && liveLine.key === coachKey ? { ...coach, speak: liveLine.text } : coach),
    [coach, liveLine, coachKey],
  );

  useEffect(() => {
    if (phase !== "ended" || source !== "live" || lines.length === 0) return;
    if (!historyIdRef.current) historyIdRef.current = `call-${Date.now().toString(36)}`;
    const ok = saveSession(userEmail, {
      id: historyIdRef.current,
      language,
      lines,
      startedAt: startedAt || endedAt,
      endedAt,
      score: finalRisk.score,
      level: finalRisk.level,
      review,
    });
    if (ok) setSessions(loadSessions(userEmail));
  }, [phase, source, lines, language, startedAt, endedAt, finalRisk.score, finalRisk.level, review, userEmail]);

  const duration = Math.max(0, Math.floor(((endedAt || now) - startedAt) / 1000));

  useEffect(() => {
    let stale = false;
    if (lines.length === 0) {
      setPackHash("");
      return;
    }
    transcriptHash(lines).then((hash) => {
      if (!stale) setPackHash(hash);
    });
    return () => {
      stale = true;
    };
  }, [lines]);

  const pack = useMemo(() => {
    if (lines.length === 0) return null;
    const end = endedAt || Date.now();
    return buildEvidence({
      startedAt: startedAt || end,
      endedAt: end,
      language,
      source,
      callerNumber,
      lines,
      score: finalRisk.score,
      level: finalRisk.level,
      transcriptHash: packHash || undefined,
    });
  }, [lines, endedAt, language, source, callerNumber, finalRisk.score, finalRisk.level, startedAt, packHash]);

  const complaint = useMemo(() => (pack ? complaintText(pack) : ""), [pack]);

  useEffect(() => {
    if (!pack || phase !== "ended") {
      setSlipLink("");
      setSlipFailed(false);
      return;
    }
    const body = JSON.stringify({ pack });
    if (body === slipBodyRef.current) return;
    setSlipLink("");
    setSlipFailed(false);
    let stale = false;
    const post = () =>
      fetch("/api/slips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
    const timer = setTimeout(() => {
      post()
        .then(async (response) => {
          if (response.status === 401) {
            await new Promise((resolve) => setTimeout(resolve, 400));
            return post();
          }
          return response;
        })
        .then((response) => {
          if (!response.ok) {
            if (!stale) setSlipFailed(true);
            return null;
          }
          return response.json() as Promise<{ id?: string }>;
        })
        .then((data) => {
          if (!stale && data?.id) {
            slipBodyRef.current = body;
            setSlipLink(`${window.location.origin}/case/${data.id}`);
          }
        })
        .catch(() => {
          if (!stale) setSlipFailed(true);
        });
    }, 700);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [pack, phase, slipAttempt]);

  useEffect(() => {
    if (phase !== "active" || risk.level !== "high" || !shownCoach || muted) return;
    if (!liveLine || liveLine.key !== coachKey) return;
    if (spokenTextRef.current === shownCoach.speak) return;
    spokenTextRef.current = shownCoach.speak;
    speakInstant(shownCoach.speak);
  }, [phase, risk.level, shownCoach, muted, liveLine, coachKey, speakInstant]);

  useEffect(() => {
    if (phase !== "active" || risk.level !== "high" || !coach || muted) return;
    if (liveLine?.key === coachKey) return;
    if (source !== "replay" && coachApiFailed !== coachKey) return;
    const timer = setTimeout(() => {
      if (spokenTextRef.current === coach.speak) return;
      spokenTextRef.current = coach.speak;
      speakInstant(coach.speak);
    }, 2500);
    return () => clearTimeout(timer);
  }, [phase, source, risk.level, coach, muted, liveLine, coachKey, coachApiFailed, speakInstant]);

  const toggleMute = useCallback(() => {
    setMuted((previous) => {
      const next = !previous;
      if (next) stopCoachAudio();
      return next;
    });
  }, [stopCoachAudio]);

  const retryMic = useCallback(() => {
    setError(null);
    speech.start();
  }, [speech]);

  const removeSession = useCallback((id: string) => {
    deleteSession(userEmail, id);
    setSessions(loadSessions(userEmail));
  }, [userEmail]);

  const removeAllSessions = useCallback(() => {
    clearSessions(userEmail);
    setSessions([]);
  }, [userEmail]);

  const downloadJson = useCallback(() => {
    if (!pack) return;
    downloadFile(`kavach-evidence-${Date.now()}.json`, JSON.stringify(pack, null, 2), "application/json");
  }, [pack]);

  const downloadTxt = useCallback(() => {
    if (!pack) return;
    downloadFile(`kavach-complaint-${Date.now()}.txt`, complaint, "text/plain;charset=utf-8");
  }, [pack, complaint]);

  const copyComplaint = useCallback(async () => {
    if (!complaint) return;
    try {
      await navigator.clipboard.writeText(complaint);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2200);
    } catch {
      setError("Clipboard access was blocked. Download the complaint instead.");
    }
  }, [complaint]);

  const closeEvidence = useCallback(() => setEvidenceOpen(false), []);

  if (phase === "setup") {
    return (
      <div className="min-h-screen bg-paper">
        <SiteHeader mode="console" userEmail={userEmail} />
        <main className="mx-auto max-w-7xl px-5 pb-16">
          <div className="grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-16 lg:py-14">
            <section>
              <h1 className="display text-[42px] leading-[0.96] sm:text-[56px]">
                Before you put the call on speaker, open Kavach.
              </h1>
              <p className="mt-5 max-w-lg text-[18px] leading-7 text-carbon">
                One call. Every <span className="text-red">red</span> <span className="text-red">flag</span> exposed.
                One step ahead.
              </p>

              <div className="mt-8">
                <span className="mono-label text-carbon">Spoken language</span>
                <div className="mt-2 flex gap-7 border-b border-line">
                  {(["en", "hi"] as Lang[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setLanguage(lang)}
                      aria-pressed={language === lang}
                      className={`-mb-px border-b-2 pb-2 text-sm font-semibold transition-colors ${
                        language === lang
                          ? "border-red text-ink"
                          : "border-transparent text-carbon hover:text-ink"
                      }`}
                    >
                      {lang === "en" ? "English" : "हिंदी"}
                    </button>
                  ))}
                </div>
              </div>

              <label className="mt-8 flex max-w-xl cursor-pointer items-start gap-3 text-[17px] leading-6">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(event) => setConsent(event.target.checked)}
                  className="check-box mt-1"
                />
                <span>
                  I understand Kavach gives risk guidance, not a legal verdict. I will verify any demand independently
                  and report fraud to 1930.
                </span>
              </label>

              <div className="mt-8 flex flex-wrap items-center gap-4 sm:gap-5">
                <button type="button" onClick={startLive} disabled={!consent} className="btn-primary">
                  <MicIcon />
                  Start live line
                </button>
                <button type="button" onClick={startDemo} className="btn-secondary">
                  <PlayIcon />
                  Play sample call
                </button>
              </div>

              {!gnaniEnabled ? (
                <p className="mt-4 max-w-xl border border-line bg-slip px-3 py-2 text-[13px] leading-5 text-carbon">
                  Live runs on the browser&apos;s built-in speech service here, and that service can stay silent
                  even when the mic works. If the mic meter moves but no lines appear, use the sample call, or add
                  GNANI_API_KEY on the server and restart to switch live audio to Gnani.
                </p>
              ) : null}

              <ReportedNumbers language={language} />

              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setHistoryOpen((previous) => !previous)}
                  aria-expanded={historyOpen}
                  className="mono border border-ink px-3 py-1.5 text-[11px] uppercase tracking-[0.1em] transition-colors hover:border-red hover:bg-red hover:text-white focus-visible:border-red focus-visible:bg-red focus-visible:text-white focus-visible:no-underline aria-expanded:border-red aria-expanded:bg-red aria-expanded:text-white"
                >
                  {language === "hi" ? `कॉल हिस्ट्री (${sessions.length})` : `Call history (${sessions.length})`}
                </button>
              </div>
              {historyOpen ? (
                <CallHistory
                  sessions={sessions}
                  language={language}
                  onDelete={removeSession}
                  onDeleteAll={removeAllSessions}
                />
              ) : null}

              {initialMode === "demo" ? (
                <p className="mono mt-3 text-[11px] uppercase tracking-[0.1em] text-carbon">
                  Sample call ready. Press play sample call.
                </p>
              ) : null}

              {!speech.supported ? (
                <p className="mt-4 max-w-xl border border-amber bg-amber/5 px-3 py-2 text-[13px] leading-5 text-amber">
                  Live capture needs a browser with microphone access. Chrome or Edge works best. The sample call
                  works anywhere.
                </p>
              ) : null}

              {error ? (
                <p className="mt-4 max-w-xl border border-red bg-red/5 px-3 py-2 text-sm leading-6 text-red">{error}</p>
              ) : null}
            </section>

            <aside>
              <div className="slip border border-ink/25">
                <div className="px-5 pb-2 pt-5">
                  <h2 className="display text-[24px] leading-[1.05]">Three steps. One safer call.</h2>
                </div>
                <div className="rule-double mx-5" />
                <ol>
                  {[
                    {
                      title: "Put it on speaker",
                      body: "Keep the call on speaker. Gnani transcribes the audio as it happens. Kavach never stores the audio.",
                    },
                    {
                      title: "Watch the red flags add up",
                      body: (
                        <>
                          Every manipulation tactic adds to the risk score.{" "}
                          <span className="font-semibold text-amber">Amber</span> signals suspicion.{" "}
                          <span className="font-semibold text-red">Red</span> signals high risk.
                        </>
                      ),
                    },
                    {
                      title: <span className="bg-red px-1 text-white">Know when to walk away</span>,
                      body: "Kavach gives you a safe sentence to say. End the call, hang up, and verify through an official number.",
                    },
                  ].map((item, index) => (
                    <li key={index} className="border-b border-dotted border-line-strong px-5 py-4">
                      <div className="flex gap-4">
                        <span className="mono w-8 shrink-0 text-[26px] leading-none text-carbon/30">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <div className="pt-0.5">
                          <p className="text-[18px] font-bold">{item.title}</p>
                          <p className="mt-1 text-[15px] leading-[22px] text-carbon">{item.body}</p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
                <p className="mono px-5 py-4 text-[10px] uppercase tracking-[0.08em] text-carbon">
                  No audio stored · Live transcripts stay in browser.
                </p>
              </div>
            </aside>
          </div>
        </main>
      </div>
    );
  }

  const statusLabel =
    phase === "ended"
      ? language === "hi"
        ? "कॉल समाप्त"
        : "CALL ENDED"
      : source === "live"
        ? language === "hi"
          ? "लाइव"
          : "LIVE"
        : language === "hi"
          ? "रीप्ले"
          : "REPLAY";
  const statusDot = phase === "ended" ? "bg-carbon" : source === "live" ? "bg-red live-dot" : "bg-ink";
  const slipRef = startedAt ? sessionRef(startedAt) : "KV-••••-••••";

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader mode="console" userEmail={userEmail} />
      <main className="mx-auto max-w-7xl px-5 pb-16">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px]">
            <span className="mono flex items-center gap-2 uppercase tracking-[0.1em]">
              <span className={`h-1.5 w-1.5 ${statusDot}`} aria-hidden="true" />
              {statusLabel}
            </span>
            <span className="mono text-sm font-medium tabular-nums">{formatClock(duration)}</span>
            {source === "replay" ? (
              <span className="text-carbon">{language === "hi" ? "सिंथेटिक स्क्रिप्ट" : "Synthetic script"}</span>
            ) : null}
          </div>

          <div className="flex items-center gap-4">
            {phase === "active" && source === "live" ? (
              <MicMeter active={speech.listening} language={language} />
            ) : null}
            {phase === "active" ? (
              <button
                type="button"
                onClick={endCall}
                className="inline-flex items-center gap-2 border border-red px-4 py-2.5 text-[13px] font-semibold text-red transition-colors hover:bg-red hover:text-white"
              >
                <PhoneOffIcon />
                {language === "hi" ? "कॉल काटें" : "End call"}
              </button>
            ) : (
              <button type="button" onClick={reset} className="btn-secondary">
                {language === "hi" ? "नई कॉल" : "New call"}
                <ArrowIcon />
              </button>
            )}
          </div>
        </div>

        {error ? (
          <div className="mt-4 border border-red bg-red/5 px-3 py-2 text-sm leading-6 text-red">
            <p>{error}</p>
            <div className="mt-2 flex flex-wrap gap-4 text-[13px] font-medium">
              {phase === "active" && source === "live" ? (
                <button
                  type="button"
                  onClick={retryMic}
                  disabled={speech.listening}
                  className="underline decoration-red/40 underline-offset-4 disabled:opacity-50"
                >
                  {speech.listening
                    ? language === "hi"
                      ? "माइक्रोफ़ोन चालू है"
                      : "Microphone is on"
                    : language === "hi"
                      ? "माइक्रोफ़ोन फिर आज़माएं"
                      : "Retry microphone"}
                </button>
              ) : null}
              <button type="button" onClick={startDemo} className="underline decoration-red/40 underline-offset-4">
                {language === "hi" ? "सैंपल कॉल चलाएं" : "Use the sample call"}
              </button>
            </div>
          </div>
        ) : null}

        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
          <aside className="order-1 lg:order-2">
            <div className="slip border border-ink/25">
              <div className="px-5 pt-5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="mono-label text-[14px] font-bold text-red">{language === "hi" ? "कवच स्लिप" : "Kavach slip"}</span>
                  <span className="mono text-[14px] font-bold tracking-[0.1em] text-red">{slipRef}</span>
                </div>
                <div className="mt-2">
                  <RiskMeter score={finalRisk.score} level={finalRisk.level} language={language} />
                </div>
              </div>

              <section className="mt-5 border-t border-dotted border-line-strong px-5 pb-4 pt-3">
                <div className="flex items-baseline justify-between">
                  <span className="mono-label text-[15px] font-bold text-carbon underline decoration-red decoration-2 underline-offset-4">{language === "hi" ? "आरोप" : "Charges"}</span>
                  <span className="mono text-[15px] font-bold text-red">{flags.length}</span>
                </div>
                {flags.length > 0 ? (
                  <ul className="mt-1">
                    {flags.slice(0, 5).map((flag) => (
                      <li key={flag.id} className="flex items-baseline gap-3 py-1.5 text-[16px]">
                        <span>{language === "hi" ? flag.labelHi : flag.label}</span>
                        <span className="leader" aria-hidden="true" />
                        <span className="mono text-[14px] text-red">+{flag.weight}</span>
                      </li>
                    ))}
                  </ul>
                ) : phase === "ended" ? (
                  <p className="mt-2 text-sm leading-6 text-carbon">
                    {language === "hi" ? "अभी कोई जाना-पहचाना पैटर्न नहीं मिला।" : "No known pattern yet."}
                  </p>
                ) : null}
                {flags.length > 5 ? (
                  <p className="mono mt-2 text-[11px] uppercase tracking-[0.08em] text-carbon">
                    {language === "hi"
                      ? `+ ${flags.length - 5} और मर्चेंट कॉपी में`
                      : `+ ${flags.length - 5} more in the merchant copy`}
                  </p>
                ) : null}
              </section>

              {phase === "ended" ? (
                <FinalReview review={review} state={reviewState} language={language} />
              ) : null}

              {phase === "ended" ? (
                <ActionBar
                  language={language}
                  callerNumber={callerNumber}
                  onCallerNumber={setCallerNumber}
                  score={finalRisk.score}
                  level={finalRisk.level}
                  summary={review?.summary ?? (language === "hi" ? "कवच ने यह कॉल संदिग्ध बताई।" : "Kavach flagged this call as suspicious.")}
                  advice={review?.advice ?? ""}
                />
              ) : null}

              <CoachPanel
                coach={shownCoach}
                level={finalRisk.level}
                language={language}
                ended={phase === "ended"}
                muted={muted}
                onToggleMute={toggleMute}
              />

              <section className="px-5 py-4">
                <button
                  type="button"
                  onClick={() => {
                    if (!slipLink) {
                      if (slipFailed) setSlipAttempt((count) => count + 1);
                      return;
                    }
                    setEvidenceOpen(true);
                  }}
                  disabled={lines.length === 0 || (!slipLink && !slipFailed)}
                  className="btn-primary w-full justify-between"
                >
                  {slipLink
                    ? language === "hi"
                      ? "मर्चेंट कॉपी खोलें"
                      : "Open merchant copy"
                    : slipFailed
                      ? language === "hi"
                        ? "लिंक बनाएँ"
                        : "Create the link"
                      : phase === "ended"
                        ? language === "hi"
                          ? "लिंक तैयार हो रहा है"
                          : "Preparing the link"
                        : language === "hi"
                          ? "रसीद कॉल के बाद"
                          : "Receipt after the call"}
                  <ReceiptIcon />
                </button>
              </section>

              <div className="slip-edge flex flex-col items-center gap-2 px-5 pb-4 pt-4">
                {slipLink ? (
                  <QRCodeSVG
                    value={slipLink}
                    size={120}
                    bgColor="#fbfbf6"
                    fgColor="#151713"
                    level="L"
                    role="img"
                    aria-label="Receipt link QR code"
                    title="Receipt link"
                  />
                ) : null}
                <span className="mono text-[14px] font-bold tracking-[0.1em] text-red">{slipRef}</span>
              </div>
            </div>
          </aside>

          <div className="order-2 min-w-0 lg:order-1">
            <TranscriptView
              lines={lines}
              interim={interim}
              language={language}
              active={phase === "active"}
              ended={phase === "ended"}
              reveal={reveal}
            />
          </div>
        </div>
      </main>

      <EvidenceDialog
        open={evidenceOpen}
        pack={pack}
        copied={copied}
        callerNumber={callerNumber}
        slipLink={slipLink}
        onCallerNumber={setCallerNumber}
        onClose={closeEvidence}
        onCopy={copyComplaint}
        onDownloadJson={downloadJson}
        onDownloadTxt={downloadTxt}
      />
    </div>
  );
}
