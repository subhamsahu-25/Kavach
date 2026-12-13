"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Lang } from "./coach";

interface SpeechAlternative {
  transcript: string;
}

interface SpeechResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechAlternative;
}

interface SpeechResultList {
  readonly length: number;
  [index: number]: SpeechResult;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: SpeechResultList;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  }
}

interface UseLiveSpeechOptions {
  lang: Lang;
  onFinal: (text: string) => void;
  onInterim: (text: string) => void;
  onError: (message: string) => void;
}

const TERMINAL_ERRORS = new Set([
  "not-allowed",
  "service-not-allowed",
  "audio-capture",
  "network",
  "language-not-supported",
]);

const HINT_AFTER_SILENT_SESSIONS = 3;

function errorMessage(code: string): string {
  if (code === "not-allowed" || code === "service-not-allowed") {
    return "Microphone permission was blocked. Allow the mic in your browser, or use the sample call.";
  }
  if (code === "audio-capture") {
    return "The microphone could not be opened. If this device is on a call, the system locks it during the call: use a second device, or the sample call.";
  }
  if (code === "network") {
    return "The browser speech service could not be reached. Check your connection, or use the sample call.";
  }
  if (code === "language-not-supported") {
    return "This browser does not support the selected speech language. Try English, or use the sample call.";
  }
  return `Speech recognition stopped (${code}). You can retry or use the sample call.`;
}

export function useLiveSpeech(options: UseLiveSpeechOptions) {
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);

  const optionsRef = useRef(options);
  optionsRef.current = options;

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const activeRef = useRef(false);
  const manualStopRef = useRef(false);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restartCountRef = useRef(0);
  const generationRef = useRef(0);
  const silentHintRef = useRef(false);

  const teardown = useCallback(() => {
    generationRef.current += 1;
    manualStopRef.current = true;
    activeRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    const recognition = recognitionRef.current;
    if (recognition) {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      try {
        recognition.abort();
      } catch {
        recognitionRef.current = null;
      }
    }
    recognitionRef.current = null;
  }, []);

  useEffect(() => {
    setSupported(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
    return () => teardown();
  }, [teardown]);

  const stop = useCallback(() => {
    teardown();
    setListening(false);
    optionsRef.current.onInterim("");
  }, [teardown]);

  const start = useCallback(() => {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) {
      setSupported(false);
      optionsRef.current.onError("Live speech is not supported in this browser. Use Chrome or Edge, or play the sample call.");
      return;
    }

    teardown();
    const generation = generationRef.current;
    restartCountRef.current = 0;
    silentHintRef.current = false;
    manualStopRef.current = false;
    activeRef.current = true;
    optionsRef.current.onInterim("");

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = optionsRef.current.lang === "hi" ? "hi-IN" : "en-IN";

    recognition.onresult = (event) => {
      if (generation !== generationRef.current || !activeRef.current) return;
      restartCountRef.current = 0;
      silentHintRef.current = false;

      let finalText = "";
      let interimText = "";

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) finalText += `${transcript} `;
        else interimText += ` ${transcript}`;
      }

      const cleanFinal = finalText.trim();
      if (cleanFinal) optionsRef.current.onFinal(cleanFinal);
      optionsRef.current.onInterim(interimText.trim());
    };

    recognition.onerror = (event) => {
      if (generation !== generationRef.current) return;
      if (event.error === "aborted" || event.error === "no-speech") return;
      optionsRef.current.onError(errorMessage(event.error));
      if (TERMINAL_ERRORS.has(event.error)) {
        manualStopRef.current = true;
        activeRef.current = false;
        setListening(false);
        if (restartTimerRef.current) {
          clearTimeout(restartTimerRef.current);
          restartTimerRef.current = null;
        }
        try {
          recognition.abort();
        } catch {
          return;
        }
      }
    };

    recognition.onend = () => {
      if (generation !== generationRef.current) return;
      if (manualStopRef.current || !activeRef.current) return;
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      restartCountRef.current += 1;
      if (restartCountRef.current >= HINT_AFTER_SILENT_SESSIONS && !silentHintRef.current) {
        silentHintRef.current = true;
        optionsRef.current.onError(
          "The browser speech service has returned nothing for about 30 seconds. Kavach keeps listening. If the mic meter moves, the service is the problem, not your mic. Use the sample call, or set GNANI_API_KEY to switch live audio to Gnani.",
        );
      }
      restartTimerRef.current = setTimeout(() => {
        restartTimerRef.current = null;
        if (generation !== generationRef.current || !activeRef.current) return;
        try {
          recognition.start();
        } catch {
          activeRef.current = false;
          setListening(false);
          optionsRef.current.onError("Speech recognition could not restart. Tap retry, or use the sample call.");
        }
      }, 350);
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setListening(true);
    } catch {
      activeRef.current = false;
      setListening(false);
      recognitionRef.current = null;
      optionsRef.current.onError("Speech recognition could not start. Tap retry, or use the sample call.");
    }
  }, [teardown]);

  return { supported, listening, start, stop };
}
