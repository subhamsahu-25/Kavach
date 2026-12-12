"use client";

import Link from "next/link";
import { ArrowIcon } from "./icons";
import PillNav, { type PillNavItem } from "./PillNav";

const LANDING_ITEMS: PillNavItem[] = [
  { label: "How it works", href: "/#how" },
  { label: "Charges", href: "/#tactics" },
  { label: "Privacy", href: "/#privacy" },
  { label: "Open console", href: "/call", icon: <ArrowIcon className="h-3.5 w-3.5" /> },
];

export function SiteHeader({ mode = "landing" }: { mode?: "landing" | "console" }) {
  return (
    <header className="relative z-30 border-t-[3px] border-t-navy border-b border-b-line bg-paper">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5">
        <Link href="/" className="flex flex-none items-baseline gap-2.5">
          <span className="display text-[22px] tracking-[-0.02em]">Kavach</span>
          <span className="text-sm text-carbon">कवच</span>
        </Link>

        {mode === "landing" ? (
          <div className="flex min-w-0 flex-1 justify-end [overflow-x:clip]">
            <PillNav
              items={LANDING_ITEMS}
              linkComponent={Link}
              layout="joined"
              size="md"
              theme="dark"
              surface="solid"
              barColor="#13294b"
              itemStyle="plain"
              hoverEffect="glide"
              indicator="pill"
              highlightColor="#ff002a"
              highlightTextColor="#ffffff"
              collapse="auto"
              ariaLabel="Main"
            />
          </div>
        ) : null}
      </div>
    </header>
  );
}
