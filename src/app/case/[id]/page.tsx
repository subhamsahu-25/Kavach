import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseView } from "@/components/CaseView";
import { loadSlip } from "@/lib/slips";

export const metadata: Metadata = {
  title: "Kavach incident",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pack = await loadSlip(id).catch(() => null);
  if (!pack) notFound();
  return <CaseView pack={pack} />;
}
