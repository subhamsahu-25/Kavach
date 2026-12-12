"use client";

import Link from "next/link";
import { NotchNavbar } from "./NotchNavbar";

export function SiteHeader({ mode = "landing", userEmail }: { mode?: "landing" | "console"; userEmail?: string }) {
  if (mode === "landing") return <NotchNavbar />;

  return (
    <header className="relative z-30 border-t-[3px] border-t-navy border-b border-b-line bg-paper">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5">
        <Link href="/" className="flex flex-none items-baseline">
          <span className="display text-[22px] tracking-[-0.02em]">Kavach</span>
        </Link>

        {userEmail ? (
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
      </div>
    </header>
  );
}
