import { resolveSessionUser } from "@/lib/auth";
import { saveSlip, validPack } from "@/lib/slips";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY = 512_000;

function json(body: unknown, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const user = await resolveSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);

  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > MAX_BODY) return json({ error: "too_large" }, 413);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_request" }, 400);
  }

  const pack = (body as { pack?: unknown } | null)?.pack;
  if (!validPack(pack)) return json({ error: "bad_pack" }, 400);

  try {
    const id = await saveSlip(pack);
    if (!id) return json({ error: "not_configured" }, 503);
    return json({ id }, 200);
  } catch {
    return json({ error: "db_error" }, 503);
  }
}
