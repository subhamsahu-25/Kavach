"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  TEST_ACCOUNT_EMAIL,
  TEST_ACCOUNT_PASSWORD,
  isEmail,
  normalizeEmail,
  passwordProblem,
} from "@/lib/account";

type Mode = "signin" | "signup";

export function AuthForm({
  initialMode,
  next,
  ready,
  mailReady,
  restoring,
}: {
  initialMode: Mode;
  next: string;
  ready: boolean;
  mailReady: boolean;
  restoring: boolean;
}) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [unverified, setUnverified] = useState(false);
  const [checking, setChecking] = useState(restoring);
  const restoreStarted = useRef(false);

  useEffect(() => {
    if (!restoring || restoreStarted.current) return;
    restoreStarted.current = true;
    fetch("/api/auth/refresh", { method: "POST" })
      .then((response) => {
        if (response.ok) {
          window.location.replace(next);
          return;
        }
        setChecking(false);
        setError("Your session could not be restored. Sign in again.");
      })
      .catch(() => {
        setChecking(false);
        setError("Your session could not be restored. Sign in again.");
      });
  }, [restoring, next]);

  function switchMode(value: Mode) {
    if (value === mode) return;
    setMode(value);
    setError(null);
    setNotice(null);
    setUnverified(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !ready) return;

    const cleanEmail = normalizeEmail(email);
    if (!isEmail(cleanEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (mode === "signup") {
      const problem = passwordProblem(password);
      if (problem) {
        setError(problem);
        return;
      }
    } else if (password.length === 0) {
      setError("Enter your password.");
      return;
    }

    setBusy(true);
    setError(null);
    setNotice(null);
    setUnverified(false);
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        code?: string;
      } | null;
      if (!response.ok) {
        setError(data?.error ?? "Something went wrong. Try again.");
        setUnverified(data?.code === "unverified");
        return;
      }
      if (mode === "signup") {
        setSentTo(cleanEmail);
        setPassword("");
        return;
      }
      window.location.assign(next);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resend(target: string) {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/auth/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: target }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "Could not send the email.");
        return;
      }
      setNotice("Email sent again. Check your inbox.");
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const signingUp = mode === "signup";
  const showTestAccount = !signingUp && ready;

  return (
    <section className="slip border border-ink/25" aria-labelledby="auth-heading">
      <h2 id="auth-heading" className="sr-only">
        {sentTo ? "Check your inbox" : signingUp ? "Create an account" : "Sign in"}
      </h2>

      {checking ? (
        <div className="px-6 py-10 text-center" aria-live="polite">
          <p className="mono-label text-carbon">Session</p>
          <p className="display mt-3 text-[28px] leading-tight">Restoring your session…</p>
        </div>
      ) : sentTo ? (
        <div className="px-5 pb-6 pt-6">
          <p className="mono-label text-red">One more step</p>
          <p className="display mt-2 text-[30px] leading-[1.02]">Check your inbox.</p>
          <p className="mt-3 text-[15px] leading-6 text-carbon">
            We sent a verification link to{" "}
            <span className="mono break-all text-ink">{sentTo}</span>. It expires in 24 hours and
            works once.
          </p>
          {notice ? (
            <p aria-live="polite" className="mt-4 border border-safe bg-safe/5 px-3 py-2 text-[14px] leading-5 text-safe">
              {notice}
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="mt-4 border border-red bg-red/5 px-3 py-2 text-[14px] leading-5 text-red">
              {error}
            </p>
          ) : null}
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              void resend(sentTo);
            }}
            className="btn-primary mt-6 w-full"
          >
            {busy ? "Sending…" : "Resend email"}
          </button>
          <button
            type="button"
            className="btn-link mt-4 text-[13px]"
            onClick={() => {
              setSentTo(null);
              setMode("signin");
              setError(null);
              setNotice(null);
            }}
          >
            Back to sign in
          </button>
        </div>
      ) : (
        <>
          <div role="group" aria-label="Account mode" className="grid grid-cols-2 border-b border-ink">
            <button
              type="button"
              aria-pressed={!signingUp}
              onClick={() => switchMode("signin")}
              className={`mono-label px-4 py-3.5 text-center transition-colors ${
                signingUp ? "text-carbon hover:bg-paper hover:text-ink" : "bg-ink text-slip"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              aria-pressed={signingUp}
              onClick={() => switchMode("signup")}
              className={`mono-label border-l border-ink px-4 py-3.5 text-center transition-colors ${
                signingUp ? "bg-ink text-slip" : "text-carbon hover:bg-paper hover:text-ink"
              }`}
            >
              Create account
            </button>
          </div>

          {!ready ? (
            <p className="border-b border-amber bg-amber/5 px-4 py-3 text-[14px] leading-5 text-amber">
              The account system is not configured yet. Add <span className="mono">MONGODB_URI</span>,{" "}
              <span className="mono">ACCESS_TOKEN_SECRET</span> and{" "}
              <span className="mono">REFRESH_TOKEN_SECRET</span> to .env.local and restart the server.
            </p>
          ) : signingUp && !mailReady ? (
            <p className="border-b border-amber bg-amber/5 px-4 py-3 text-[14px] leading-5 text-amber">
              Email sending is not set up yet. Add <span className="mono">BREVO_API_KEY</span> and{" "}
              <span className="mono">MAIL_FROM</span> to the server to create accounts.
            </p>
          ) : null}

          <form className="px-5 pb-6 pt-5" onSubmit={submit} noValidate>
            <label className="block">
              <span className="mono-label text-carbon">Email</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="mt-2 w-full border border-line-strong bg-sheet px-3 py-2.5 text-[16px] text-ink placeholder:text-copy"
              />
            </label>

            <label className="mt-5 block">
              <span className="mono-label text-carbon">Password</span>
              <input
                type="password"
                name="password"
                autoComplete={signingUp ? "new-password" : "current-password"}
                required
                minLength={signingUp ? 8 : undefined}
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={signingUp ? "At least 8 characters" : "Your password"}
                className="mt-2 w-full border border-line-strong bg-sheet px-3 py-2.5 text-[16px] text-ink placeholder:text-copy"
              />
            </label>

            {notice ? (
              <p aria-live="polite" className="mt-4 border border-safe bg-safe/5 px-3 py-2 text-[14px] leading-5 text-safe">
                {notice}
              </p>
            ) : null}

            {error ? (
              <p role="alert" className="mt-4 border border-red bg-red/5 px-3 py-2 text-[14px] leading-5 text-red">
                {error}
              </p>
            ) : null}

            {unverified ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  void resend(normalizeEmail(email));
                }}
                className="btn-link mt-3 text-[13px]"
              >
                {busy ? "Sending…" : "Resend verification email"}
              </button>
            ) : null}

            <button
              type="submit"
              disabled={busy || !ready || (signingUp && !mailReady)}
              className="btn-primary mt-6 w-full"
            >
              {busy
                ? signingUp
                  ? "Creating account…"
                  : "Signing in…"
                : signingUp
                  ? "Create account"
                  : "Sign in"}
            </button>
          </form>
        </>
      )}

      {showTestAccount ? (
        <div className="border-t border-dotted border-line-strong px-5 py-4">
          <p className="mono-label text-carbon">Test account for judges</p>
          <div className="mono mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink">
            <span>{TEST_ACCOUNT_EMAIL}</span>
            <span>{TEST_ACCOUNT_PASSWORD}</span>
          </div>
          <button
            type="button"
            className="btn-link mt-2 text-[13px]"
            onClick={() => {
              setEmail(TEST_ACCOUNT_EMAIL);
              setPassword(TEST_ACCOUNT_PASSWORD);
              setError(null);
              setUnverified(false);
            }}
          >
            Fill test account
          </button>
        </div>
      ) : null}

      <div className="border-t border-dotted border-line-strong px-5 py-4">
        <Link href="/" className="btn-link text-[13px]">
          Back to landing
        </Link>
      </div>
    </section>
  );
}
