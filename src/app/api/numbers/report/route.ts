import { resolveSessionUser } from "@/lib/auth";
import { dbConfigured, getDb } from "@/lib/db";
import { normalizeNumber } from "@/lib/numbers";
import { clientKey, isRateLimited } from "@/lib/server/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface NumberDoc {
  number: string;
  reporters: string[];
  firstReportedAt: Date;
  lastReportedAt: Date;
}

export async function POST(request: Request) {
  const user = await resolveSessionUser();
  if (!user) {
    return Response.json({ error: "sign_in_required" }, { status: 401 });
  }
  if (isRateLimited(clientKey(request, `numbers:${user.id}`), 12, 60_000)) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }
  if (!dbConfigured()) {
    return Response.json({ error: "not_configured" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const number = normalizeNumber(typeof record.number === "string" ? record.number : "");
  if (!number) {
    return Response.json({ error: "bad_number" }, { status: 400 });
  }

  try {
    const db = await getDb();
    const numbers = db.collection<NumberDoc>("reported_numbers");
    await numbers.updateOne(
      { number },
      {
        $addToSet: { reporters: user.email },
        $set: { lastReportedAt: new Date() },
        $setOnInsert: { number, firstReportedAt: new Date() },
      },
      { upsert: true },
    );
    const doc = await numbers.findOne({ number }, { projection: { reporters: 1 } });
    return Response.json(
      { number, reports: doc?.reporters?.length ?? 0 },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json({ error: "db_unreachable" }, { status: 503 });
  }
}
