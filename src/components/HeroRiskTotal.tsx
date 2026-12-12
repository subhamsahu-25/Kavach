"use client";

import { animate, type AnimationPlaybackControls } from "motion/react";
import { useEffect, useRef, useState } from "react";
import CountUp from "@/components/CountUp";

const SEGMENTS = 20;
const DURATION = 1.5;
const EASE: [number, number, number, number] = [0.33, 1, 0.68, 1];

interface HeroRiskTotalProps {
  score: number;
  state: string;
  stateClass: string;
  fillClass: string;
}

export function HeroRiskTotal({ score, state, stateClass, fillClass }: HeroRiskTotalProps) {
  const target = Math.round((score / 100) * SEGMENTS);
  const [filled, setFilled] = useState(0);
  const controlsRef = useRef<AnimationPlaybackControls | null>(null);

  useEffect(() => () => controlsRef.current?.stop(), []);

  const startBar = () => {
    controlsRef.current?.stop();
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setFilled(target);
      return;
    }
    setFilled(0);
    controlsRef.current = animate(0, target, {
      duration: DURATION,
      ease: EASE,
      onUpdate: (value) => setFilled(Math.round(value)),
      onComplete: () => setFilled(target),
    });
  };

  return (
    <div className="px-5 pt-5">
      <div className="flex items-baseline justify-between">
        <span className="mono-label text-[13px] font-bold text-carbon">Risk total</span>
        <span className={`mono text-[13px] font-bold uppercase tracking-[0.08em] ${stateClass}`}>{state}</span>
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="mono inline-block w-[3ch] text-[64px] font-medium leading-[0.85] tracking-[-0.05em]">
          <CountUp to={score} duration={DURATION} onStart={startBar} />
        </span>
        <span className="mono text-xs text-carbon">/ 100</span>
      </div>
      <div className="mt-4 flex gap-[3px]" aria-hidden="true">
        {Array.from({ length: SEGMENTS }).map((_, index) => (
          <span
            key={index}
            className={`h-3.5 flex-1 border ${index < filled ? `border-transparent ${fillClass}` : "border-line-strong"}`}
          />
        ))}
      </div>
      <div className="mono mt-1.5 flex justify-between text-[11px] text-carbon">
        <span>0</span>
        <span>25</span>
        <span>40</span>
        <span>100</span>
      </div>
    </div>
  );
}
