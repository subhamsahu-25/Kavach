"use client";

import { gsap } from "gsap";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

const HEADLINE = "The call is trying to charge you. Decline it.";
const SPEED = 80;

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function HeroHeadline() {
  const chars = useMemo(() => Array.from(HEADLINE), []);
  const [revealed, setRevealed] = useState(0);
  const [reduced, setReduced] = useState(false);
  const rootRef = useRef<HTMLHeadingElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);
  const blinkRef = useRef<HTMLSpanElement>(null);
  const placeRef = useRef<() => void>(() => {});

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reduced) {
      setRevealed(chars.length);
      return;
    }
    if (revealed >= chars.length) return;
    const timeout = setTimeout(() => setRevealed((value) => value + 1), SPEED);
    return () => clearTimeout(timeout);
  }, [revealed, chars.length, reduced]);

  useIsoLayoutEffect(() => {
    placeRef.current = () => {
      const root = rootRef.current;
      const cursor = cursorRef.current;
      if (!root || !cursor) return;
      const done = revealed >= chars.length;
      const char = root.querySelector<HTMLElement>(`[data-i="${done ? chars.length - 1 : revealed}"]`);
      if (!char) return;
      const box = root.getBoundingClientRect();
      const rect = char.getBoundingClientRect();
      gsap.set(cursor, { x: (done ? rect.right : rect.left) - box.left, y: rect.top - box.top });
    };
    placeRef.current();
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => placeRef.current());
    observer.observe(root);
    document.fonts?.ready.then(() => placeRef.current());
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const blink = blinkRef.current;
    if (!blink || reduced) return;
    gsap.set(blink, { opacity: 1 });
    const tween = gsap.to(blink, {
      opacity: 0,
      duration: 0.45,
      delay: 0.7,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
    });
    return () => {
      tween.kill();
      gsap.set(blink, { opacity: 1 });
    };
  }, [reduced]);

  return (
    <h1
      ref={rootRef}
      className="display relative max-w-[13ch] whitespace-pre-wrap text-[clamp(2.6rem,6.4vw,4.6rem)] leading-[0.96]"
    >
      <span className="sr-only">{HEADLINE}</span>
      <span aria-hidden="true">
        {chars.map((char, index) => (
          <span key={index} data-i={index} style={{ visibility: index < revealed ? "visible" : "hidden" }}>
            {char}
          </span>
        ))}
      </span>
      <span ref={cursorRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0">
        <span ref={blinkRef} className="ml-1 inline-block" style={{ color: "#ff002a" }}>
          |
        </span>
      </span>
    </h1>
  );
}
