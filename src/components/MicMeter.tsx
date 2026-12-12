"use client";

import { useEffect, useRef, useState } from "react";
import { Lang } from "@/lib/coach";

const BAR_COUNT = 5;

export function MicMeter({ active, language }: { active: boolean; language: Lang }) {
  const [level, setLevel] = useState(0);
  const [quiet, setQuiet] = useState(false);
  const peakRef = useRef(0);

  useEffect(() => {
    setLevel(0);
    setQuiet(false);
    peakRef.current = 0;
    if (!active || typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return;

    let cancelled = false;
    let stream: MediaStream | null = null;
    let context: AudioContext | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    const startedAt = Date.now();

    const arm = async () => {
      try {
        const next = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: true,
          },
        });
        if (cancelled) {
          next.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = next;
        const Ctor = window.AudioContext
          ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        context = new Ctor();
        const source = context.createMediaStreamSource(next);
        const analyser = context.createAnalyser();
        analyser.fftSize = 1024;
        source.connect(analyser);
        const samples = new Float32Array(analyser.fftSize);

        timer = setInterval(() => {
          analyser.getFloatTimeDomainData(samples);
          let sum = 0;
          for (let index = 0; index < samples.length; index += 1) sum += samples[index] * samples[index];
          const rms = Math.sqrt(sum / samples.length);
          peakRef.current = Math.max(peakRef.current, rms);
          setLevel(Math.min(1, rms * 9));
          if (rms > 0.02) setQuiet(false);
          else if (Date.now() - startedAt > 8000 && peakRef.current < 0.02) setQuiet(true);
        }, 120);
      } catch {}
    };

    void arm();

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
      if (context && context.state !== "closed") void context.close().catch(() => {});
    };
  }, [active]);

  return (
    <span className="mono flex items-center gap-2 text-[11px] uppercase tracking-[0.1em] text-carbon">
      <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">
        {Array.from({ length: BAR_COUNT }).map((_, index) => (
          <span
            key={index}
            className={`w-[3px] ${quiet ? "bg-amber" : "bg-ink"}`}
            style={{ height: 3 + Math.round(level * 9 * ((index + 1) / BAR_COUNT)) }}
          />
        ))}
      </span>
      {quiet ? (
        <span className="normal-case tracking-normal text-amber">
          {language === "hi" ? "माइक पर आवाज़ नहीं" : "No sound at mic"}
        </span>
      ) : (
        <span>{language === "hi" ? "माइक" : "Mic"}</span>
      )}
    </span>
  );
}
