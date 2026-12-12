import { withGnaniSlot } from "@/lib/server/gnaniQueue";
import { clientKey, isRateLimited } from "@/lib/server/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GNANI_STT_URL = "https://api.vachana.ai/stt/v3";
const MAX_AUDIO_BYTES = 6_000_000;

function json(body: unknown, status: number) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function GET() {
  return json({ configured: Boolean(process.env.GNANI_API_KEY?.trim()) }, 200);
}

export async function POST(request: Request) {
  const apiKey = process.env.GNANI_API_KEY?.trim();
  if (!apiKey) {
    return json({ error: "not_configured" }, 503);
  }

  if (isRateLimited(clientKey(request, "stt"), 40, 60_000)) {
    return json({ error: "rate_limited" }, 429);
  }

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_AUDIO_BYTES + 100_000) {
    return json({ error: "too_large" }, 413);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "bad_request" }, 400);
  }

  const audio = form.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) {
    return json({ error: "missing_audio" }, 400);
  }
  if (audio.size > MAX_AUDIO_BYTES) {
    return json({ error: "too_large" }, 413);
  }

  const language = form.get("language") === "hi" ? "hi" : "en";
  const previousText = String(form.get("previousText") ?? "").slice(-600);

  const upstream = new FormData();
  upstream.append("audio_file", audio, "chunk.wav");
  upstream.append("model", "prisma-v3.0");
  upstream.append("language_code", language === "hi" ? "hi-IN,en-IN" : "en-IN,hi-IN");
  upstream.append("format", "codemix");
  if (previousText) upstream.append("previous_text", previousText);

  let response: Response;
  try {
    response = await withGnaniSlot(() =>
      fetch(GNANI_STT_URL, {
        method: "POST",
        headers: { "X-API-Key-ID": apiKey },
        body: upstream,
        signal: AbortSignal.timeout(30_000),
      }),
    );
  } catch {
    return json({ error: "unreachable" }, 502);
  }

  if (!response.ok) {
    const error = response.status === 401 || response.status === 403
      ? "auth"
      : response.status === 429
        ? "busy"
        : response.status === 400 || response.status === 422
          ? "rejected"
          : "upstream";
    return json({ error }, 502);
  }

  let payload: { success?: boolean; transcript?: string; detected_language_code?: string };
  try {
    payload = await response.json();
  } catch {
    return json({ error: "upstream" }, 502);
  }

  if (payload.success === false) {
    return json({ error: "rejected" }, 502);
  }

  return json(
    {
      transcript: typeof payload.transcript === "string" ? payload.transcript : "",
      detectedLanguage: payload.detected_language_code ?? null,
      model: "prisma-v3.0",
    },
    200,
  );
}
