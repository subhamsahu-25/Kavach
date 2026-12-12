import { isEmail } from "@/lib/account";
import { resolveSessionUser } from "@/lib/auth";
import { AlertDetails, mailConfigured, sendAlertEmail, sendAlertSms, smsConfigured } from "@/lib/mail";
import { normalizeNumber } from "@/lib/numbers";
import { clientKey, isRateLimited } from "@/lib/server/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function slice(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  const user = await resolveSessionUser();
  if (!user) {
    return Response.json({ error: "sign_in_required" }, { status: 401 });
  }
  if (isRateLimited(clientKey(request, `alert:${user.id}`), 6, 10 * 60_000)) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const channel = record.channel === "sms" ? "sms" : "email";
  const to = slice(record.to, 120);
  const details: AlertDetails = {
    callerNumber: slice(record.callerNumber, 24),
    score: Math.min(100, Math.max(0, Math.round(Number(record.score) || 0))),
    level: slice(record.level, 12) || "suspicious",
    summary: slice(record.summary, 240) || "Kavach flagged this call as suspicious.",
    advice: slice(record.advice, 240),
  };

  try {
    if (channel === "sms") {
      const phone = normalizeNumber(to);
      if (!phone) return Response.json({ error: "bad_number" }, { status: 400 });
      if (!smsConfigured()) return Response.json({ error: "sms_not_configured" }, { status: 503 });
      await sendAlertSms(phone, details);
      return Response.json({ ok: true, channel });
    }

    if (!isEmail(to)) return Response.json({ error: "bad_email" }, { status: 400 });
    if (!mailConfigured()) return Response.json({ error: "mail_not_configured" }, { status: 503 });
    await sendAlertEmail(to, details);
    return Response.json({ ok: true, channel });
  } catch (error) {
    const detail = error instanceof Error ? error.message.slice(0, 300) : "";
    return Response.json({ error: "send_failed", detail }, { status: 502 });
  }
}
