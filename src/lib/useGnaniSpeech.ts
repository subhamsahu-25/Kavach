"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Lang } from "./coach";
import { encodeWav } from "./wav";

interface UseGnaniSpeechOptions {
  lang: Lang;
  onFinal: (text: string) => void;
  onError: (message: string) => void;
  onLevel?: (rms: number) => void;
  onInterim?: (text: string) => void;
}

const CHUNK_SECONDS = 3;
const MIN_CHUNK_SECONDS = 2;
const SILENCE_RMS = 0.012;
const SILENCE_SECONDS = 0.6;
const SILENCE_COMMIT_SECONDS = 0.5;
const FORCE_COMMIT_SECONDS = 2;
const MAX_FAILURES = 3;
const STREAM_RATES = new Set([8000, 16000, 44100, 48000]);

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
  const socketRef = useRef<WebSocket | null>(null);
  const streamingRef = useRef(false);
  const speechSeenRef = useRef(false);
  const speechSamplesRef = useRef(0);

  const pumpRef = useRef<() => void>(() => {});

  const stop = useCallback(() => {
    runIdRef.current += 1;
    activeRef.current = false;
    queueRef.current = [];
    pendingRef.current = [];
    pendingSamplesRef.current = 0;
    silenceSamplesRef.current = 0;
    uploadingRef.current = false;
    streamingRef.current = false;
    speechSeenRef.current = false;
    speechSamplesRef.current = 0;

    const socket = socketRef.current;
    socketRef.current = null;
    if (socket) {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onerror = null;
      socket.onclose = null;
      try {
        socket.close();
      } catch {}
    }

    optionsRef.current.onInterim?.("");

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

  const openStream = useCallback(
    (rate: number, runId: number): Promise<boolean> =>
      new Promise((resolve) => {
        if (!STREAM_RATES.has(rate) || typeof window === "undefined") {
          resolve(false);
          return;
        }
        const protocol = window.location.protocol === "https:" ? "wss" : "ws";
        const params = new URLSearchParams({
          language: optionsRef.current.lang,
          rate: String(rate),
        });
        let socket: WebSocket;
        try {
          socket = new WebSocket(`${protocol}://${window.location.host}/ws/stt?${params.toString()}`);
        } catch {
          resolve(false);
          return;
        }

        let settled = false;
        const timer = setTimeout(() => {
          try {
            socket.close();
          } catch {}
          finish(false);
        }, 2500);
        function finish(ok: boolean) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (!ok) {
            try {
              socket.close();
            } catch {}
          }
          resolve(ok);
        }

        socket.onopen = () => {
          if (!activeRef.current || runIdRef.current !== runId) {
            try {
              socket.close();
            } catch {}
            finish(false);
            return;
          }
          socketRef.current = socket;
          streamingRef.current = true;
          finish(true);
        };
        socket.onmessage = (event) => {
          let message: { type?: string; text?: string; is_final?: boolean };
          try {
            message = JSON.parse(String(event.data));
          } catch {
            return;
          }
          if (message.type !== "transcript" || typeof message.text !== "string") return;
          const text = message.text.trim();
          if (!text) return;
          if (message.is_final === false) {
            optionsRef.current.onInterim?.(text);
          } else {
            optionsRef.current.onInterim?.("");
            optionsRef.current.onFinal(text);
          }
        };
        socket.onerror = () => finish(false);
        socket.onclose = () => {
          socketRef.current = null;
          if (!settled) {
            finish(false);
            return;
          }
          if (streamingRef.current && activeRef.current) {
            streamingRef.current = false;
            stop();
            optionsRef.current.onError(
              "The live stream dropped. Press retry, or use the sample call.",
            );
          }
        };
      }),
    [stop],
  );

  const sendPcm = useCallback((samples: Float32Array) => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    const pcm = new Int16Array(samples.length);
    for (let index = 0; index < samples.length; index += 1) {
      const sample = Math.max(-1, Math.min(1, samples[index]));
      pcm[index] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    }
    socket.send(pcm.buffer);
  }, []);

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
    speechSeenRef.current = false;
    silenceSamplesRef.current = 0;
    speechSamplesRef.current = 0;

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
            : "Live capture could not start. If this device is on a call, the system locks the mic: use a second device, or the sample call.",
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

    const streaming = await openStream(context.sampleRate, runId);
    if (!activeRef.current || runIdRef.current !== runId) return;

    const processor = context.createScriptProcessor(streaming ? 1024 : 4096, 1, 1);
    processorRef.current = processor;
    processor.onaudioprocess = (event) => {
      if (!activeRef.current) return;
      const samples = new Float32Array(event.inputBuffer.getChannelData(0));
      let sum = 0;
      for (let index = 0; index < samples.length; index += 1) sum += samples[index] * samples[index];
      const rms = Math.sqrt(sum / samples.length);
      optionsRef.current.onLevel?.(rms);
      if (streamingRef.current) {
        sendPcm(samples);
        const socket = socketRef.current;
        const open = Boolean(socket && socket.readyState === WebSocket.OPEN);
        if (rms < SILENCE_RMS) {
          silenceSamplesRef.current += samples.length;
          if (
            open &&
            socket &&
            speechSeenRef.current &&
            silenceSamplesRef.current >= sampleRateRef.current * SILENCE_COMMIT_SECONDS
          ) {
            socket.send(JSON.stringify({ type: "commit" }));
            speechSeenRef.current = false;
            silenceSamplesRef.current = 0;
            speechSamplesRef.current = 0;
          }
        } else {
          speechSeenRef.current = true;
          silenceSamplesRef.current = 0;
          speechSamplesRef.current += samples.length;
          if (
            open &&
            socket &&
            speechSamplesRef.current >= sampleRateRef.current * FORCE_COMMIT_SECONDS
          ) {
            socket.send(JSON.stringify({ type: "commit" }));
            speechSeenRef.current = false;
            speechSamplesRef.current = 0;
            silenceSamplesRef.current = 0;
          }
        }
      } else {
        pendingRef.current.push(samples);
        pendingSamplesRef.current += samples.length;
        silenceSamplesRef.current = rms < SILENCE_RMS ? silenceSamplesRef.current + samples.length : 0;
      }
    };

    source.connect(processor);
    processor.connect(context.destination);

    if (!streamingRef.current) {
      timerRef.current = setInterval(() => {
        const rate = sampleRateRef.current;
        const full = pendingSamplesRef.current >= rate * CHUNK_SECONDS;
        const settled = pendingSamplesRef.current >= rate * MIN_CHUNK_SECONDS
          && silenceSamplesRef.current >= rate * SILENCE_SECONDS;
        if (full || settled) flush();
      }, 1000);
    }

    setListening(true);
  }, [flush, openStream, sendPcm, stop]);

  return { supported, listening, start, stop };
}
