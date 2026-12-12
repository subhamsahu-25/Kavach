import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export const dynamic = "force-dynamic";

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; status?: string }>;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";
  const failed = params.status === "failed";
  const valid = /^[0-9a-f]{64}$/.test(token);

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader mode="console" />
      <main className="mx-auto max-w-2xl px-5 py-12 sm:py-20">
        <section className="slip border border-ink/25 px-6 py-8 sm:px-10 sm:py-10">
          <p className="mono-label text-red">Email check</p>
          <h1 className="display mt-3 text-[38px] leading-[1] sm:text-[48px]">
            {failed ? (
              <>
                This link
                <br />
                did not work.
              </>
            ) : (
              <>
                Confirm
                <br />
                your email.
              </>
            )}
          </h1>

          {failed ? (
            <>
              <p className="mt-5 max-w-md text-[16px] leading-7 text-carbon">
                It may have expired or it was already used once. Sign in and resend the email to get a
                fresh link.
              </p>
              <Link href="/auth" className="btn-primary mt-7 inline-block">
                Go to sign in
              </Link>
            </>
          ) : valid ? (
            <>
              <p className="mt-5 max-w-md text-[16px] leading-7 text-carbon">
                One click opens the console. This link works once and expires 24 hours after it was
                sent.
              </p>
              <form action="/api/auth/verify" method="post" className="mt-7">
                <input type="hidden" name="token" value={token} />
                <button type="submit" className="btn-primary">
                  Confirm email
                </button>
              </form>
            </>
          ) : (
            <>
              <p className="mt-5 max-w-md text-[16px] leading-7 text-carbon">
                The link is incomplete. Open the email again and use the button there, or sign in and
                resend the email.
              </p>
              <Link href="/auth" className="btn-primary mt-7 inline-block">
                Go to sign in
              </Link>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
