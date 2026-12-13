import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { CaseView } from "@/components/CaseView";
import { originFromHeaders } from "@/lib/site";
import { loadSlip } from "@/lib/slips";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const origin = originFromHeaders(await headers());
  return {
    ...(origin ? { metadataBase: new URL(origin) } : {}),
    title: "Kavach incident",
    description: "Kavach incident receipt. Text evidence from a flagged call, with the scam tactics it matched.",
    robots: { index: false, follow: false },
    openGraph: {
      title: "Kavach incident receipt",
      description: "Text evidence from a flagged call, with the scam tactics it matched.",
      type: "article",
    },
  };
}

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pack = await loadSlip(id).catch(() => null);
  if (!pack) notFound();
  return <CaseView pack={pack} />;
}
