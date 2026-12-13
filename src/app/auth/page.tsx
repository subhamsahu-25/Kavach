import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { SiteHeader } from "@/components/SiteHeader";
import { safeNextPath } from "@/lib/account";
import { authConfigured, getSessionUser, REFRESH_COOKIE } from "@/lib/auth";
import { mailConfigured } from "@/lib/mail";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/auth" },
};

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; mode?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const ready = authConfigured();
  const mailReady = mailConfigured();

  const user = await getSessionUser();
  if (user) redirect(next);

  const store = await cookies();
  const restoring = Boolean(store.get(REFRESH_COOKIE)?.value);

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[1fr_440px] lg:items-center lg:gap-16 lg:py-20">
        <section>
          <h1 className="display mt-3 text-[42px] leading-[0.98] sm:text-[58px]">
            Sign in.
            <br />
            Let <span className="inline-block bg-red px-2 text-white">Kavach</span> take the line.
          </h1>
        </section>

        <AuthForm
          initialMode={params.mode === "signup" ? "signup" : "signin"}
          next={next}
          ready={ready}
          mailReady={mailReady}
          restoring={restoring}
        />
      </main>
    </div>
  );
}
