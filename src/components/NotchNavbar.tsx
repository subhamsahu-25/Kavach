"use client";

import Link from "next/link";
import { useState } from "react";

const LEFT_ITEMS = [
  { id: "how", label: "How it works", href: "/#how" },
  { id: "tactics", label: "Charges", href: "/#tactics" },
];

const RIGHT_ITEMS = [
  { id: "privacy", label: "Privacy", href: "/#privacy" },
  { id: "console", label: "Open console", href: "/call" },
];

const ALL_ITEMS = [...LEFT_ITEMS, ...RIGHT_ITEMS];

function Corner({ side }: { side: "left" | "right" }) {
  return (
    <div className={`relative h-full w-[50px] shrink-0 ${side === "right" ? "-ml-px" : ""}`}>
      <div
        className="absolute inset-0 bg-white"
        style={{
          clipPath:
            side === "left"
              ? "path('M0 0 H50 V41.75 C25 41.75 25 25.5 0 25.5 Z')"
              : "path('M0 0 H50 V25.5 C25 25.5 25 41.75 0 41.75 Z')",
        }}
      />
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 50 44" aria-hidden="true">
        <path
          d={side === "left" ? "M0 25.5 C25 25.5 25 41.75 50 41.75" : "M0 41.75 C25 41.75 25 25.5 50 25.5"}
          fill="none"
          stroke="var(--color-red)"
          strokeWidth="4.5"
        />
      </svg>
    </div>
  );
}

export function NotchNavbar() {
  const [active, setActive] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const linkClass = (id: string) =>
    `mono text-[13px] font-semibold uppercase tracking-[0.1em] whitespace-nowrap transition-colors ${
      active === id ? "text-red" : "text-ink/65 hover:text-ink"
    }`;

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-30 flex h-11">
        <div className="relative min-w-0 flex-1">
          <div className="absolute inset-x-0 top-0 h-[27px] bg-white" />
          <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden="true">
            <line x1="0" y1="25.5" x2="100%" y2="25.5" stroke="var(--color-red)" strokeWidth="4.5" />
          </svg>
        </div>

        <div className="relative z-10 -ml-px flex h-11 shrink-0">
          <Corner side="left" />

          <div className="relative -ml-px h-full min-w-0 flex-1">
            <div className="absolute inset-0 bg-white">
              <svg className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden="true">
                <line x1="0" y1="41.75" x2="100%" y2="41.75" stroke="var(--color-red)" strokeWidth="4.5" />
              </svg>
            </div>

            <div className="relative flex h-full w-full items-center justify-between px-3 md:px-8">
              <nav className="hidden shrink-0 gap-7 md:flex" aria-label="Main">
                {LEFT_ITEMS.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setActive(item.id)}
                    aria-current={active === item.id ? "location" : undefined}
                    className={linkClass(item.id)}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>

              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="p-1 text-ink/70 transition-colors hover:text-ink md:hidden"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen}
                aria-controls="notch-menu"
              >
                <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  {menuOpen ? (
                    <path d="M5 5 L15 15 M15 5 L5 15" strokeLinecap="square" />
                  ) : (
                    <path d="M3 5 H17 M3 10 H17 M3 15 H17" strokeLinecap="square" />
                  )}
                </svg>
              </button>

              <div className="mx-[22px] flex shrink-0 justify-center md:mx-[30px]">
                <Link href="/" className="flex items-baseline" onClick={() => setActive(null)}>
                  <span className="display text-[24px] tracking-[-0.02em] text-red">Kavach</span>
                </Link>
              </div>

              <nav className="hidden shrink-0 gap-7 md:flex" aria-label="Sections">
                {RIGHT_ITEMS.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setActive(item.id)}
                    aria-current={active === item.id ? "location" : undefined}
                    className={linkClass(item.id)}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>

              <span className="w-7 shrink-0 md:hidden" aria-hidden="true" />
            </div>
          </div>

          <Corner side="right" />
        </div>

        <div className="relative -ml-px min-w-0 flex-1">
          <div className="absolute inset-x-0 top-0 h-[27px] bg-white" />
          <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden="true">
            <line x1="0" y1="25.5" x2="100%" y2="25.5" stroke="var(--color-red)" strokeWidth="4.5" />
          </svg>
        </div>
      </header>

      {menuOpen ? (
        <div id="notch-menu" className="fixed inset-x-0 top-11 z-40 border-b border-red bg-white p-4 md:hidden">
          <nav className="flex flex-col" aria-label="Menu">
            {ALL_ITEMS.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => {
                  setActive(item.id);
                  setMenuOpen(false);
                }}
                aria-current={active === item.id ? "location" : undefined}
                className={`mono border-b border-line-strong px-1 py-3 text-[13px] font-semibold uppercase tracking-[0.1em] ${
                  active === item.id ? "text-red" : "text-ink"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </>
  );
}
