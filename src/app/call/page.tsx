import { redirect } from "next/navigation";
import { CallConsole } from "@/components/CallConsole";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CallPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const params = await searchParams;
  const user = await getSessionUser();
  if (!user) {
    const next = params.mode === "demo" ? "/call?mode=demo" : "/call";
    redirect(`/auth?next=${encodeURIComponent(next)}`);
  }
  const gnaniEnabled = Boolean(process.env.GNANI_API_KEY?.trim());
  return (
    <CallConsole
      initialMode={params.mode === "demo" ? "demo" : null}
      gnaniEnabled={gnaniEnabled}
      userEmail={user.email}
    />
  );
}
