"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowIcon } from "./icons";
import PillNav, { type PillNavItem } from "./PillNav";

const LANDING_ITEMS: PillNavItem[] = [
  { label: "How it works", href: "/#how" },
  { label: "Charges", href: "/#tactics" },
  { label: "Privacy", href: "/#privacy" },
  { label: "Open console", href: "/call", icon: <ArrowIcon className="h-3.5 w-3.5" /> },
];

export function SiteHeader({ mode = "landing", userEmail }: { mode?: "landing" | "console"; userEmail?: string }) {
  const pathname = usePathname();
  const pinned = pathname === "/";

  return (
    <header
      className={`${pinned ? "sticky top-0" : "relative"} z-30 border-t-[3px] border-t-navy border-b border-b-line bg-paper`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5">
        <Link href="/" className="flex flex-none items-baseline">
          <span className="display text-[22px] tracking-[-0.02em]">Kavach</span>
        </Link>

        {mode === "console" && userEmail ? (
          <div className="flex min-w-0 flex-1 items-center justify-end gap-3">
            <span className="mono min-w-0 truncate text-[11px] text-copy">{userEmail}</span>
            <button
              type="button"
              onClick={() => {
                void fetch("/api/auth/signout", { method: "POST" })
                  .catch(() => undefined)
                  .finally(() => window.location.assign("/"));
              }}
              className="mono shrink-0 border border-ink px-3 py-1.5 text-[11px] uppercase tracking-[0.1em] transition-colors hover:border-red hover:bg-red hover:text-white focus-visible:border-red focus-visible:bg-red focus-visible:text-white focus-visible:no-underline"
            >
              Sign out
            </button>
          </div>
        ) : null}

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
