import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export const dynamic = "force-dynamic";

export default function VerifiedPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader mode="console" />
      <main className="mx-auto max-w-xl px-5 py-12 sm:py-20">
        <section className="slip border border-ink/25 px-6 py-8 sm:px-10 sm:py-10">
          <h1 className="display text-[38px] leading-[1] sm:text-[48px]">Confirmed</h1>
          <p className="mt-5 max-w-md text-[16px] leading-7 text-carbon">
            Your email is confirmed. Sign in to open the console.
          </p>
          <Link href="/auth" className="btn-primary mt-7 inline-block">
            Go to sign in
          </Link>
        </section>
      </main>
    </div>
  );
}
