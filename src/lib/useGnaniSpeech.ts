"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Lang } from "./coach";
import { encodeWav } from "./wav";

interface UseGnaniSpeechOptions {
  lang: Lang;
  onFinal: (text: string) => void;
  onError: (message: string) => void;
  onLevel?: (rms: number) => void;
}

const CHUNK_SECONDS = 3;
const MIN_CHUNK_SECONDS = 2;
const SILENCE_RMS = 0.012;
const SILENCE_SECONDS = 0.6;
const MAX_FAILURES = 3;

export function useGnaniSpeech(options: UseGnaniSpeechOptions) {
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);

  const optionsRef = useRef(options);
  optionsRef.current = options;

  const activeRef = useRef(false);
  const uploadingRef = useRef(false);
  const queueRef = useRef<Blob[]>([]);
  const previousRef = useRef("");
  const failuresRef = useRef(0);
  const pendingRef = useRef<Float32Array[]>([]);
  const pendingSamplesRef = useRef(0);
  const silenceSamplesRef = useRef(0);
  const sampleRateRef = useRef(16000);
  const mediaRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const runIdRef = useRef(0);

  const pumpRef = useRef<() => void>(() => {});

  const stop = useCallback(() => {
    runIdRef.current += 1;
    activeRef.current = false;
    queueRef.current = [];
    pendingRef.current = [];
    pendingSamplesRef.current = 0;
    silenceSamplesRef.current = 0;
    uploadingRef.current = false;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const processor = processorRef.current;
    if (processor) {
      processor.onaudioprocess = null;
      processor.disconnect();
      processorRef.current = null;
    }

    sourceRef.current?.disconnect();
    sourceRef.current = null;

    mediaRef.current?.getTracks().forEach((track) => track.stop());
    mediaRef.current = null;

    const context = contextRef.current;
    contextRef.current = null;
    if (context && context.state !== "closed") {
      void context.close().catch(() => {});
    }

    setListening(false);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const AudioCtor = window.AudioContext
      ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!navigator.mediaDevices?.getUserMedia || !AudioCtor) {
      setSupported(false);
    }
  }, []);

  useEffect(() => stop, [stop]);

  const pump = useCallback(async () => {
    if (uploadingRef.current) return;
    const blob = queueRef.current.shift();
    if (!blob) return;

    uploadingRef.current = true;
    try {
      const form = new FormData();
      form.append("audio", blob, "chunk.wav");
      form.append("language", optionsRef.current.lang);
      if (previousRef.current) form.append("previousText", previousRef.current);

      const response = await fetch("/api/transcribe", { method: "POST", body: form });
      if (response.status === 503) {
        stop();
        optionsRef.current.onError(
          "Gnani is not configured on this server. Add GNANI_API_KEY to .env.local and restart, or use the sample call.",
        );
        return;
      }
      if (!response.ok) throw new Error("transcription failed");

      const data = (await response.json()) as { transcript?: string };
      failuresRef.current = 0;

      const text = (data.transcript ?? "").trim();
      if (text && activeRef.current) {
        previousRef.current = `${previousRef.current} ${text}`.trim().slice(-600);
        optionsRef.current.onFinal(text);
      }
    } catch {
      failuresRef.current += 1;
      if (failuresRef.current >= MAX_FAILURES) {
        stop();
        optionsRef.current.onError(
          "Gnani transcription is not answering. Check the API key and connection, then retry or use the sample call.",
        );
        return;
      }
    } finally {
      uploadingRef.current = false;
      if (queueRef.current.length > 0) void pumpRef.current();
    }
  }, [stop]);

  const flush = useCallback(() => {
    if (pendingSamplesRef.current === 0) return;
    const blob = encodeWav(pendingRef.current, sampleRateRef.current);
    pendingRef.current = [];
    pendingSamplesRef.current = 0;
    silenceSamplesRef.current = 0;
    queueRef.current.push(blob);
    void pump();
  }, [pump]);

  useEffect(() => {
    pumpRef.current = () => {
      void pump();
    };
  }, [pump]);

  const start = useCallback(async () => {
    const AudioCtor = window.AudioContext
      ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!navigator.mediaDevices?.getUserMedia || !AudioCtor) {
      setSupported(false);
      optionsRef.current.onError(
        "This browser cannot capture audio. Use Chrome or Edge, or play the sample call.",
      );
      return;
    }

    stop();
    const runId = runIdRef.current;
    activeRef.current = true;
    failuresRef.current = 0;
    previousRef.current = "";

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: true,
        },
      });
    } catch (error) {
      activeRef.current = false;
      const name = error instanceof DOMException ? error.name : "";
      optionsRef.current.onError(
        name === "NotAllowedError" || name === "SecurityError"
          ? "Microphone permission was blocked. Allow the mic in your browser, or use the sample call."
          : name === "NotFoundError"
            ? "No microphone was found. Plug one in, or use the sample call."
            : "Live capture could not start. Check the microphone, or use the sample call.",
      );
      return;
    }

    if (!activeRef.current || runIdRef.current !== runId) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    mediaRef.current = stream;

    let context: AudioContext;
    try {
      context = new AudioCtor({ sampleRate: 16000 });
    } catch {
      context = new AudioCtor();
    }
    sampleRateRef.current = context.sampleRate;
    contextRef.current = context;
    void context.resume().catch(() => {});

    const source = context.createMediaStreamSource(stream);
    sourceRef.current = source;

    const processor = context.createScriptProcessor(4096, 1, 1);
    processorRef.current = processor;
    processor.onaudioprocess = (event) => {
      if (!activeRef.current) return;
      const samples = new Float32Array(event.inputBuffer.getChannelData(0));
      pendingRef.current.push(samples);
      pendingSamplesRef.current += samples.length;
      let sum = 0;
      for (let index = 0; index < samples.length; index += 1) sum += samples[index] * samples[index];
      const rms = Math.sqrt(sum / samples.length);
      silenceSamplesRef.current = rms < SILENCE_RMS ? silenceSamplesRef.current + samples.length : 0;
      optionsRef.current.onLevel?.(rms);
    };

    source.connect(processor);
    processor.connect(context.destination);

    timerRef.current = setInterval(() => {
      const rate = sampleRateRef.current;
      const full = pendingSamplesRef.current >= rate * CHUNK_SECONDS;
      const settled = pendingSamplesRef.current >= rate * MIN_CHUNK_SECONDS
        && silenceSamplesRef.current >= rate * SILENCE_SECONDS;
      if (full || settled) flush();
    }, 1000);

    setListening(true);
  }, [flush, stop]);

  return { supported, listening, start, stop };
}
