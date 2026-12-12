import { resolveSessionUser } from "@/lib/auth";
import { dbConfigured, getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface NumberRow {
  number: string;
  reports: number;
  lastReportedAt?: Date;
}

export async function GET(request: Request) {
  const user = await resolveSessionUser();
  if (!user) {
    return Response.json({ error: "sign_in_required" }, { status: 401 });
  }
  if (!dbConfigured()) {
    return Response.json({ error: "not_configured" }, { status: 503 });
  }
  const query = (new URL(request.url).searchParams.get("q") ?? "").replace(/\D/g, "").slice(0, 15);

  try {
    const db = await getDb();
    const rows = await db
      .collection("reported_numbers")
      .aggregate<NumberRow>([
        ...(query ? [{ $match: { number: { $regex: query } } }] : []),
        { $project: { number: 1, reports: { $size: "$reporters" }, lastReportedAt: 1 } },
        { $sort: { reports: -1, lastReportedAt: -1 } },
        { $limit: 50 },
      ])
      .toArray();
    return Response.json(
      { numbers: rows.map((row) => ({ number: row.number, reports: row.reports })) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json({ error: "db_unreachable" }, { status: 503 });
  }
}
