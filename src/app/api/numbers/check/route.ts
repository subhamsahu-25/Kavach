import { dbConfigured, getDb } from "@/lib/db";
import { normalizeNumber } from "@/lib/numbers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface NumberDoc {
  number: string;
  reporters: string[];
}

export async function GET(request: Request) {
  const number = normalizeNumber(new URL(request.url).searchParams.get("number") ?? "");
  if (!number) {
    return Response.json({ error: "bad_number" }, { status: 400 });
  }
  if (!dbConfigured()) {
    return Response.json({ error: "not_configured", configured: false }, { status: 503 });
  }
  try {
    const db = await getDb();
    const doc = await db
      .collection<NumberDoc>("reported_numbers")
      .findOne({ number }, { projection: { reporters: 1 } });
    return Response.json(
      { number, reports: doc?.reporters?.length ?? 0 },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json({ error: "db_unreachable", configured: true }, { status: 503 });
  }
}
